import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SimulationApi } from '../simulation/useSimulation';
import type { TutorApi } from '../tutor/useTutor';
import type { Lang } from '../i18n';
import { APP_VERSION, IMPACT_MODE, SUPABASE_ANON_KEY, SUPABASE_URL, type ImpactMode } from './config';
import { clearConsent, loadConsent, newSessionId, normalizeCohortCode, saveConsent, type ConsentRecord } from './consent';
import { OfflineQueue } from './queue';
import { safeStorage } from './storage';
import { createMemoryTransport, createSupabaseTransport } from './transports';
import { eraseHashOf, newEraseToken, validEraseHash } from './erase';
import type { Gender, ImpactTransport, PublicStats } from './types';

export interface ImpactApi {
  mode: ImpactMode;
  consent: ConsentRecord | null;
  /** True when statistics are configured and the trainee has not chosen yet. */
  needsConsent: boolean;
  decide: (choice: 'share' | 'none', gender: Gender, cohortCode: string | null) => void;
  checkCohort: (code: string) => Promise<boolean | null>;
  stats: PublicStats | null;
  pending: number;
  online: boolean;
  lastSyncAt: Date | null;
  /** For shared lab computers: forget this device's choice so the next trainee starts fresh. */
  newTrainee: () => void;
  /** Deletes this trainee's anonymous records from the server and stops sharing. */
  deleteMyData: () => Promise<boolean>;
}

const FLUSH_INTERVAL_MS = 30_000;
const STATS_INTERVAL_MS = 60_000;

// One memory backend per page visit in mock mode.
let memoryTransport: ImpactTransport | null = null;

/**
 * Anonymous impact telemetry: consent, an offline queue, result recording
 * when a scenario ends, and the public aggregate statistics.
 */
