/**
 * On-device semantic search for the tutor (15/12/2026): a small open multilingual model (multilingual-e5-small,
 * MIT licence) turns the learner's question into a vector in the browser, and the lab compares it with the
 * precomputed vectors of its reviewed passages (public/semantic/passages.<lang>.json). The question never leaves
 * the device, and the model never writes text: the answer is always one of the reviewed passages.
 *
 * - Self-hosted only: the model files are served by the lab itself (public/models/, fetched at deploy time by
 *   scripts/fetch-model.mjs) and the WebAssembly runtime is a file of this build. Nothing is fetched from a CDN
 *   or from Hugging Face at run time.
 * - Opt-in (15/12/2026, panel finding: a learner on paid mobile data must not pay ~150 MB without being asked):
 *   when the model files are NOT already in the lab's model cache (Cache Storage "solarmind-model-*", filled by
 *   the service worker), nothing is downloaded. The tutor answers by keyword search and the chat shows one small
 *   offer with a «Download now» button (smartState 'offer'). The download starts only when the learner presses
 *   it, or when the trainer opened the lab with the link switch `?ai=1` (preload over school Wi-Fi, started at
 *   once). The choice lives in memory only; nothing is stored besides the model cache itself. Files already in
 *   the cache are used silently (no offer), loaded at the first free-text question as before.
 * - Lazy: once allowed, the first question waits at most FIRST_WAIT_MS for the model; if it is not ready, that
 *   question gets the keyword answer and the model keeps loading for the next ones.
 * - Off the main thread: onnxruntime-web runs the model in its proxy Web Worker (ort.env.wasm.proxy), so model
 *   setup and each question do not stall the 3D / VR frame loop.
 * - Never breaks the tutor: any failure (no WebAssembly, low memory, Save-Data, missing files, wrong size or
 *   checksum, a slow question) returns null, and the tutor answers with keyword search alone.
 * - Weak devices (16/12/2026, panel finding on peak memory): loading needs about 0.5–0.8 GB at its peak (measured:
 *   Node RSS 796 MB; the browser's model worker plus the tab, see docs/deploy/semantic-tutor-test-2026-12-15.md,
 *   "Weak devices 16/12/2026"). So devices reporting under 4 GB, or a JavaScript heap limit under 512 MiB, stay on
 *   keyword search with no offer; and a device that is still too slow once loaded (a timed probe question longer
 *   than QUESTION_TIMEOUT_MS, so every later question would fall back anyway) releases the model and stays on
 *   keyword search.
 */
import { C } from '../content';
import { passages } from './kb';
import { dot, embedQuery, fingerprint, passageInput, readVectors, type PassageVectors, type SessionLike, type TokenizerLike, type OrtLike, type Encoding } from './embed-core';

const BASE: string = (import.meta.env?.BASE_URL as string | undefined) ?? './';
export const MODEL_DIR = `${BASE}models/multilingual-e5-small/`;
export const VECTORS_URL = `${BASE}semantic/passages.${C.lang}.json`;
/** The first question waits this long for the model, later questions not at all while it is still loading. */
export const FIRST_WAIT_MS = 3000;
/** One question's embedding must finish within this time, else the keyword answer is used. */
export const QUESTION_TIMEOUT_MS = 2500;
/**
 * Devices that report less memory than this (GB, Chrome's navigator.deviceMemory, rounded down to 0.25 / 0.5 / 1 /
 * 2 / 4 / 8) stay on keyword search. Raised from 2 to 4 on 16/12/2026: a 2–3 GB phone reports 2 and the model's
 * peak (about 0.5–0.8 GB) on top of the 3D lab is too much for it.
 */
export const MIN_DEVICE_MEMORY_GB = 4;
/** Chrome's JavaScript heap limit (performance.memory.jsHeapSizeLimit) below this: keyword search only. */
export const MIN_JS_HEAP_LIMIT = 512 * 1024 * 1024;
/** Run onnxruntime-web in its own Web Worker (proxy) so the model never blocks the main (3D / VR) thread. */
const PROXY = true;

export interface Engine { sims(q: string): Promise<Map<string, number>> }

type Status = 'idle' | 'loading' | 'ready' | 'off';
let status: Status = 'idle';
let loading: Promise<Engine | null> | null = null;
let injected: Engine | null | undefined;
let asked = false;

/** Tests: use this engine (or null = keyword only) instead of loading the model. */
export function setSemanticEngine(e: Engine | null | undefined) { injected = e; asked = false; }
export const semanticStatus = (): Status => status;

/** Prefix of the service worker's model cache (vite.config.ts names it solarmind-model-<hash of the files>). */
export const MODEL_CACHE_PREFIX = 'solarmind-model-';

