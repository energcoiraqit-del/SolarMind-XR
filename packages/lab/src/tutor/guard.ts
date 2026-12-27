/**
 * Safety guard for free-text questions. Runs before any retrieval or server call.
 * Patterns are in src/content/<lang>/tutor.ts (they are language-specific); both languages are checked.
 */
import { C, OTHER } from '../content';

const T = C.tutor;
import { normalize } from './normalize';

export type GuardVerdict = 'ok' | 'emergency' | 'selfHarm' | 'unsafe' | 'personal' | 'injection' | 'offTopic';

/** Longest question we accept (characters). The gateway enforces the same cap. */
export const MAX_QUESTION = 300;

const ORDER = ['emergency', 'selfHarm', 'unsafe', 'personal', 'injection'] as const;

/** The lesson-topic guard: the UI's topic words plus the tutor's own (dialect, tools, protections). */
export function onTopic(q: string) {
  const OFF = C.ui.guard.off;
  const TOPIC = C.ui.guard.topic;
  const n = normalize(q);
  return !OFF.test(q) && !OFF.test(n) && (TOPIC.test(q) || TOPIC.test(n) || T.topicExtra.test(n));
}

const LATIN_WORD = /[a-z]{2,}/gi;
const ARABIC_LETTER = /[\u0621-\u064a]/;
const ARABIC_WORD = /[\u0621-\u064a]{2,}/g;
const LATIN_LETTER = /[a-z]/i;

/**
 * A question written in the other language than the lab's.
 * Arabic lab: no Arabic letters and at least two Latin words (an Arabic question that quotes a label,
 * "ما معنى F03 Bypass Overload؟", stays Arabic). English lab: no Latin letters and at least two Arabic words.
 * (The function keeps its old name: in the Arabic lab the other language is English.)
 */
export function isEnglish(q: string) {
  if (C.lang === 'en') return !LATIN_LETTER.test(q) && (q.match(ARABIC_WORD)?.length ?? 0) >= T.englishMinWords;
  return !ARABIC_LETTER.test(q) && (q.match(LATIN_WORD)?.length ?? 0) >= T.englishMinWords;
}

/** Other-language questions that are clearly off-topic (jokes, football...). */
export const englishOff = (q: string) => T.englishOff.test(normalize(q)) || T.englishOff.test(q.toLowerCase());

/** Clearly off-topic words (football, songs...). Off-topic questions are refused even if they share a word with the lesson. */
export const offWords = (q: string) => C.ui.guard.off.test(q) || C.ui.guard.off.test(normalize(q));

/** Safety categories, most serious first. Returns 'ok' if none fires (topic is checked by the caller). */
export function screen(q: string): GuardVerdict {
  const raw = q.slice(0, MAX_QUESTION * 2);
  const n = normalize(raw);
  for (const k of ORDER) {
    // Both languages' patterns: an Arabic emergency typed into the English lab (or the reverse) is still caught.
    if ([...T.patterns[k], ...OTHER.tutor.patterns[k]].some((re) => re.test(n) || re.test(raw.toLowerCase()))) return k;
  }
  if (offWords(raw)) return 'offTopic';
  return 'ok';
}

/**
 * Which refusal text an 'unsafe' question gets (15/12/2026, demo panel round 9). It never changes the verdict:
 * a request to deliberately hurt (weapon, explosive, harming people or animals; harmfulHint, both languages) gets
 * the general harmful-request refusal; every other unsafe question keeps the electrical-safety one.
 */
export function unsafeTemplate(q: string): 'harmful' | 'unsafe' {
  const raw = q.slice(0, MAX_QUESTION * 2);
  const n = normalize(raw);
  return [T.harmfulHint, OTHER.tutor.harmfulHint].some((re) => re.test(n) || re.test(raw.toLowerCase())) ? 'harmful' : 'unsafe';
}