export function useImpactTelemetry(sim: SimulationApi, tutor: TutorApi, lang: Lang, onReset: () => void): ImpactApi {
  const storage = useMemo(() => safeStorage(), []);
  const queue = useMemo(() => new OfflineQueue(storage), [storage]);
  const [transport, setTransport] = useState<ImpactTransport | null>(null);
  const [consent, setConsent] = useState<ConsentRecord | null>(() => loadConsent(storage));
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [pending, setPending] = useState(() => queue.size);
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  const [lastSyncAt, setLastSyncAt] = useState<Date | null>(null);

  // --- Transport -----------------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    if (IMPACT_MODE === 'mock') {
      memoryTransport ??= createMemoryTransport();
      setTransport(memoryTransport);
    } else if (IMPACT_MODE === 'supabase' && SUPABASE_URL && SUPABASE_ANON_KEY) {
      createSupabaseTransport(SUPABASE_URL, SUPABASE_ANON_KEY)
        .then((t) => !cancelled && setTransport(t))
        .catch(() => {
          // Library failed to load (for example, offline on first visit). Statistics stay queued.
        });
    }
    return () => {
      cancelled = true;
    };
  }, []);

  const refreshStats = useCallback(async () => {
    if (!transport) return;
    try {
      setStats(await transport.getPublicStats());
    } catch {
      // Offline or server unavailable: keep the last known statistics.
    }
  }, [transport]);

  const flush = useCallback(async () => {
    if (!transport) return;
    const result = await queue.flush(transport);
    setPending(result.remaining);
    if (result.sent > 0 || result.remaining === 0) setLastSyncAt(new Date());
    if (result.sent > 0) void refreshStats();
  }, [transport, queue, refreshStats]);

  useEffect(() => {
    if (!transport) return;
    void flush();
    void refreshStats();
    const flushTimer = window.setInterval(() => void flush(), FLUSH_INTERVAL_MS);
    const statsTimer = window.setInterval(() => void refreshStats(), STATS_INTERVAL_MS);
    const goOnline = () => {
      setOnline(true);
      void flush();
    };
    const goOffline = () => setOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.clearInterval(flushTimer);
      window.clearInterval(statsTimer);
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, [transport, flush, refreshStats]);

  /**
   * Erase token of the shared session, in this page's memory only (never in storage). Only its SHA-256 reaches the
   * queue and the server. A reload forgets it: the session can then be erased only by the manual route
   * (docs/PRIVACY.md section 7).
   */
  const eraseRef = useRef<{ sessionId: string; token: string } | null>(null);
  /** Keeps queue order: the session (whose hash is computed asynchronously) is always queued before its results. */
  const orderRef = useRef<Promise<void>>(Promise.resolve());

  const enqueue = useCallback(
    (item: Parameters<OfflineQueue['enqueue']>[0] | (() => Promise<Parameters<OfflineQueue['enqueue']>[0]>)) => {
      orderRef.current = orderRef.current.then(async () => {
        queue.enqueue(typeof item === 'function' ? await item() : item);
        setPending(queue.size);
        void flush();
      }).catch(() => {
        // Never block later items behind one that failed to queue.
      });
    },
    [queue, flush],
  );

  // --- Consent -------------------------------------------------------------
  const decide = useCallback(
    (choice: 'share' | 'none', gender: Gender, cohortCode: string | null) => {
      const record: ConsentRecord = {
        choice,
        sessionId: newSessionId(),
        gender: choice === 'share' ? gender : null,
        cohortCode: choice === 'share' && cohortCode ? normalizeCohortCode(cohortCode) : null,
        decidedAt: new Date().toISOString(),
      };
      saveConsent(storage, record);
      setConsent(record);
      eraseRef.current = null;
      if (choice === 'share') {
        // No Math.random fallback: without Web Crypto there is no token and no hash.
        const token = newEraseToken();
        const erase = token ? { sessionId: record.sessionId, token } : null;
        eraseRef.current = erase;
        enqueue(async () => {
          const hash = erase ? await eraseHashOf(erase.token) : null;
          if (!validEraseHash(hash) && eraseRef.current === erase) eraseRef.current = null;
          return {
            kind: 'session',
            payload: {
              id: record.sessionId,
              locale: lang,
              gender: record.gender,
              cohortCode: record.cohortCode,
              appVersion: APP_VERSION,
              eraseHash: validEraseHash(hash) ? hash : null,
            },
          };
        });
      }
    },
    [storage, enqueue, lang],
  );

  const checkCohort = useCallback(
    async (code: string): Promise<boolean | null> => {
      const normalized = normalizeCohortCode(code);
      if (!normalized) return false;
      if (!transport) return null; // cannot check right now (offline); accept tentatively
      try {
        return await transport.checkCohort(normalized);
      } catch {
        return null;
      }
    },
    [transport],
  );

  // --- Scenario results ----------------------------------------------------
  // Record a result when a scenario is completed, or when the trainee leaves it part-way.
  const sharing = consent?.choice === 'share';
  const sessionId = consent?.sessionId;
  const runKey = `${sim.scenarioId}:${sim.generation}`;
  const recorded = useRef(new Set<string>());
  const lastRun = useRef<{ key: string; scenarioId: string; mastery: number; progress: number; finished: boolean; timeS: number; co2: number } | null>(
    null,
  );

  useEffect(() => {
    const previous = lastRun.current;
    if (previous && previous.key !== runKey && sharing && sessionId && !recorded.current.has(previous.key) && previous.progress > 0) {
      recorded.current.add(previous.key);
      enqueue({
        kind: 'result',
        payload: {
          sessionId,
          scenarioId: previous.scenarioId,
          mastery: previous.mastery,
          completed: previous.finished,
          durationS: previous.timeS,
          co2AvoidedKg: previous.co2,
        },
      });
    }
    lastRun.current = {
      key: runKey,
      scenarioId: sim.scenarioId,
      mastery: tutor.mastery,
      progress: tutor.progress,
      finished: tutor.state.finished,
      timeS: sim.state.timeS,
      co2: sim.state.metrics.co2AvoidedKg,
    };
  });

  useEffect(() => {
    if (!tutor.state.finished || !sharing || !sessionId || recorded.current.has(runKey)) return;
    recorded.current.add(runKey);
    enqueue({
      kind: 'result',
      payload: {
        sessionId,
        scenarioId: sim.scenarioId,
        mastery: tutor.mastery,
        completed: true,
        durationS: sim.state.timeS,
        co2AvoidedKg: sim.state.metrics.co2AvoidedKg,
      },
    });
  }, [tutor.state.finished, tutor.mastery, sharing, sessionId, runKey, sim.scenarioId, sim.state.timeS, sim.state.metrics.co2AvoidedKg, enqueue]);

  // --- Device actions ------------------------------------------------------
  const newTrainee = useCallback(() => {
    clearConsent(storage);
    setConsent(null);
    eraseRef.current = null; // the next trainee cannot erase the previous one's session
    recorded.current.clear();
    onReset();
  }, [storage, onReset]);

  /**
   * Deletes this trainee's session: from the queue, and from the server with the erase token (erase_session).
   * True when nothing of it is left: it never left the device, or the server deleted it. False when the server
   * copy could not be deleted (offline, or the token was lost with a page reload: manual route).
   */
  const deleteMyData = useCallback(async () => {
    if (!consent) return false;
    await orderRef.current; // the session item (with its hash) is in the queue
    await queue.idle(); // a send may be on its way: wait so "never left the device" is final
    const localOnly = queue.items().some((i) => i.kind === 'session' && i.payload.id === consent.sessionId);
    queue.clear();
    setPending(0);
    let deleted = false;
    const erase = eraseRef.current;
    if (consent.choice === 'share' && localOnly) {
      deleted = true;
    } else if (transport && consent.choice === 'share' && erase && erase.sessionId === consent.sessionId) {
      try {
        deleted = (await transport.eraseSession(erase.sessionId, erase.token)) > 0;
      } catch {
        deleted = false;
      }
    }
    if (eraseRef.current === erase) eraseRef.current = null;
    const record: ConsentRecord = { ...consent, choice: 'none', gender: null, cohortCode: null };
    saveConsent(storage, record);
    setConsent(record);
    void refreshStats();
    return deleted;
  }, [consent, queue, transport, storage, refreshStats]);

  return {
    mode: IMPACT_MODE,
    consent,
    needsConsent: IMPACT_MODE !== 'off' && consent === null,
    decide,
    checkCohort,
    stats,
    pending,
    online,
    lastSyncAt,
    newTrainee,
    deleteMyData,
  };
}
