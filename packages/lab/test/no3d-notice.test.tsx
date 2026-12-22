/**
 * "No 3D on this device" line (22/12/2026): a device with no WebGL 2, or a 3D scene that crashes while starting,
 * keeps the HTML parts of the lab and gets one calm status line saying the lessons, cards and tutor still work.
 * Never shown on a device with WebGL. Node only (static rendering, a stubbed document for the WebGL check).
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/voice', () => ({ speak: () => Promise.resolve(), hush: () => {}, onVoice: () => () => {}, setMuted: () => {}, isMuted: () => false }));

import { C, CONTENT } from '../src/content';
import { No3dNotice, hasWebGL } from '../src/ui/No3dNotice';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const APP = readFileSync(join(ROOT, 'App.tsx'), 'utf8');
const CSS = readFileSync(join(ROOT, 'styles.css'), 'utf8');

/** A canvas stub: `ctx` is what getContext('webgl2') gives (null = no WebGL 2). */
const canvas = (ctx: unknown) => {
  const asked: string[] = [];
  return { asked, make: () => ({ getContext: (id: string) => { asked.push(id); return ctx; } }) };
};

describe('WebGL check (before the 3D chunk loads)', () => {
  it('no WebGL 2 context → false', () => {
    const c = canvas(null);
    expect(hasWebGL(c.make)).toBe(false);
    expect(c.asked).toEqual(['webgl2']); // three.js needs WebGL 2; WebGL 1 alone cannot run the scene
  });

  it('creating the context throws → false', () => {
    expect(hasWebGL(() => ({ getContext: () => { throw new Error('blocked'); } }))).toBe(false);
    expect(hasWebGL(() => { throw new Error('no canvas'); })).toBe(false);
  });

  it('a WebGL 2 context → true, and the test context is released at once', () => {
    const lose = vi.fn();
    const c = canvas({ getExtension: (n: string) => (n === 'WEBGL_lose_context' ? { loseContext: lose } : null) });
    expect(hasWebGL(c.make)).toBe(true);
    expect(lose).toHaveBeenCalledOnce();
    expect(hasWebGL(canvas({}).make)).toBe(true); // no extension: still true
  });

  it('no DOM at all (server rendering, Node) → true, so nothing is shown', () => {
    expect(hasWebGL(() => null)).toBe(true);
    expect(hasWebGL()).toBe(true);
  });
});

describe('the notice', () => {
  it('both languages carry the agreed text', () => {
    expect(CONTENT.ar.ui.no3d).toBe('هذا الجهاز لا يدعم العرض ثلاثي الأبعاد، فيمكنك متابعة الدروس والبطاقات والمرشد كالمعتاد.');
    expect(CONTENT.en.ui.no3d).toBe('This device does not support the 3D view. You can still use the lessons, cards and tutor as usual.');
  });

  it('is a status message (not an alert, not a dialog), in the page language and direction', () => {
    const h = renderToStaticMarkup(<No3dNotice />);
    expect(h).toBe(`<p class="no3d" role="status" lang="${C.lang}" dir="${C.dir}">${C.ui.no3d}</p>`);
    expect(C.dir).toBe(C.lang === 'ar' ? 'rtl' : 'ltr');
  });

  it('never blocks the lab: takes no clicks, sits under every panel, and starts on the reading side', () => {
    const rule = CSS.match(/\.no3d\{[^}]*\}/)![0];
    expect(rule).toContain('pointer-events:none');
    expect(rule).toContain('text-align:start');
    expect(rule).toContain('border-inline-start');
    expect(Number(rule.match(/z-index:(\d+)/)![1])).toBeLessThan(10); // under the bar, menu, chat, cards, dialogs
    expect(CSS).toContain(".app:has(.no3d) .gate{padding-top:"); // the start card moves down, never under the line
    expect(CSS).toContain(".app:has(.no3d) .gate-card{max-height:100%}");
  });
});

describe('App wiring', () => {
  it('no WebGL → the notice instead of the 3D chunk; a scene crash → the same notice', () => {
    expect(APP).toContain('const [no3d, setNo3d] = useState(() => !hasWebGL());');
    expect(APP).toMatch(/\{no3d \? <No3dNotice \/> : <SceneBoundary onFail=\{\(\) => setNo3d\(true\)\}>/);
    expect(APP.match(/<No3dNotice \/>/g)).toHaveLength(1);
  });
});

describe('App rendering (start screen)', () => {
  const g = globalThis as { document?: unknown };
  afterEach(() => { delete g.document; vi.resetModules(); });

  const renderApp = async (ctx: unknown) => {
    vi.resetModules();
    g.document = { createElement: () => ({ getContext: () => ctx }) };
    const { default: App } = await import('../src/App');
    return renderToStaticMarkup(<App />);
  };

  it('device without WebGL: the start screen AND the notice', async () => {
    const h = await renderApp(null);
    expect(h).toContain('role="status"');
    expect(h).toContain(C.ui.no3d);
    expect(h).toContain(C.ui.gate.title); // the HTML parts stay
  });

  it('device with WebGL: the start screen, no notice', async () => {
    const h = await renderApp({});
    expect(h).not.toContain(C.ui.no3d);
    expect(h).not.toContain('class="no3d"');
    expect(h).toContain(C.ui.gate.title);
  });
});
