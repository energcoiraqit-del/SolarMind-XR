import { TransportError, type LabTransport, type QueueItem } from './types';
import { C } from '../content';
import { eraseHashOf, validEraseHash } from './erase';

/** Maps a queued item to the secured database function and its arguments. */
export function rpcCall(item: QueueItem): { fn: string; args: Record<string, unknown> } {
  switch (item.kind) {
    case 'session':
      return {
        // v2 (14/12/2026) = the same registration plus the erase hash (migration 20261218000000_erase_session.sql).
        fn: 'register_lab_session_v2',
        args: {
          p_id: item.payload.id,
          p_age_band: item.payload.ageBand,
          p_gender: item.payload.gender,
          p_cohort_code: item.payload.cohort,
          p_app_version: item.payload.appVersion,
          // The lab's language (ar | en); the database checks locale in ('ar', 'en'). Not personal data.
          p_locale: C.lang,
          // Older queued sessions (before the learner number existed) have no field.
          p_learner_no: item.payload.cohort ? (item.payload.learnerNo ?? null) : null,
          // SHA-256 of the erase token (never the token). Older queued sessions have none: null.
          p_erase_hash: validEraseHash(item.payload.eraseHash) ? item.payload.eraseHash : null,
        },
      };
    case 'scenario':
      return {
        fn: 'record_scenario',
        args: {
          p_session_id: item.payload.sessionId,
          p_scenario_id: item.payload.scenarioId,
          p_solved_first_try: item.payload.solvedFirstTry,
          p_hints: item.payload.hints,
          p_duration_s: item.payload.seconds,
        },
      };
    case 'quiz':
      return {
        fn: 'record_quiz',
        args: {
          p_session_id: item.payload.sessionId,
          p_phase: item.payload.phase,
          p_score: item.payload.score,
          p_total: item.payload.total,
        },
      };
    case 'item':
      return {
        fn: 'record_item',
        args: {
          p_session_id: item.payload.sessionId,
          p_item_id: item.payload.itemId,
          ...(typeof item.payload.checkCorrect === 'boolean' ? { p_check_correct: item.payload.checkCorrect } : {}),
        },
      };
  }
}

/**
 * Supabase transport using plain fetch to PostgREST's RPC endpoint
 * (`/rest/v1/rpc/<function>`), so the lab needs no extra library. The anon
 * (publishable) key is public by design: it can only call the secured
 * functions in packages/impact-backend, never read or write a table.
 * `credentials: 'omit'` and `referrerPolicy: 'no-referrer'` keep cookies and
 * page addresses out of the request.
 */
export function createSupabaseTransport(url: string, anonKey: string): LabTransport {
  const base = url.replace(/\/+$/, '');
  /** Calls one secured function and returns its JSON answer. Throws TransportError on failure. */
  const rpc = async (fn: string, args: Record<string, unknown>): Promise<unknown> => {
    let res: Response;
    try {
      res = await fetch(`${base}/rest/v1/rpc/${fn}`, {
        method: 'POST',
        headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(args),
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        keepalive: true,
      });
    } catch (error) {
      throw new TransportError(String(error), true); // offline or network down
    }
    if (res.ok) {
      try {
        return await res.json();
      } catch {
        return null; // void functions answer with an empty body
      }
    }
    let code = '';
    try {
      code = String(((await res.json()) as { code?: string }).code ?? '');
    } catch {
      // Not JSON (proxy error page): fall back to the HTTP status.
    }
    // PostgreSQL validation (22, 23), permission (42), rate limit (54), raised
    // errors (P0) and PostgREST errors (PGRST) will not succeed on retry.
    const permanent = /^(22|23|42|54|P0|PGRST)/.test(code) || (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429);
    throw new TransportError(`${fn}: HTTP ${res.status} ${code}`, !permanent, code);
  };
  return {
    async send(item) {
      const { fn, args } = rpcCall(item);
      let answer: unknown;
      try {
        answer = await rpc(fn, args);
      } catch (error) {
        // A database without the 20261218000000 migration has no register_lab_session_v2 (PostgREST: PGRST202).
        // Register as before, without the erase hash, rather than refuse the session.
        if (!(item.kind === 'session' && error instanceof TransportError && error.code === 'PGRST202')) throw error;
        const v1 = { ...args };
        delete v1.p_erase_hash;
        answer = await rpc('register_lab_session', v1);
      }
      // register_lab_session answers false when the class code is unknown or closed:
      // nothing was stored, so the whole session is refused (never kept as "not verified").
      if (item.kind === 'session' && answer === false) throw new TransportError(`${fn}: class code refused`, false, 'cohort');
    },
    async checkCohort(code) {
      return (await rpc('check_cohort', { p_code: code })) === true;
    },
    async eraseSession(sessionId, token) {
      const n = Number(await rpc('erase_session', { p_session: sessionId, p_secret: token }));
      return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
    },
  };
}