/** Trainer link switch `?ai=1` (also `true` / `on` / `yes`): the model may download without the button. */
export function aiLinkFlag(search: string | undefined): boolean {
  try { return ['1', 'true', 'on', 'yes'].includes((new URLSearchParams(search ?? '').get('ai') ?? '').trim().toLowerCase()); } catch { return false; }
}

interface EnvLike {
  WebAssembly?: unknown; fetch?: unknown; window?: unknown;
  navigator?: { deviceMemory?: number; connection?: { saveData?: boolean } };
  performance?: { memory?: { jsHeapSizeLimit?: number } };
}
/**
 * The skip rules: no WebAssembly, under 4 GB of reported memory (16/12/2026; was 2 GB), a JavaScript heap limit
 * under 512 MiB (Chrome only), or the browser's Save-Data switch → keyword search only, no offer. Browsers that do
 * not report memory (Safari, Firefox) pass: there the opt-in button (whose text says a recent device is needed) and
 * the slow-device probe after loading are the guards, and nothing ever downloads by itself.
 */
export function envSupported(g: EnvLike): boolean {
  if (typeof g.window === 'undefined' || typeof g.WebAssembly !== 'object' || typeof g.fetch !== 'function') return false;
  const mem = g.navigator?.deviceMemory;
  if (typeof mem === 'number' && mem < MIN_DEVICE_MEMORY_GB) return false;
  const heap = g.performance?.memory?.jsHeapSizeLimit;
  if (typeof heap === 'number' && heap > 0 && heap < MIN_JS_HEAP_LIMIT) return false;
  if (g.navigator?.connection?.saveData) return false;
  return true;
}

/** What to do with the model: 'off' (keyword only), 'offer' (show the button, download nothing) or 'load'. */
export type ModelPlan = 'off' | 'offer' | 'load';
export function modelPlan(o: { supported: boolean; cached: boolean; link: boolean; chosen: boolean }): ModelPlan {
  if (!o.supported) return 'off';
  return o.cached || o.link || o.chosen ? 'load' : 'offer';
}

/** Are the model files (manifest, every part, tokenizer files) already in the service worker's model cache? */
async function modelCached(): Promise<boolean> {
  try {
    const cs = (globalThis as { caches?: CacheStorage }).caches;
    if (!cs || typeof location === 'undefined') return false;
    const abs = (f: string) => new URL(`${MODEL_DIR}${f}`, location.href).href;
    for (const name of (await cs.keys()).filter((k) => k.startsWith(MODEL_CACHE_PREFIX))) {
      const c = await cs.open(name);
      const mr = await c.match(abs('manifest.json'));
      if (!mr) continue;
      const m = (await mr.json()) as Manifest;
      const need = [...m.model.parts, ...m.files.map((f) => f.name)];
      if ((await Promise.all(need.map((f) => c.match(abs(f))))).every(Boolean)) return true;
    }
  } catch { /* no Cache Storage (plain http, private mode): treated as not cached */ }
  return false;
}

/** The parts of the outside world this module reads; tests replace them (setSemanticEnv). */
interface Env { supported: () => boolean; cached: () => Promise<boolean>; link: boolean; load: (progress: (loaded: number, total: number) => void) => Promise<Engine | null> }
const realEnv = (): Env => ({
  // Read each global by name (globalThis's properties are not enumerable, so they cannot be spread).
  supported: () => {
    if (import.meta.env?.MODE === 'test') return false;
    const g = globalThis as EnvLike;
    return envSupported({ window: typeof window === 'undefined' ? undefined : window, WebAssembly: g.WebAssembly, fetch: typeof fetch === 'function' ? fetch : undefined, navigator: g.navigator, performance: (globalThis as { performance?: EnvLike['performance'] }).performance });
  },
  cached: modelCached,
  link: aiLinkFlag(globalThis.location?.search),
  load,
});
let env: Env = realEnv();
let cachedP: Promise<boolean> | null = null;
/** The learner pressed «Download now» (memory only, this tab). */
let chosen = false;

/** Tests: replace parts of the environment (undefined = back to the real one) and reset the state. */
export function setSemanticEnv(e?: Partial<Env>) {
  env = { ...realEnv(), ...(e ?? {}) };
  status = 'idle'; loading = null; asked = false; chosen = false; cachedP = null;
  smart = { state: 'hidden', loaded: 0, total: 0 };
  emit();
}

/**
 * What the chat panel shows about the model: nothing ('hidden': not offered, not supported, or used silently from
 * the cache), the offer, or the progress of a download the learner or trainer chose, then 'ready' / 'failed'.
 */
export type SmartState = 'hidden' | 'offer' | 'loading' | 'ready' | 'failed';
export interface Smart { state: SmartState; loaded: number; total: number }
let smart: Smart = { state: 'hidden', loaded: 0, total: 0 };
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const setSmart = (p: Partial<Smart>) => { smart = { ...smart, ...p }; emit(); };
export const getSmart = (): Smart => smart;
export function onSmart(f: () => void): () => void { subs.add(f); return () => { subs.delete(f); }; }
/** Whole percent of the model downloaded (0..100). */
export const smartPercent = (s: Smart = smart): number => (s.total > 0 ? Math.min(100, Math.floor((s.loaded * 100) / s.total)) : 0);

