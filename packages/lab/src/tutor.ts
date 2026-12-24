import { C } from './content';

const TT = C.tutor;
import { answerLocal, serverAnswer, TUTOR_URL, type NearTopic, type TutorCtx } from './tutor/index';

/**
 * Tutor provider interface used by the store (ask → tutor.reply).
 *
 * - Offline (default): on-device retrieval over the lab's reviewed فصحى text,
 *   with safety guards and a Socratic follow-up. Since 15/12/2026 the search also uses a small
 *   on-device embedding model (multilingual-e5-small, MIT) to match questions by meaning; it never
 *   writes text, so every answer is still a reviewed passage (src/tutor/semantic.ts).
 * - Server (only when VITE_TUTOR_URL is set AND the session's age band is an adult
 *   band, 18-24 or 25+): the same passages go to our tutor gateway
 *   (packages/tutor-gateway), which asks a self-hosted open model
 *   (Qwen2.5-Instruct, Apache-2.0) to phrase the answer. The API key never
 *   lives in the browser; any failure falls back to retrieval.
 *
 * Age rule (docs/DPIA.md v0.3 section 5): the AI is for adults (18+) only. Learners aged
 * 15-17, and explore mode without an age band (under 15), always get the on-device
 * retrieval tutor, unless the build sets VITE_TUTOR_MINORS=1 (default off; only once the
 * separate conditions in the DPIA are met). Under-15s never reach the server.
 */
export type TutorContext = TutorCtx;

/**
 * Where one answer actually came from: the server model, or the on-device reviewed text found by keyword search
 * ('retrieval') or chosen by the on-device semantic model ('semantic', 22/12/2026).
 */
export type TutorVia = 'server' | 'retrieval' | 'semantic';
/** `near`: the tutor is not sure which topic is meant; the UI offers these as buttons instead of showing `text`. */
export interface TutorReply { text: string; via: TutorVia; near?: NearTopic[] }

export interface TutorProvider {
  reply(question: string, ctx: TutorContext): Promise<string>;
  /** Same answer plus its real source, so the UI can label each answer honestly. */
  replyWithSource(question: string, ctx: TutorContext): Promise<TutorReply>;
}

export { onTopic } from './tutor/index';
export const OFF_TOPIC_REPLY = C.ui.tutor.offTopic;

type AgeBand = '15-17' | '18-24' | '25+' | null;

/**
 * Build-time switch, default off: VITE_TUTOR_MINORS=1 lets 15-17 year olds reach the AI server.
 * Set it only after the separate conditions in docs/DPIA.md section 5 are met.
 */
export const TUTOR_MINORS: boolean = ((import.meta.env?.VITE_TUTOR_MINORS as string | undefined) ?? '').trim() === '1';

/**
 * May this session's questions go to the AI server? Adults (18-24, 25+) only; 15-17 only with
 * VITE_TUTOR_MINORS=1; never without an age band (explore mode, under 15).
 */
export function serverAllowedFor(ageBand: AgeBand, minors: boolean = TUTOR_MINORS): boolean {
  if (ageBand === '18-24' || ageBand === '25+') return true;
  return ageBand === '15-17' && minors;
}

/** Build capability: 'server' only when a gateway URL is configured (whether a session may use it: tutorModeFor). */
export const TUTOR_MODE: 'retrieval' | 'server' = TUTOR_URL ? 'server' : 'retrieval';

/** The tutor mode for one session. Only 'server' may let the UI say "AI". */
export function tutorModeFor(ageBand: AgeBand, url: string = TUTOR_URL, minors: boolean = TUTOR_MINORS): 'retrieval' | 'server' {
  return url && serverAllowedFor(ageBand, minors) ? 'server' : 'retrieval';
}

/**
 * General note under the chat header for this session. In server mode a single answer may still come
 * from the device (timeout or error), so the note names both; each answer carries its own label (tutorSourceText).
 */
export const tutorSourceNote = (ageBand: AgeBand, url: string = TUTOR_URL, minors: boolean = TUTOR_MINORS) =>
  tutorModeFor(ageBand, url, minors) === 'server' ? TT.sourceMixed : TT.source.retrieval;
/** Note for a session without an age band (never the server). Kept for compatibility. */
export const TUTOR_SOURCE_TEXT = TT.source.retrieval;
/** Label for one answer: «إجابة من النموذج على الخادم» or «إجابة من المعلومات المحفوظة في الجهاز». */
export const tutorSourceText = (via: TutorVia) => TT.source[via];
/** Shown instead of the free-text box for under-18s without a cohort code. */
export const TUTOR_OFF_FOR_MINORS_TEXT = TT.offForMinors;

/**
 * Free-text questions are off for 15–17 year olds unless they are in a supervised
 * class (cohort code). Item explanations and scenarios still work.
 * This decides only whether the question box is shown; where the answer comes from
 * (server or device) is decided separately by tutorModeFor, which keeps 15–17 on the device.
 */
export function tutorEnabled(o: { ageBand: '15-17' | '18-24' | '25+' | null; cohort?: string | null }) {
  if (o.ageBand === '15-17') return !!o.cohort;
  return o.ageBand !== null;
}

/** On-device: reviewed passages found by keyword search, plus the on-device semantic model when it has loaded. */
export const retrievalTutor: TutorProvider = {
  async reply(q, ctx) {
    return (await answerLocal(q, ctx)).text;
  },
  async replyWithSource(q, ctx) {
    const a = await answerLocal(q, ctx);
    return { text: a.text, via: a.semantic ? 'semantic' : 'retrieval', ...(a.near ? { near: a.near } : {}) };
  },
};

export const serverTutor: TutorProvider = {
  async reply(q, ctx) {
    return (await serverAnswer(q, ctx)).text;
  },
  async replyWithSource(q, ctx) {
    const a = await serverAnswer(q, ctx);
    return { text: a.text, via: a.via, ...(a.near ? { near: a.near } : {}) };
  },
};

/** Provider for one session: the server only for adult age bands (see serverAllowedFor). */
export const tutorFor = (ageBand: AgeBand, url: string = TUTOR_URL, minors: boolean = TUTOR_MINORS): TutorProvider =>
  tutorModeFor(ageBand, url, minors) === 'server' ? serverTutor : retrievalTutor;
