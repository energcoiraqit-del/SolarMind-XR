/**
 * Checks a reply from the tutor gateway before it is shown.
 * The gateway runs the same checks; the browser checks again so a broken or
 * tampered server can never put an invented number in front of a trainee.
 */
import { C } from '../content';
import { numbersIn } from './normalize';

export interface GatewayReply { answer: string; cite: string[]; ask: string }

const MAX_ANSWER = 700;
const URL_RE = /https?:\/\/|www\.|\.com\b|\.net\b|\.org\b/i;
/** The reply must be written in the lab's language: Arabic letters, or in the English lab English words and no Arabic. */
const ARABIC = /[؀-ۿ]/;
const SCRIPT = C.lang === 'en' ? { test: (t: string) => /[A-Za-z]{3,}/.test(t) && !ARABIC.test(t) } : ARABIC;

export function validReply(x: unknown, sent: { id: string; text: string }[]): x is GatewayReply {
  if (!x || typeof x !== 'object') return false;
  const r = x as Record<string, unknown>;
  if (typeof r.answer !== 'string' || typeof r.ask !== 'string' || !Array.isArray(r.cite)) return false;
  const answer = r.answer.trim();
  const ask = r.ask.trim();
  if (!answer || answer.length > MAX_ANSWER || ask.length > 300) return false;
  if (!SCRIPT.test(answer) || URL_RE.test(answer) || URL_RE.test(ask)) return false;
  const cite = r.cite.filter((c): c is string => typeof c === 'string');
  if (!cite.length || cite.length !== r.cite.length) return false;
  const byId = new Map(sent.map((p) => [p.id, p.text]));
  if (!cite.every((c) => byId.has(c))) return false;
  return numbersGrounded(`${answer} ${ask}`, cite.map((c) => byId.get(c)!).join(' '));
}

/** Every number in the reply must appear in the cited passages. */
export function numbersGrounded(reply: string, cited: string) {
  const allowed = new Set(numbersIn(cited));
  return numbersIn(reply).every((n) => allowed.has(n));
}