const isCached = (): Promise<boolean> => (cachedP ??= env.cached().catch(() => false));

/** Start loading (only called once the plan is 'load'). `visible`: show progress (it is a download, not the cache). */
function startModel(visible: boolean): void {
  if (loading) return;
  status = 'loading';
  if (visible) setSmart({ state: 'loading', loaded: 0, total: 0 });
  const progress = (loaded: number, total: number) => { if (visible) setSmart({ loaded, total }); };
  loading = env.load(progress).then(
    (e) => { status = e ? 'ready' : 'off'; if (visible) setSmart({ state: e ? 'ready' : 'failed' }); return e; },
    () => { status = 'off'; if (visible) setSmart({ state: 'failed' }); return null; },
  );
}

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url, { credentials: 'same-origin' });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return (await r.json()) as T;
}

interface Manifest { commit: string; model: { size: number; sha256: string; parts: string[] }; files: { role: string; name: string; sha256: string }[] }

async function sha256Hex(b: Uint8Array): Promise<string | null> {
  try {
    const d = await globalThis.crypto.subtle.digest('SHA-256', b as BufferSource);
    return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, '0')).join('');
  } catch {
    return null; // not a secure context (plain http on a LAN): the size check still applies
  }
}

/**
 * The tokenizer, built and run in its own Web Worker (tokenizer.worker.ts, 16/12/2026): building it from the 17 MB
 * tokenizer.json was one main-thread task of about 0.8 s on a fast laptop. Without Worker support it is built here.
 */
async function workerTokenizer(tokenizerUrl: string, configUrl: string): Promise<TokenizerLike & { dispose?: () => void }> {
  if (typeof Worker === 'undefined') {
    const [tokMod, tj, tc] = await Promise.all([import('@huggingface/tokenizers'), getJson<object>(tokenizerUrl), getJson<object>(configUrl)]);
    return new tokMod.Tokenizer(tj, tc) as unknown as TokenizerLike;
  }
  const w = new Worker(new URL('./tokenizer.worker.ts', import.meta.url), { type: 'module' });
  let next = 0;
  const waiting = new Map<number, { ok: (v: Encoding & { ok: boolean }) => void; fail: (e: Error) => void }>();
  w.onmessage = (e: MessageEvent<Encoding & { id: number; ok: boolean; error?: string }>) => {
    const p = waiting.get(e.data.id);
    if (!p) return;
    waiting.delete(e.data.id);
    if (e.data.ok) p.ok(e.data); else p.fail(new Error(e.data.error ?? 'tokenizer error'));
  };
  w.onerror = () => { for (const p of waiting.values()) p.fail(new Error('tokenizer worker failed')); waiting.clear(); };
  const call = (msg: object) => new Promise<Encoding & { ok: boolean }>((ok, fail) => { const id = next++; waiting.set(id, { ok, fail }); w.postMessage({ ...msg, id }); });
  try {
    await call({ type: 'init', tokenizer: tokenizerUrl, config: configUrl });
  } catch (e) {
    w.terminate();
    throw e;
  }
  return {
    encode: async (text: string) => { const r = await call({ type: 'encode', text }); return { ids: r.ids, attention_mask: r.attention_mask }; },
    dispose: () => w.terminate(),
  };
}

