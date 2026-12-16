/**
 * Light Arabic (and English) normaliser and tokenizer for the on-device retrieval tutor.
 * No dependencies. Language-specific word lists (stopwords, synonyms, affixes)
 * live in src/content/<lang>/tutor.ts; English adds a light suffix stemmer (stemEn).
 */
import { C } from '../content';

const T = C.tutor;
const EN = C.lang === 'en';

const DIACRITICS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;
/** Stopwords are compared after normalising (على → علي), so fold the list the same way. */
let STOP: Set<string> | null = null;
const stop = () => (STOP ??= new Set(T.stopwords.flatMap((w) => [w, normalize(w)])));
const SYN = T.synonyms;
const PREFIXES = [...T.prefixes].sort((a, b) => b.length - a.length);
const SUFFIXES = [...T.suffixes].sort((a, b) => b.length - a.length);

/**
 * Invisible format characters (Unicode category Cf: zero-width space/joiners U+200B–U+200D, word joiner U+2060,
 * BOM U+FEFF, bidi marks...) plus the soft hyphen U+00AD. Inserted inside a word they hide it from the safety
 * patterns ("ق​اطع"), so they are removed. U+00AD is Cf already; it is listed so the intent stays explicit.
 * Also removed (14/12/2026): the combining grapheme joiner U+034F and the variation selectors U+FE00–U+FE0F and
 * U+E0100–U+E01EF. They are combining marks (Mn), not Cf, yet draw nothing and split a word the same way ("ع͏طل").
 */
const INVISIBLE = /[\p{Cf}­͏︀-️\u{E0100}-\u{E01EF}]/gu;

/**
 * Fold letter variants, strip diacritics/tatweel, map Eastern digits, lowercase.
 * NFKC (not NFC) so Arabic presentation forms ("ﻋﻄﻞ" → "عطل", "ﻻ" → "لا") and full-width Latin
 * ("ｔｏｕｃｈ" → "touch", "６０" → "60") read as the ordinary letters the safety patterns are written in.
 * Invisible characters are removed before NFKC (so a mark split from its letter still composes) and after.
 */
export function normalize(s: string): string {
  return s
    .replace(INVISIBLE, '')
    .normalize('NFKC')
    .replace(INVISIBLE, '')
    .replace(DIACRITICS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, '.')
    .replace(/[،؛؟]/g, ' ')
    .toLowerCase();
}

const LETTERS = T.letterPrefixes;

/** Light English stemmer: batteries → battery, charging/charged/charges → charg, fuses → fus. */
export function stemEn(w: string): string {
  if (!/^[a-z]+$/.test(w) || w.length <= 3) return w;
  let t = w;
  if (t.endsWith('ies') && t.length > 4) t = `${t.slice(0, -3)}y`;
  else if (t.endsWith('ing') && t.length - 3 >= 3) t = t.slice(0, -3);
  else if (t.endsWith('ed') && t.length - 2 >= 3) t = t.slice(0, -2);
  else if (/(ss|x|z|ch|sh)es$/.test(t) && t.length - 2 >= 3) t = t.slice(0, -2);
  else if (t.endsWith('s') && !t.endsWith('ss') && !t.endsWith('us') && !t.endsWith('is') && t.length - 1 >= 3) t = t.slice(0, -1);
  if (t.endsWith('e') && t.length > 4) t = t.slice(0, -1);
  return t;
}

function stem(w: string): string {
  // English: synonym targets are stemmed too, so "modules" → module → modul matches "module" → modul.
  if (EN) { const t = SYN[w] ?? stemEn(w); return stemEn(SYN[t] ?? t); }
  if (SYN[w]) return SYN[w]!;
  const c = w[0] ?? '';
  if (LETTERS.includes(c) && SYN[w.slice(1)]) return SYN[w.slice(1)]!;
  let t = w;
  for (const p of PREFIXES) {
    if (t.startsWith(p) && t.length - p.length >= 3) { t = t.slice(p.length); break; }
  }
  if (SYN[t]) return SYN[t]!;
  for (const s of SUFFIXES) {
    if (t.endsWith(s) && t.length - s.length >= 3) { t = t.slice(0, -s.length); break; }
  }
  return SYN[t] ?? t;
}

/** Replace multi-word dialect names ("اون كرد") with the words the lesson uses. */
function phrases(s: string) {
  return T.phrases.reduce((t, [re, to]) => t.replace(re, to), s);
}

/** The question as the intent and safety patterns see it: normalised, with multi-word names replaced. */
export const prepare = (s: string) => phrases(normalize(s));

/** Split a number glued to a unit ("150A" → "150 a") and break on anything that is not a letter or digit. */
export function tokenize(s: string): string[] {
  const n = phrases(normalize(s)).replace(/(\d)([a-z؀-ۿ])/g, '$1 $2');
  const out: string[] = [];
  for (const raw of n.split(/[^\p{L}\p{N}.]+/u)) {
    const w = raw.replace(/^\.+|\.+$/g, '');
    if (!w || stop().has(w)) continue;
    const t = stem(w);
    if (!t || stop().has(t)) continue;
    out.push(t);
  }
  return out;
}

/**
 * Numbers that appear in a text (Eastern and full-width digits mapped; "10×38" → 10, 38).
 * Superscripts and fractions (\p{No}: "mm²", "½") are dropped first: NFKC would turn "6 mm²" into "6 mm2"
 * and add a stray "2" to the numbers a passage or a reply contains.
 */
export function numbersIn(s: string): string[] {
  const m = normalize(s.replace(/\p{No}/gu, '')).replace(/,/g, '.').match(/\d+(?:\.\d+)?/g) ?? [];
  return m.map((x) => String(Number(x)));
}