/**
 * In-memory transport for local demos (VITE_TELEMETRY=mock). Applies the main
 * server rules (under-18 needs a class code, the learner number needs a class
 * code, known session, one pre-test and one post-test per session, and in a
 * class session no post-test before a pre-test) and logs to the console in
 * development. Nothing leaves the browser.
 */
export function createMemoryTransport(
  log: boolean,
  /** Class codes the mock server knows; omitted = every well-formed code is accepted (local demos). */
  knownCohorts?: string[],
): LabTransport & { sent: QueueItem[]; offline: boolean } {
  const known = (c: string) => !knownCohorts || knownCohorts.map((k) => k.toUpperCase()).includes(c.trim().toUpperCase());
  /** Session id -> class info and the quiz phases already recorded. */
  const sessions = new Map<string, { cohort: string | null; learnerNo: number | null; phases: Set<string>; eraseHash: string | null; rows: number }>();
  /** `cohort#learnerNo` keys that already have a pre-test (pairing across sessions). */
  const learnersWithPre = new Set<string>();
  const t = {
    sent: [] as QueueItem[],
    offline: false,
    async send(item: QueueItem) {
      if (t.offline || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
        throw new TransportError('offline (mock)', true);
      }
      if (item.kind === 'session') {
        const { cohort } = item.payload;
        if (item.payload.ageBand === '15-17' && !cohort) throw new TransportError('cohort required', false);
        if (cohort && !known(cohort)) throw new TransportError('class code refused', false, 'cohort');
        const learnerNo = item.payload.learnerNo ?? null;
        if (learnerNo !== null && (!cohort || !Number.isInteger(learnerNo) || learnerNo < 1 || learnerNo > 60)) {
          throw new TransportError('learner number needs a class code and must be 1-60', false);
        }
        const eraseHash = validEraseHash(item.payload.eraseHash) ? item.payload.eraseHash : null;
        if (!sessions.has(item.payload.id)) sessions.set(item.payload.id, { cohort, learnerNo, phases: new Set(), eraseHash, rows: 0 });
      } else {
        const s = sessions.get(item.payload.sessionId);
        if (!s) throw new TransportError('unknown session', false);
        if (item.kind === 'quiz') {
          const { phase } = item.payload;
          const key = s.learnerNo !== null ? `${s.cohort}#${s.learnerNo}` : null;
          if (s.phases.has(phase)) throw new TransportError(`${phase}-test already recorded`, false);
          if (phase === 'post' && s.cohort && !s.phases.has('pre') && !(key && learnersWithPre.has(key))) {
            throw new TransportError('post-test before pre-test', false);
          }
          s.phases.add(phase);
          if (phase === 'pre' && key) learnersWithPre.add(key);
        }
        s.rows++;
      }
      t.sent.push(item);
      if (log) console.info('[telemetry:mock]', rpcCall(item).fn, rpcCall(item).args);
    },
    async checkCohort(code: string) {
      if (t.offline || (typeof navigator !== 'undefined' && navigator.onLine === false)) throw new TransportError('offline (mock)', true);
      return known(code);
    },
    /** Same answers as public.erase_session: rows deleted, or 0 for unknown id / wrong token / no token. */
    async eraseSession(sessionId: string, token: string) {
      if (t.offline || (typeof navigator !== 'undefined' && navigator.onLine === false)) throw new TransportError('offline (mock)', true);
      const s = sessions.get(sessionId);
      const hash = /^[A-Za-z0-9_-]{32,128}$/.test(token) ? await eraseHashOf(token) : null;
      if (!s || !s.eraseHash || hash !== s.eraseHash) return 0;
      sessions.delete(sessionId);
      t.sent = t.sent.filter((i) => (i.kind === 'session' ? i.payload.id : i.payload.sessionId) !== sessionId);
      if (log) console.info('[telemetry:mock]', 'erase_session', { rows: 1 + s.rows });
      return 1 + s.rows;
    },
  };
  return t;
}