async function load(progress: (loaded: number, total: number) => void = () => {}): Promise<Engine | null> {
  const [ortMod, wasm] = await Promise.all([
    import('onnxruntime-web/wasm'),
    import('onnxruntime-web/ort-wasm-simd-threaded.wasm?url'),
  ]);
  const ort = ortMod;
  ort.env.wasm.wasmPaths = { wasm: wasm.default };
  ort.env.wasm.numThreads = 1; // no cross-origin isolation: threads are not available anyway
  ort.env.wasm.proxy = PROXY;
  const m = await getJson<Manifest>(`${MODEL_DIR}manifest.json`);
  // The joined model (118 MB). Not kept after the session is created: with the proxy worker onnxruntime-web
  // TRANSFERS this buffer to the worker (it is detached here, 0 bytes), and the reference is dropped below anyway.
  let bytes: Uint8Array | null = new Uint8Array(m.model.size);
  let at = 0;
  progress(0, m.model.size);
  for (const p of m.model.parts) {
    const r = await fetch(`${MODEL_DIR}${p}`, { credentials: 'same-origin' });
    if (!r.ok) throw new Error(`${p}: ${r.status}`);
    const b = new Uint8Array(await r.arrayBuffer());
    if (at + b.length > bytes.length) throw new Error('model larger than its manifest');
    bytes.set(b, at);
    at += b.length;
    progress(at, m.model.size);
  }
  if (at !== m.model.size) throw new Error('model size does not match its manifest');
  const h = await sha256Hex(bytes);
  if (h && h !== m.model.sha256) throw new Error('model checksum does not match its manifest');
  const file = (role: string) => m.files.find((f) => f.role === role)?.name ?? '';
  const abs = (f: string) => new URL(`${MODEL_DIR}${f}`, globalThis.location?.href).href;
  // The tokenizer (its own worker) and the model session (onnxruntime's proxy worker) are built at the same time.
  const tokP = workerTokenizer(abs(file('tokenizer')), abs(file('tokenizerConfig')));
  const sessP = ort.InferenceSession.create(bytes, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' }) as unknown as Promise<SessionLike & { release?: () => Promise<void> }>;
  const [tokR, sessR, pvR] = await Promise.allSettled([tokP, sessP, getJson<PassageVectors>(VECTORS_URL)]);
  if (tokR.status !== 'fulfilled' || sessR.status !== 'fulfilled' || pvR.status !== 'fulfilled') {
    // Do not leave a worker or a session behind.
    if (tokR.status === 'fulfilled') tokR.value.dispose?.();
    if (sessR.status === 'fulfilled') await sessR.value.release?.().catch(() => undefined);
    throw new Error('semantic model setup failed');
  }
  const tok = tokR.value, session = sessR.value, pv = pvR.value;
  bytes = null; // free the model bytes on this thread (16/12/2026)
  const vecs = readVectors(pv, new Map(passages().map((p) => [p.id, fingerprint(passageInput(p))])));
  if (!vecs.size) {
    tok.dispose?.();
    await session.release?.().catch(() => undefined);
    throw new Error('no passage vectors match this build');
  }
  // One run at a time (the WebAssembly session is single-threaded).
  let chain: Promise<unknown> = Promise.resolve();
  const engine: Engine = {
    sims(q) {
      const run = chain.then(async () => {
        const v = await embedQuery(q, tok, session, ort as unknown as OrtLike);
        const out = new Map<string, number>();
        for (const [id, pv2] of vecs) out.set(id, dot(v, pv2));
        return out;
      });
      chain = run.catch(() => undefined);
      return run;
    },
  };
  await engine.sims('warm up'); // the first run compiles the graph
  // Slow-device probe (16/12/2026): one timed question after the warm-up. If even that is slower than a question
  // may take, every later question would fall back to keyword search anyway: release the model and stay keyword.
  const t0 = performance.now();
  await engine.sims('ما وظيفة منظم الشحن؟');
  if (!fastEnough(performance.now() - t0)) {
    await session.release?.().catch(() => undefined);
    tok.dispose?.();
    return null;
  }
  return engine;
}

/**
 * Starts loading the model now if that is allowed without asking: files already cached (silently), or the
 * trainer link `?ai=1` (preload, with progress in the chat). Otherwise does nothing. Safe to call many times;
 * the lab calls it once at start.
 */
export async function warmSemantic(): Promise<void> {
  if (injected !== undefined || loading || !env.supported()) return;
  if (env.link) { startModel(!(await isCached())); return; }
  if (await isCached()) startModel(false);
}

/** The learner pressed «Download now»: remember it in memory and start the download. */
export function chooseSmart(): void {
  if (injected !== undefined || loading || !env.supported()) return;
  chosen = true;
  startModel(true);
}

/** The slow-device probe passes when one question (after warm-up) takes at most QUESTION_TIMEOUT_MS. */
export const fastEnough = (probeMs: number): boolean => probeMs <= QUESTION_TIMEOUT_MS;

const within = <T>(p: Promise<T>, ms: number): Promise<T | undefined> =>
  Promise.race([p, new Promise<undefined>((res) => setTimeout(() => res(undefined), ms))]);

/** The question's similarity to every passage, or null (keyword search only). Never throws. */
export async function semanticSims(q: string): Promise<Map<string, number> | null> {
  try {
    if (injected !== undefined) return injected ? await injected.sims(q) : null;
    if (!env.supported()) return null;
    if (!loading) {
      const cached = await isCached();
      const plan = modelPlan({ supported: true, cached, link: env.link, chosen });
      if (plan === 'offer') { if (smart.state === 'hidden') setSmart({ state: 'offer' }); return null; }
      if (plan === 'off') return null;
      startModel(!cached);
    }
    const first = !asked;
    asked = true;
    const engine = status === 'ready' ? await loading : await within(loading!, first ? FIRST_WAIT_MS : 0);
    if (!engine) return null;
    return (await within(engine.sims(q), QUESTION_TIMEOUT_MS)) ?? null;
  } catch {
    return null;
  }
}
