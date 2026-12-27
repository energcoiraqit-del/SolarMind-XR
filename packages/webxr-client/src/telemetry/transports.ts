import { eraseHashOf, validEraseHash } from './erase';
import { TransportError, type ImpactTransport, type PublicStats, type ResultInfo, type SessionInfo } from './types';

/**
 * Supabase transport. Calls only the secured database functions from
 * packages/impact-backend; the public (anon / publishable) key cannot read or
 * write any table directly. supabase-js is loaded on demand to keep it out of
 * the initial bundle.
 */
export async function createSupabaseTransport(url: string, anonKey: string): Promise<ImpactTransport> {
  const { createClient } = await import('@supabase/supabase-js');
  const client = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });

  const call = async <T>(fn: string, args?: Record<string, unknown>): Promise<T> => {
    let response: { data: unknown; error: { code?: string; message: string } | null };
    try {
      response = await client.rpc(fn, args);
    } catch (error) {
      throw new TransportError(String(error), true);
    }
    if (response.error) {
      // PostgreSQL validation (22xxx, 23xxx), permission (42xxx) and rate-limit (54xxx) errors will not
      // succeed on retry; anything else (network, server unavailable) is retried later.
      const code = response.error.code ?? '';
      throw new TransportError(response.error.message, !/^(22|23|42|54)/.test(code));
    }
    return response.data as T;
  };

  return {
    // v2 = register_session plus the SHA-256 of the erase token (never the token); migration
    // 20261219000000_register_session_erase_hash.sql. Like register_session since 20261213000000, it is not
    // open to visitors until a new migration grants it (this app is not deployed).
    registerSession: (s: SessionInfo) =>
      call<boolean>('register_session_v2', {
        p_id: s.id,
        p_locale: s.locale,
        p_gender: s.gender,
        p_cohort_code: s.cohortCode,
        p_app_version: s.appVersion,
        p_erase_hash: validEraseHash(s.eraseHash) ? s.eraseHash : null,
      }),
    recordResult: (r: ResultInfo) =>
      call<void>('record_result', {
        p_session_id: r.sessionId,
        p_scenario_id: r.scenarioId,
        p_mastery: Math.round(r.mastery),
        p_completed: r.completed,
        p_duration_s: Math.round(r.durationS),
        p_co2_avoided_kg: Math.round(r.co2AvoidedKg * 1000) / 1000,
      }),
    // Token route (migration 20261218000000_erase_session.sql). delete_session(uuid) is closed to visitors
    // since 20261219000100_close_delete_session.sql.
    eraseSession: async (id: string, token: string) => {
      const n = Number(await call<number>('erase_session', { p_session: id, p_secret: token }));
      return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
    },
    checkCohort: (code: string) => call<boolean>('check_cohort', { p_code: code }),
    getPublicStats: () => call<PublicStats>('get_public_stats'),
  };
}

/**
 * In-memory transport that applies the same rules as the database (including
 * the k-anonymity threshold). Used for local demos and UI development without
 * a backend (VITE_IMPACT_MOCK=true). Data lasts for the current page visit only.
 */
export function createMemoryTransport(cohorts: string[] = ['DEMO-COHORT']): ImpactTransport {
  const sessions = new Map<string, SessionInfo>();
  const results: ResultInfo[] = [];
  const K = 5;

  return {
    async registerSession(s) {
      const accepted = s.cohortCode === null || cohorts.includes(s.cohortCode);
      if (!sessions.has(s.id)) sessions.set(s.id, { ...s, cohortCode: accepted ? s.cohortCode : null });
      return accepted;
    },
    async recordResult(r) {
      if (!sessions.has(r.sessionId)) throw new TransportError('unknown session', false);
      if (r.mastery < 0 || r.mastery > 100) throw new TransportError('invalid mastery', false);
      results.push({ ...r });
    },
    /** Same answers as public.erase_session: rows deleted, or 0 for an unknown id, a wrong token or no token. */
    async eraseSession(id, token) {
      const s = sessions.get(id);
      const stored = s && validEraseHash(s.eraseHash) ? s.eraseHash : null;
      const hash = /^[A-Za-z0-9_-]{32,128}$/.test(token) ? await eraseHashOf(token) : null;
      if (!stored || hash !== stored) return 0;
      sessions.delete(id);
      let rows = 1;
      for (let i = results.length - 1; i >= 0; i--) {
        if (results[i]!.sessionId === id) {
          results.splice(i, 1);
          rows++;
        }
      }
      return rows;
    },
    async checkCohort(code) {
      return cohorts.includes(code.trim().toUpperCase());
    },
    async getPublicStats() {
      const all = [...sessions.values()];
      const reported = all.filter((s) => s.gender !== null);
      const best = new Map<string, number>();
      for (const r of results) {
        const key = `${r.sessionId}:${r.scenarioId}`;
        best.set(key, Math.max(best.get(key) ?? 0, r.mastery));
      }
      const contributors = new Set(results.map((r) => r.sessionId)).size;
      const bestValues = [...best.values()];
      return {
        trainees: all.length,
        verifiedTrainees: all.filter((s) => s.cohortCode !== null).length,
        genderReported: reported.length,
        femalePct:
          reported.length >= K
            ? Math.round((1000 * reported.filter((s) => s.gender === 'female').length) / reported.length) / 10
            : null,
        scenariosCompleted: results.filter((r) => r.completed).length,
        avgMastery:
          contributors >= K ? Math.round((10 * bestValues.reduce((a, b) => a + b, 0)) / bestValues.length) / 10 : null,
        co2AvoidedKg: Math.round(100 * results.reduce((a, r) => a + r.co2AvoidedKg, 0)) / 100,
        updatedAt: new Date().toISOString(),
      };
    },
  };
}
