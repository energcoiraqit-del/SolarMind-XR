import { QUIZ_FORM_TOTAL, normalizeCohortCode, validCohortCode, validLearnerNo } from './cohort';
import { eraseHashOf, newEraseToken, validEraseHash } from './erase';
import { OfflineQueue } from './queue';
import type { KeyValueStorage } from './storage';
import { TransportError, type AgeBand, type CohortCheck, type EraseResult, type LabSession, type LabTransport, type QueueItem, type RefusalReason, type TelemetryMode } from './types';

export interface StartOptions {
  cohort: string | null;
  ageBand: AgeBand;
  gender?: 'f' | 'm' | null;
  consented: boolean;
  /** Seat number 1-60 from the trainer's card. Kept only with a valid class code; anything else becomes null. */
  learnerNo?: number | null;
}

const ITEM_RE = /^[A-Za-z0-9_-]{1,40}$/;

export interface TelemetryDeps {
  mode: TelemetryMode;
  /** Persistent storage for the offline queue (localStorage). */
  storage: KeyValueStorage;
  /**
   * Per-tab storage (sessionStorage). Since 14/12/2026 nothing is kept there: every start makes a new
   * session, so the next learner on a shared laptop can never continue the previous one. Only the key
   * written by older versions is removed from it.
   */
  tabStorage: KeyValueStorage;
  /** Resolved lazily; null when mode is 'off'. */
  transport: LabTransport | null;
  appVersion: string;
  newId: () => string;
  /** Delay before a batch is sent, in ms. */
  batchDelayMs?: number;
  schedule?: (fn: () => void, ms: number) => unknown;
  /** Is the device online? Default: navigator.onLine (true when unknown). */
  isOnline?: () => boolean;
  /** Makes a session's erase token; default newEraseToken() (Web Crypto). Returning null = no token, no hash. */
  newEraseToken?: () => string | null;
  /** Clock in ms for the "Delete my data" window after a session ended; default Date.now (injectable for tests). */
  now?: () => number;
  /** Timer that forgets the ended session's erase token when the window closes; default setTimeout (unref'd). */
  eraseTimer?: (fn: () => void, ms: number) => unknown;
}

/**
 * 14/12/2026 (project lead): after a session ends, "Delete my data" stays on the start screen for 2 minutes only.
 * Then the erase token is forgotten (memory only) and the button disappears. The running session can always be erased.
 */
export const ERASE_WINDOW_MS = 2 * 60 * 1000;

/** What endSession() did with the results that were waiting to be sent. */
export interface EndResult {
  /** Items sent just now. */
  sent: number;
  /** Items still waiting (offline or server busy): no names; pseudonymous; kept on this device until sent; no longer tied to any running session. */
  remaining: number;
}

/** Written by versions before 14/12/2026 (resume after reload); now only removed. */
const SESSION_KEY = 'solarmind.lab.telemetrySession.v1';
/** The session an item belongs to. */
const sessionIdOf = (i: QueueItem) => (i.kind === 'session' ? i.payload.id : i.payload.sessionId);
const AGE_BANDS: readonly AgeBand[] = ['15-17', '18-24', '25+'];

/**
 * The recording rule (decided only from what the app passes in):
 *   - 15-17: a valid class code AND consented (the school keeps signed paper
 *     guardian consent; the trainee gives verbal assent in class);
 *   - 18-24 and 25+: consented (self opt-in), with or without a class code.
 */
export function mayRecord(o: StartOptions): boolean {
  if (!o.consented || !AGE_BANDS.includes(o.ageBand)) return false;
  if (o.ageBand === '15-17') return o.cohort !== null && validCohortCode(o.cohort);
  return true;
}

