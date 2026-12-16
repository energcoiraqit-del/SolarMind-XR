/**
 * Training statistics for the lab (no names; pseudonymous at record level; published only as aggregates) (UNICEF Venture Fund criterion 5:
 * publish measurable, real-time data). Data dictionary and setup:
 * src/telemetry/README.md.
 *
 * Every export is a no-op unless recording is both configured and allowed:
 *   - configured: VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY at build time
 *     (mode 'supabase'), or VITE_TELEMETRY=mock (mode 'mock', in memory only);
 *     otherwise mode 'off';
 *   - allowed: decided only from startSession(): 15-17 needs a valid class code
 *     AND consent; 18-24 and 25+ need consent.
 *
 * Nothing here sends names, free text, IP-derived data or device fingerprints.
 * Events wait in an offline queue (localStorage) and are sent in small batches
 * when the device is online.
 */
import { MAX_LEARNER_NO, QUIZ_FORM_TOTAL, validCohortCode, validLearnerNo } from './telemetry/cohort';
import { createTelemetry, type StartOptions } from './telemetry/core';
import { memoryStorage, safeStorage } from './telemetry/storage';
import { createMemoryTransport, createSupabaseTransport } from './telemetry/transports';
import type { AgeBand, CohortCheck, EraseResult, LabTransport, RefusalReason, TelemetryMode } from './telemetry/types';

export type { AgeBand, CohortCheck, EraseResult, RefusalReason, TelemetryMode };
export { MAX_LEARNER_NO, QUIZ_FORM_TOTAL, validCohortCode, validLearnerNo };

/** Set at build time by vite.config.ts (package.json version + short git commit, + "-dirty"/"-d" for uncommitted files). Shown in the About screen. */
declare const __APP_VERSION__: string | undefined;
export const APP_VERSION: string = typeof __APP_VERSION__ === 'string' && __APP_VERSION__ ? __APP_VERSION__ : 'lab-dev';

const env = import.meta.env;
const SUPABASE_URL: string | undefined = env.VITE_SUPABASE_URL || undefined;
const SUPABASE_ANON_KEY: string | undefined = env.VITE_SUPABASE_ANON_KEY || undefined;

function pickMode(): TelemetryMode {
  if (SUPABASE_URL && SUPABASE_ANON_KEY) return 'supabase';
  if (env.VITE_TELEMETRY === 'mock') return 'mock';
  // Development only: `localStorage['solarmind.telemetry.mode'] = 'mock'` turns on
  // mock mode without restarting the dev server. Ignored in production builds.
  if (import.meta.env.DEV) {
    try {
      if (localStorage.getItem('solarmind.telemetry.mode') === 'mock') return 'mock';
    } catch {
      // storage blocked
    }
  }
  return 'off';
}

export const TELEMETRY_MODE: TelemetryMode = typeof window === 'undefined' ? 'off' : pickMode();

const mock = TELEMETRY_MODE === 'mock' ? createMemoryTransport(!!import.meta.env.DEV) : null;
const transport: LabTransport | null =
  TELEMETRY_MODE === 'supabase' && SUPABASE_URL && SUPABASE_ANON_KEY
    ? createSupabaseTransport(SUPABASE_URL, SUPABASE_ANON_KEY)
    : mock;

const t = createTelemetry({
  mode: TELEMETRY_MODE,
  storage: typeof window === 'undefined' ? memoryStorage() : safeStorage('local'),
  tabStorage: typeof window === 'undefined' ? memoryStorage() : safeStorage('session'),
  transport,
  appVersion: APP_VERSION,
  newId,
});

/** A random identifier with no link to the person, the device hardware or the network. */
function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

if (transport && typeof window !== 'undefined') {
  // Send what is waiting: at start, when the connection returns, when the tab is hidden, and every 30 s.
  const flush = () => void t.flush();
  window.addEventListener('online', flush);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush());
  window.setInterval(() => t.queue.size > 0 && flush(), 30_000);
  setTimeout(flush, 1500);
}

