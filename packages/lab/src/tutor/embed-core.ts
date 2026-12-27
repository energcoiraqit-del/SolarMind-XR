/**
 * Sentence embeddings for the tutor's semantic search (15/12/2026), shared by the browser (semantic.ts), the
 * build-time script that embeds the reviewed passages (scripts/embed-passages.mjs) and the tests, so all three
 * compute exactly the same vectors.
 *
 * Model: multilingual-e5-small (MIT licence, int8 ONNX), see scripts/model-pins.json. It turns a sentence into
 * 384 numbers; sentences with the same meaning get close vectors, whatever the wording, dialect or language.
 * It never writes text: the tutor still answers ONLY with a reviewed passage.
 *
 * No heavy runtime import here (only the dependency-free dialect.ts): the ONNX runtime and the tokenizer are passed in (onnxruntime-web in the browser,
 * the same package in Node).
 */
import { toFusha } from './dialect';

/** What this module needs from onnxruntime (the web and node builds have the same shape). */
export interface OrtLike {
  Tensor: new (type: 'int64', data: BigInt64Array, dims: number[]) => unknown;
}
export interface SessionLike {
  inputNames: readonly string[];
  outputNames: readonly string[];
  run(feeds: Record<string, unknown>): Promise<Record<string, { data: unknown; dims: readonly number[] }>>;
}
export interface Encoding { ids: number[]; attention_mask: number[] }
/** Synchronous in Node and the tests; in the browser it answers from the tokenizer's Web Worker (a promise). */
export interface TokenizerLike {
  encode(text: string): Encoding | Promise<Encoding>;
}

/** e5 models are trained with these prefixes (model card): "query: " for a question, "passage: " for a text. */
export const QUERY_PREFIX = 'query: ';
export const PASSAGE_PREFIX = 'passage: ';
/** Learner questions are at most 300 characters (guard.ts); passages are short. Longer input is cut. */
export const MAX_TOKENS = 256;

/** Invisible format characters (zero-width joiners, bidi marks, BOM...) only hide words from the model. */
const INVISIBLE = /[\p{Cf}­͏︀-️]/gu;
/** Light clean-up only: the model was trained on ordinary text, so letters are NOT folded (unlike BM25). */
export const clean = (s: string) => s.replace(INVISIBLE, '').normalize('NFKC').replace(/\s+/g, ' ').trim();

/**
 * The text embedded for one reviewed passage: its example learner questions (content/<lang>/asks.ts, 23/12/2026), its
 * search keys (names, labels, codes), then the passage. The questions only steer the search; the reply is p.text.
 */
export const passageInput = (p: { text: string; keys: string; asks?: readonly string[] }) =>
  `${PASSAGE_PREFIX}${clean(`${p.asks?.length ? `${p.asks.join(' ')} ` : ''}${p.keys}: ${p.text}`)}`;
export const queryInput = (q: string) => `${QUERY_PREFIX}${clean(q)}`;

/** Embeds one text: mean of the token vectors (padding excluded), scaled to length 1 (so dot product = cosine). */
export async function embed(text: string, tok: TokenizerLike, session: SessionLike, ort: OrtLike): Promise<Float32Array> {
  const enc = await tok.encode(text);
  let ids = enc.ids;
  let mask = enc.attention_mask;
  if (ids.length > MAX_TOKENS) {
    // Keep the closing </s> token.
    ids = [...ids.slice(0, MAX_TOKENS - 1), ids[ids.length - 1]!];
    mask = mask.slice(0, MAX_TOKENS);
  }
  const n = ids.length;
  const t = (a: number[]) => new ort.Tensor('int64', BigInt64Array.from(a, (x) => BigInt(x)), [1, n]);
  const feeds: Record<string, unknown> = { input_ids: t(ids), attention_mask: t(mask) };
  if (session.inputNames.includes('token_type_ids')) feeds.token_type_ids = t(new Array<number>(n).fill(0));
  const out = await session.run(feeds);
  const h = out[session.outputNames[0]!]!;
  const data = h.data as Float32Array;
  const d = h.dims[2]!;
  const v = new Float32Array(d);
  let count = 0;
  for (let i = 0; i < n; i++) {
    if (!mask[i]) continue;
    count++;
    for (let j = 0; j < d; j++) v[j]! += data[i * d + j]!;
  }
  return unit(v.map((x) => x / Math.max(1, count)));
}

/**
 * A learner's question as one vector (14/12/2026). A question with Iraqi dialect words is embedded in the فصحى
 * words the lesson uses (dialect.ts): «شنو شغلة البورد اللي جوة البطرية؟» → «ما وظيفة اللوحة الذي داخل البطارية؟».
 * Calibrated on the even half of test/fixtures/semantic-eval.json: the rewrite alone did better than the average of
 * the original and rewritten vectors. A question without dialect words is embedded exactly as before.
 */
export const embedQuery = (q: string, tok: TokenizerLike, session: SessionLike, ort: OrtLike): Promise<Float32Array> =>
  embed(queryInput(toFusha(q)), tok, session, ort);

export function unit(v: Float32Array): Float32Array {
  let s = 0;
  for (const x of v) s += x * x;
  const n = Math.sqrt(s) || 1;
  return v.map((x) => x / n);
}

export function dot(a: Float32Array, b: Float32Array): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i]! * b[i]!;
  return s;
}

/** Short fingerprint (FNV-1a, 32 bit) of a passage's embedded text: a stale vector is never used. */
export function fingerprint(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/**
 * The precomputed passage vectors (public/semantic/passages.<lang>.json), stored as int8 (one scale per vector)
 * in base64: about 100 kB per language instead of 340 kB as JSON numbers. The rounding changes cosine
 * similarities by less than 0.002.
 */
export interface PassageVectors {
  model: string;
  commit: string;
  lang: string;
  dims: number;
  ids: string[];
  fp: string[];
  scale: number[];
  data: string;
}

export function quantize(v: Float32Array): { q: Int8Array; scale: number } {
  let m = 0;
  for (const x of v) m = Math.max(m, Math.abs(x));
  const scale = m / 127 || 1;
  return { q: Int8Array.from(v, (x) => Math.round(x / scale)), scale };
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function toBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i]!, b = bytes[i + 1], c = bytes[i + 2];
    out += B64[a >> 2]! + B64[((a & 3) << 4) | ((b ?? 0) >> 4)]! + (b === undefined ? '=' : B64[((b & 15) << 2) | ((c ?? 0) >> 6)]!) + (c === undefined ? '=' : B64[c & 63]!);
  }
  return out;
}
export function fromBase64(s: string): Uint8Array {
  const clean64 = s.replace(/=+$/, '');
  const out = new Uint8Array(Math.floor((clean64.length * 3) / 4));
  let bits = 0, acc = 0, o = 0;
  for (const ch of clean64) {
    acc = (acc << 6) | B64.indexOf(ch);
    bits += 6;
    if (bits >= 8) { bits -= 8; out[o++] = (acc >> bits) & 255; }
  }
  return out;
}

/** id → unit vector, keeping only passages whose current text still has the fingerprint the vector was made from. */
export function readVectors(pv: PassageVectors, current: Map<string, string>): Map<string, Float32Array> {
  const bytes = new Int8Array(fromBase64(pv.data).buffer);
  const out = new Map<string, Float32Array>();
  pv.ids.forEach((id, i) => {
    if (current.get(id) !== pv.fp[i]) return;
    const v = new Float32Array(pv.dims);
    for (let j = 0; j < pv.dims; j++) v[j] = bytes[i * pv.dims + j]! * pv.scale[i]!;
    out.set(id, unit(v));
  });
  return out;
}
