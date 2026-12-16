/**
 * The tutor's tokenizer in its own Web Worker (16/12/2026, weak-device test): reading tokenizer.json (17 MB) and
 * building the tokenizer took one main-thread task of about 0.8 s on a fast laptop (more on a phone or headset),
 * which would freeze the 3D / VR frame loop. Here it runs off the main thread; the main thread only sends the
 * question text and gets back the token ids. Same files, same code (@huggingface/tokenizers), same ids.
 *
 * Messages: { id, type: 'init', tokenizer, config } (URLs of the lab's own files) → { id, ok };
 *           { id, type: 'encode', text } → { id, ok, ids, attention_mask }. Any error → { id, ok: false, error }.
 */
import { Tokenizer } from '@huggingface/tokenizers';

interface Init { id: number; type: 'init'; tokenizer: string; config: string }
interface Encode { id: number; type: 'encode'; text: string }

let tok: Tokenizer | null = null;
const getJson = async (url: string): Promise<object> => {
  const r = await fetch(url, { credentials: 'same-origin' });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return (await r.json()) as object;
};

self.onmessage = async (e: MessageEvent<Init | Encode>) => {
  const msg = e.data;
  try {
    if (msg.type === 'init') {
      const [tj, tc] = await Promise.all([getJson(msg.tokenizer), getJson(msg.config)]);
      tok = new Tokenizer(tj, tc);
      self.postMessage({ id: msg.id, ok: true });
    } else {
      if (!tok) throw new Error('tokenizer not ready');
      const r = tok.encode(msg.text);
      self.postMessage({ id: msg.id, ok: true, ids: Array.from(r.ids), attention_mask: Array.from(r.attention_mask) });
    }
  } catch (err) {
    self.postMessage({ id: msg.id, ok: false, error: String(err) });
  }
};