export function createTelemetry(deps: TelemetryDeps) {
  const queue = new OfflineQueue(deps.storage);
  const schedule = deps.schedule ?? ((fn, ms) => setTimeout(fn, ms));
  const batchDelayMs = deps.batchDelayMs ?? 3000;
  const isOnline = deps.isOnline ?? (() => typeof navigator === 'undefined' || navigator.onLine !== false);
  let session: LabSession | null = null;
  let seenItems = new Set<string>();
  let seenChecks = new Set<string>();
  let seenQuizzes = new Set<'pre' | 'post'>();
  let timer: unknown = null;
  const refusedListeners = new Set<(reason: RefusalReason) => void>();
  /**
   * The session this page may erase ("Delete my data"): the running one, or the last one after it ended (for
   * ERASE_WINDOW_MS after `endedAt`), until the page closes or a new session starts. IN MEMORY ONLY (never localStorage or sessionStorage), so a reload or
   * a closed tab forgets the token. `attempted`: the session was handed to the server at least once (it may exist
   * there); false = it never left this device.
   */
  let erasable: { sessionId: string; token: string | null; attempted: boolean; endedAt?: number } | null = null;
  /** The running session's erase hash being computed (crypto.subtle is asynchronous); flushes wait for it. */
  let hashing: Promise<void> | null = null;
  const makeToken = deps.newEraseToken ?? (() => newEraseToken());
  const now = deps.now ?? (() => Date.now());
  const eraseTimer = deps.eraseTimer ?? ((fn: () => void, ms: number) => {
    const id = setTimeout(fn, ms);
    (id as { unref?: () => void }).unref?.();
    return id;
  });
  /** Forgets the ended session's erase token once its 2-minute window has passed (also checked on every use). */
  const expireErasable = () => {
    if (erasable?.endedAt !== undefined && now() - erasable.endedAt >= ERASE_WINDOW_MS) erasable = null;
  };

  /**
   * The server refused a whole session (unknown or closed class code, under-18 without a class, rate limit,
   * database not ready...). Every event of that session would be refused too, so they are removed now, and
   * if it is the running session, recording stops and the app is told (it must not show "recording").
   */
  const refused = (id: string, error: TransportError) => {
    queue.removeWhere((i) => sessionIdOf(i) === id);
    // Nothing of a refused session is stored on the server: erasing it is local only.
    if (erasable?.sessionId === id) erasable.attempted = false;
    if (session?.id !== id) return;
    session = null;
    deps.tabStorage.removeItem(SESSION_KEY);
    const reason: RefusalReason = error.code === 'cohort' ? 'cohort' : 'other';
    refusedListeners.forEach((l) => {
      try {
        l(reason);
      } catch {
        // a listener must not break the queue
      }
    });
  };

  const transport: LabTransport | null = deps.transport
    ? {
        async send(item) {
          if (item.kind === 'session' && erasable?.sessionId === item.payload.id) erasable.attempted = true;
          try {
            await deps.transport!.send(item);
          } catch (error) {
            if (item.kind === 'session' && error instanceof TransportError && !error.retryable) refused(item.payload.id, error);
            throw error;
          }
        },
      }
    : null;

  const flush = async () => {
    timer = null;
    if (!transport) return { sent: 0, dropped: 0, remaining: queue.size };
    // Never send a session before its erase hash is in the queue.
    if (hashing) await hashing;
    return queue.flush(transport);
  };

  const scheduleFlush = () => {
    if (timer !== null || !deps.transport) return;
    timer = schedule(() => void flush(), batchDelayMs);
  };

  /** Forgets the running session (nothing is kept on the device about it, except unsent results). */
  const forget = () => {
    session = null;
    seenItems = new Set();
    seenChecks = new Set();
    seenQuizzes = new Set();
    deps.tabStorage.removeItem(SESSION_KEY);
  };

  const push = (item: QueueItem) => {
    queue.enqueue(item);
    scheduleFlush();
  };

  return {
    queue,
    flush,

    /** Called when the server refuses the running session; returns an unsubscribe function. */
    onSessionRefused(listener: (reason: RefusalReason) => void): () => void {
      refusedListeners.add(listener);
      return () => void refusedListeners.delete(listener);
    },

    /**
     * Entry screen: is this a real, active class code? 'unknown' when it cannot be checked (offline, not
     * configured); the server then decides when the session is sent, and a refusal stops recording.
     * 'busy' = too many wrong codes were tried recently (the server's guessing limit).
     */
    async checkCohort(code: string): Promise<CohortCheck> {
      if (!validCohortCode(code)) return 'invalid';
      if (deps.mode === 'off' || !deps.transport?.checkCohort) return 'unknown';
      try {
        return (await deps.transport.checkCohort(normalizeCohortCode(code))) ? 'valid' : 'invalid';
      } catch (error) {
        return error instanceof TransportError && error.code.startsWith('54') ? 'busy' : 'unknown';
      }
    },

    /**
     * Starts a NEW session. Every consent/start makes a new random id; it never continues an earlier
     * session, even with the same answers (on a shared laptop that would be another learner).
     */
    startSession(o: StartOptions): void {
      forget();
      erasable = null; // a new learner: the previous learner's erase token is forgotten
      if (deps.mode === 'off' || !mayRecord(o)) return;
      const cohort = o.cohort && validCohortCode(o.cohort) ? normalizeCohortCode(o.cohort) : null;
      const gender = o.gender === 'f' ? 'female' : o.gender === 'm' ? 'male' : null;
      // The learner number exists only inside a class (valid cohort code).
      const learnerNo = cohort !== null && validLearnerNo(o.learnerNo) ? o.learnerNo : null;

      const s: LabSession = { id: deps.newId(), ageBand: o.ageBand, gender, cohort, learnerNo, appVersion: deps.appVersion };
      session = s;
      let token: string | null = null;
      try {
        token = makeToken();
      } catch {
        token = null;
      }
      const e = { sessionId: s.id, token, attempted: false };
      erasable = e;
      push({ kind: 'session', payload: s });
      if (token) {
        // Only the hash goes into the queue (and to the server); the token stays in `erasable`, in memory.
        const h = eraseHashOf(token)
          .then((hash) => {
            if (!validEraseHash(hash)) {
              e.token = null; // the server will have no hash: this session can only be erased by the manual route
              return;
            }
            s.eraseHash = hash;
            queue.updateWhere(
              (i) => i.kind === 'session' && i.payload.id === s.id,
              (i) => (i.kind === 'session' ? { kind: 'session', payload: { ...i.payload, eraseHash: hash } } : i),
            );
          })
          .catch(() => {
            e.token = null;
          })
          .finally(() => {
            if (hashing === h) hashing = null;
          });
        hashing = h;
      }
    },

    /** Forgets the erase token without starting a session (a new learner entered without recording). */
    forgetErasable(): void {
      erasable = null;
    },

    /** Is there a session this page can still delete ("Delete my data")? */
    canErase(): boolean {
      expireErasable();
      return erasable !== null;
    },

    /** Ms left to erase the session that ended (start screen); null while it runs or when there is none. */
    eraseWindowLeft(): number | null {
      expireErasable();
      if (erasable?.endedAt === undefined) return null;
      return Math.max(0, ERASE_WINDOW_MS - (now() - erasable.endedAt));
    },

    /**
     * "Delete my data" for the running session, or the last one after it ended (until the page closes or a new
     * session starts). Recording of that session stops at once. Its results still waiting on this device are
     * removed. If the session never left the device, that is all ('local'). Otherwise the server is asked to
     * delete it with the erase token (erase_session) and the number of rows deleted comes back. Offline or server
     * busy (54000): 'retry' (the token is kept, try again later). No token: 'unavailable' (manual route).
     */
    async eraseMyData(): Promise<EraseResult> {
      expireErasable();
      const e = erasable;
      if (!e) return { status: 'unavailable' };
      if (hashing) await hashing;
      await queue.idle(); // a send of this session may be on its way: wait so `attempted` is final
      if (erasable !== e) return { status: 'unavailable' }; // a new session started meanwhile
      if (session?.id === e.sessionId) forget();
      queue.removeWhere((i) => sessionIdOf(i) === e.sessionId);
      if (!e.attempted) {
        erasable = null;
        return { status: 'local' };
      }
      if (!e.token || deps.mode === 'off' || !deps.transport?.eraseSession) return { status: 'unavailable' };
      if (!isOnline()) return { status: 'retry' };
      try {
        const rows = await deps.transport.eraseSession(e.sessionId, e.token);
        if (erasable === e) erasable = null;
        return rows > 0 ? { status: 'erased', rows } : { status: 'none' };
      } catch (error) {
        if (error instanceof TransportError && (error.retryable || error.code.startsWith('54'))) return { status: 'retry' };
        if (!(error instanceof TransportError)) return { status: 'retry' };
        return { status: 'unavailable' };
      }
    },

    /**
     * Trainer's "next learner" button. Sends what is waiting if the device is online (waiting at most
     * `timeoutMs`), then forgets the running session. Results that could not be sent stay in the
     * offline queue (so no data is lost) and are sent later; they are no longer tied to a running
     * session, so nothing new can be added to them. The queue holds no names but is pseudonymous: the
     * items keep the ended learner's session id, age band, class code and seat number, and are kept on
     * this device (localStorage) until sent.
     */
    async endSession(o: { timeoutMs?: number } = {}): Promise<EndResult> {
      forget();
      // The ended session stays erasable from the start screen for ERASE_WINDOW_MS, then its token is forgotten.
      if (erasable && erasable.endedAt === undefined) {
        const e = erasable;
        e.endedAt = now();
        eraseTimer(() => { if (erasable === e) erasable = null; }, ERASE_WINDOW_MS);
      }
      let sent = 0;
      if (transport && queue.size > 0 && isOnline()) {
        const timeout = new Promise<null>((r) => {
          const id = setTimeout(() => r(null), o.timeoutMs ?? 5000);
          (id as { unref?: () => void }).unref?.();
        });
        try {
          const r = await Promise.race([flush(), timeout]);
          sent = r?.sent ?? 0;
        } catch {
          // keep what is queued
        }
      }
      return { sent, remaining: queue.size };
    },

    recordItemUnderstood(itemId: string): void {
      if (!session || !ITEM_RE.test(itemId) || seenItems.has(itemId)) return;
      seenItems.add(itemId);
      push({ kind: 'item', payload: { sessionId: session.id, itemId } });
    },

    /**
     * The first answer to an item's check question (asked after "فهمت").
     * Only the first answer per item and session counts; later answers are ignored.
     * It also marks the item as understood.
     */
    recordItemCheck(itemId: string, correct: boolean): void {
      if (!session || !ITEM_RE.test(itemId) || typeof correct !== 'boolean' || seenChecks.has(itemId)) return;
      seenChecks.add(itemId);
      seenItems.add(itemId);
      push({ kind: 'item', payload: { sessionId: session.id, itemId, checkCorrect: correct } });
    },

    recordScenario(o: { id: string; solvedFirstTry: boolean; hints: number; seconds: number }): void {
      if (!session || !/^s[1-5]$/.test(o.id)) return;
      push({
        kind: 'scenario',
        payload: {
          sessionId: session.id,
          scenarioId: o.id,
          solvedFirstTry: !!o.solvedFirstTry,
          hints: clampInt(o.hints, 0, 50),
          seconds: clampInt(o.seconds, 0, 86400),
        },
      });
    },

    recordQuiz(o: { phase: 'pre' | 'post'; score: number; total: number }): void {
      if (!session || (o.phase !== 'pre' && o.phase !== 'post')) return;
      const total = Math.round(o.total);
      const score = Math.round(o.score);
      // Only the fixed form is recorded; the server accepts no other total.
      if (!(total === QUIZ_FORM_TOTAL && score >= 0 && score <= total)) return;
      // One pre-test and one post-test per session (the server enforces the same rule).
      if (seenQuizzes.has(o.phase)) return;
      // In a class session without a learner number, a post-test needs this session's
      // pre-test first. With a learner number the server checks earlier sessions too.
      if (o.phase === 'post' && session.cohort !== null && session.learnerNo === null && !seenQuizzes.has('pre')) return;
      seenQuizzes.add(o.phase);
      push({ kind: 'quiz', payload: { sessionId: session.id, phase: o.phase, score, total } });
    },

    isRecording(): boolean {
      return session !== null;
    },
  };
}

function clampInt(v: number, min: number, max: number): number {
  return Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : min;
}

export type Telemetry = ReturnType<typeof createTelemetry>;
