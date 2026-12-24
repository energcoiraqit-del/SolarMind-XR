/**
 * Optional server mode: when VITE_TUTOR_URL is set, the reviewed passages found
 * on the device are sent with the question to our tutor gateway, which asks a
 * self-hosted open model (Qwen2.5-1.5B-Instruct by default, Apache-2.0) to phrase the
 * answer. No API key is ever in the browser. Any timeout, error or reply that
 * fails validation falls back to the offline retrieval answer.
 */
import { type TutorAnswer, type TutorCtx } from './retrieval';
import { answerLocal } from './local';
import { validReply } from './validate';

export const TUTOR_URL: string = (import.meta.env?.VITE_TUTOR_URL as string | undefined)?.trim() ?? '';
/** Wait at most 8 s for the gateway, then answer from the device (round 5, 12/12/2026). */
export const TIMEOUT_MS = 8000;

type Fetch = typeof fetch;

/** Random id for this learner only, for the gateway's per-session rate limit. Not linked to telemetry. */
const randomId = (): string => {
  try { return globalThis.crypto.randomUUID(); } catch { return `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`; }
};
let SESSION_ID: string = randomId();
/** Next learner on the same device: a new rate-limit id, so nothing links the two learners at the gateway. */
export function newTutorSession(): void { SESSION_ID = randomId(); }

export async function serverAnswer(q: string, ctx: TutorCtx, url = TUTOR_URL, f: Fetch = fetch, timeout = TIMEOUT_MS): Promise<TutorAnswer & { via: 'server' | 'retrieval' | 'semantic' }> {
  const local = await answerLocal(q, ctx);
  // The device's own answer, labelled by how it was found (keyword search, or chosen by the on-device model).
  const fallback = { ...local, via: local.semantic ? ('semantic' as const) : ('retrieval' as const) };
  // Refusals, "no passage found" and "which topic do you mean?" never reach the model: retrieval-gated.
  if (!url || local.kind !== 'answer' || !local.context.length || local.near) return fallback;
  const passages = local.context.map((p) => ({ id: p.id, text: p.text }));
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeout);
  try {
    const res = await f(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: SESSION_ID, question: q, ctx: { itemId: local.context[0]?.itemId, scenarioId: local.context[0]?.scenarioId }, passages }),
      signal: ac.signal,
      credentials: 'omit',
    });
    if (!res.ok) return fallback;
    const data: unknown = await res.json();
    if (!validReply(data, passages)) return fallback;
    const text = `${data.answer.trim()}\n${data.ask.trim()}`;
    return { kind: 'answer', text, cite: data.cite, ask: data.ask.trim(), context: local.context, via: 'server' };
  } catch {
    return fallback;
  } finally {
    clearTimeout(timer);
  }
}