if (import.meta.env.DEV && typeof window !== 'undefined') {
  // Development inspection helper (not in production builds).
  (window as unknown as { __telemetry: unknown }).__telemetry = {
    mode: TELEMETRY_MODE,
    queued: () => t.queue.items(),
    flush: () => t.flush(),
    sent: () => mock?.sent ?? null,
    setOffline: (v: boolean) => mock && (mock.offline = v),
  };
}

/**
 * Starts a NEW recorded session (a new random id every time; it never continues an earlier one).
 * `learnerNo` is the seat number 1-60 from the trainer's card; it is kept only
 * when `cohort` is a valid class code, otherwise it is dropped (null).
 */
export function startSession(o: {
  cohort: string | null;
  ageBand: AgeBand;
  gender?: 'f' | 'm' | null;
  consented: boolean;
  learnerNo?: number | null;
}): void {
  t.startSession(o satisfies StartOptions);
}

export function recordItemUnderstood(itemId: string): void {
  t.recordItemUnderstood(itemId);
}

/**
 * The trainee's FIRST answer to an item's check question (asked after "فهمت"):
 * `correct` is true when it was right on the first try. Later answers for the
 * same item in the same session are ignored. Also marks the item as understood.
 */
export function recordItemCheck(itemId: string, correct: boolean): void {
  t.recordItemCheck(itemId, correct);
}

export function recordScenario(o: { id: string; solvedFirstTry: boolean; hints: number; seconds: number }): void {
  t.recordScenario(o);
}

/**
 * Records the fixed pre/post form score. Only the first pre-test and the first
 * post-test of a session are kept. In a class session the post-test must come
 * after a pre-test (in this session, or for the same class and learner number).
 */
export function recordQuiz(o: { phase: 'pre' | 'post'; score: number; total: number }): void {
  t.recordQuiz(o);
}

/**
 * Entry screen: asks the database whether a class code is a real, active class.
 * 'valid' / 'invalid'; 'busy' = too many wrong codes tried, wait; 'unknown' = could not check
 * (offline or recording not configured). Sends only the class code, nothing about the person.
 */
export function checkCohort(code: string): Promise<CohortCheck> {
  return t.checkCohort(code);
}

/**
 * Called when the server refuses the running session (for example an unknown or closed class code
 * entered while offline). Recording has already stopped; the app must stop showing "recording".
 */
export function onSessionRefused(listener: (reason: RefusalReason) => void): () => void {
  return t.onSessionRefused(listener);
}

/**
 * Trainer's "next learner" button: sends waiting results if online, then forgets the running session.
 * Unsent results stay in the offline queue, detached from any running session: no names; pseudonymous
 * (session id, age band, class code, seat number); kept on this device until sent.
 */
export function endSession(o?: { timeoutMs?: number }): Promise<{ sent: number; remaining: number }> {
  return t.endSession(o);
}

/** True when this session is being recorded (configured AND allowed). */
export function isRecording(): boolean {
  return t.isRecording();
}

/** Is there a session this page can still delete (the running one, or the one that ended less than 2 minutes ago)? */
export function canErase(): boolean {
  return t.canErase();
}

/** Ms left to delete the session that ended (start screen, 2-minute window); null while it runs or when there is none. */
export function eraseWindowLeft(): number | null {
  return t.eraseWindowLeft();
}

/**
 * "Delete my data" (DPG indicator 7, docs/PRIVACY.md section 7): stops recording that session, removes its unsent
 * results from this device and, if it was sent, asks the server to delete it with the session's erase token
 * (kept in this page's memory only). See EraseResult for the answers.
 */
export function eraseMyData(): Promise<EraseResult> {
  return t.eraseMyData();
}

/** A new learner entered without recording: the previous learner's erase token is forgotten. */
export function forgetErasable(): void {
  t.forgetErasable();
}
