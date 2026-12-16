/**
 * 15/12/2026 (panel finding): the on-device model (~150 MB) never downloads without asking.
 * src/tutor/semantic.ts: not cached → keyword answer + one offer; cached → used silently; «Download now» or the
 * trainer link `?ai=1` → download; the skip rules (no WebAssembly, < 4 GB since 16/12/2026, Save-Data) → nothing at all.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { aiLinkFlag, chooseSmart, envSupported, fastEnough, getSmart, modelPlan, semanticSims, setSemanticEngine, setSemanticEnv, smartPercent, warmSemantic, type Engine } from '../src/tutor/index';
import { announcement } from '../src/ui/a11y';

const engine: Engine = { sims: async () => new Map([['item:lfp:0', 0.9]]) };
/** A fake loader that counts calls and reports progress like the real one (parts of the model). */
function fakeLoad() {
  const calls = { n: 0 };
  const load = vi.fn(async (progress: (l: number, t: number) => void) => { calls.n++; progress(0, 100); progress(40, 100); progress(100, 100); return engine; });
  return { load, calls };
}
const tick = () => new Promise((r) => setTimeout(r, 0));

afterEach(() => { setSemanticEnv(undefined); setSemanticEngine(undefined); });

describe('opt-in model download', () => {
  it('not cached: no download, keyword answer (null), and the chat shows the offer', async () => {
    const { load } = fakeLoad();
    setSemanticEnv({ supported: () => true, cached: async () => false, link: false, load });
    expect(getSmart().state).toBe('hidden');
    expect(await semanticSims('ما وظيفة البطارية؟')).toBeNull();
    expect(await semanticSims('سؤال ثانٍ')).toBeNull();
    expect(load).not.toHaveBeenCalled();
    expect(getSmart().state).toBe('offer');
    await warmSemantic(); // the start-up call does nothing without ?ai=1
    expect(load).not.toHaveBeenCalled();
  });

  it('«Download now»: downloads with progress, then the model answers', async () => {
    const { load } = fakeLoad();
    setSemanticEnv({ supported: () => true, cached: async () => false, link: false, load });
    await semanticSims('x');
    chooseSmart();
    expect(load).toHaveBeenCalledTimes(1);
    await tick();
    expect(getSmart().state).toBe('ready');
    expect(smartPercent()).toBe(100);
    expect(smartPercent({ state: 'loading', loaded: 40, total: 100 })).toBe(40);
    expect((await semanticSims('y'))?.get('item:lfp:0')).toBe(0.9);
    chooseSmart(); // pressing again never starts a second download
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('a failed download says so and the tutor stays on keyword search', async () => {
    setSemanticEnv({ supported: () => true, cached: async () => false, link: false, load: async () => { throw new Error('offline'); } });
    chooseSmart();
    await tick();
    expect(getSmart().state).toBe('failed');
    expect(await semanticSims('x')).toBeNull();
  });

  it('already cached: used silently (no offer, no progress)', async () => {
    const { load } = fakeLoad();
    setSemanticEnv({ supported: () => true, cached: async () => true, link: false, load });
    expect((await semanticSims('x'))?.size).toBe(1);
    expect(load).toHaveBeenCalledTimes(1);
    expect(getSmart().state).toBe('hidden');
  });

  it('trainer link ?ai=1: preloads at start without the button, with progress', async () => {
    const { load } = fakeLoad();
    setSemanticEnv({ supported: () => true, cached: async () => false, link: true, load });
    await warmSemantic();
    expect(load).toHaveBeenCalledTimes(1);
    await tick();
    expect(getSmart().state).toBe('ready');
    expect(aiLinkFlag('?ai=1')).toBe(true);
    expect(aiLinkFlag('?lang=en&ai=on')).toBe(true);
    for (const q of ['', '?ai=0', '?ai', '?mute=1', undefined]) expect(aiLinkFlag(q)).toBe(false);
  });

  it('Save-Data, under 4 GB, a small JS heap or no WebAssembly: no offer and no download, even with ?ai=1', async () => {
    const win = {};
    const base = { window: win, WebAssembly: {}, fetch: () => undefined };
    expect(envSupported({ ...base, navigator: { connection: { saveData: true } } })).toBe(false);
    expect(envSupported({ ...base, navigator: { deviceMemory: 1 } })).toBe(false);
    expect(envSupported({ ...base, WebAssembly: undefined })).toBe(false);
    // Safari / Firefox do not report memory: allowed, but only through the button (never automatic).
    expect(envSupported({ ...base, navigator: {} })).toBe(true);
    expect(envSupported({ ...base, navigator: { deviceMemory: 4 } })).toBe(true);
    // 16/12/2026: the floor is 4 GB (a 2–3 GB phone reports 2), and Chrome's JS heap limit must be at least 512 MiB.
    expect(envSupported({ ...base, navigator: { deviceMemory: 2 } })).toBe(false);
    expect(envSupported({ ...base, navigator: { deviceMemory: 8 } })).toBe(true);
    expect(envSupported({ ...base, navigator: { deviceMemory: 4 }, performance: { memory: { jsHeapSizeLimit: 256 * 1024 * 1024 } } })).toBe(false);
    expect(envSupported({ ...base, navigator: { deviceMemory: 4 }, performance: { memory: { jsHeapSizeLimit: 4096 * 1024 * 1024 } } })).toBe(true);
    expect(envSupported({ ...base, navigator: {}, performance: {} })).toBe(true);
    // Slow-device probe after loading: one question must take at most the per-question timeout (2.5 s).
    expect(fastEnough(40)).toBe(true);
    expect(fastEnough(2500)).toBe(true);
    expect(fastEnough(2600)).toBe(false);
    expect(modelPlan({ supported: true, cached: false, link: false, chosen: false })).toBe('offer');
    expect(modelPlan({ supported: false, cached: true, link: true, chosen: true })).toBe('off');

    const { load } = fakeLoad();
    const saveData = () => envSupported({ ...base, navigator: { connection: { saveData: true } } });
    setSemanticEnv({ supported: saveData, cached: async () => false, link: true, load });
    await warmSemantic();
    expect(await semanticSims('x')).toBeNull();
    chooseSmart();
    expect(load).not.toHaveBeenCalled();
    expect(getSmart().state).toBe('hidden');
  });

  it('the download notices use the single live region and give way to the next chat line', () => {
    const msgs = [{ id: 1, from: 'tutor' as const, text: 'مرحباً' }];
    expect(announcement(msgs, null, { text: 'بدأ التحميل', at: 1 })).toBe('بدأ التحميل');
    expect(announcement(msgs, 'يبحث المرشد…', { text: 'بدأ التحميل', at: 1 })).toBe('يبحث المرشد…');
    expect(announcement([...msgs, { id: 2, from: 'tutor', text: 'جواب' }], null, { text: 'بدأ التحميل', at: 1 })).toBe('جواب​');
  });
});
