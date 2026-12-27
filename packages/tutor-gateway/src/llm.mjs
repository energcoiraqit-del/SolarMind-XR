/**
 * Call llama.cpp `llama-server` through its OpenAI-compatible endpoint.
 * The optional LLM_KEY (llama-server --api-key) is sent only from this server.
 */
import { replySchema } from './guard.mjs';
import { SYSTEM_PROMPT, userMessage } from './prompt.ar.mjs';

/**
 * `signal` (optional) aborts the call early, e.g. when the browser has gone away: llama-server
 * then stops generating for this request and its slot is free again.
 */
export async function askModel(cfg, question, passages, f = fetch, signal) {
  const ids = passages.map((p) => p.id);
  const schema = replySchema(ids);
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), cfg.llmTimeoutMs);
  const onAbort = () => ac.abort();
  if (signal?.aborted) ac.abort();
  else signal?.addEventListener('abort', onAbort, { once: true });
  try {
    const res = await f(`${cfg.llmUrl.replace(/\/$/, '')}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(cfg.llmKey ? { Authorization: `Bearer ${cfg.llmKey}` } : {}) },
      body: JSON.stringify({
        model: cfg.llmModel,
        temperature: 0.2,
        max_tokens: 400,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userMessage(question, passages) },
        ],
        // llama.cpp converts the schema to a grammar, so the output is always this JSON shape.
        response_format: { type: 'json_schema', json_schema: { name: 'tutor_reply', strict: true, schema } },
      }),
      signal: ac.signal,
    });
    if (!res.ok) return { ok: false, reason: `llm-${res.status}` };
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== 'string') return { ok: false, reason: 'llm-empty' };
    try {
      return { ok: true, value: JSON.parse(content) };
    } catch {
      return { ok: false, reason: 'llm-not-json' };
    }
  } catch {
    return { ok: false, reason: signal?.aborted ? 'client-closed' : 'llm-unreachable' };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}
