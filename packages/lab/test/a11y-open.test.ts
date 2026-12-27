/**
 * Accessibility fixes, second round (14/12/2026, docs/ACCESSIBILITY.md A-09, A-15..A-17, A-19..A-25).
 * Node only: CSS and source checks plus the pure helpers in src/ui/a11y.ts.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CONTENT } from '../src/content';
import { COMFORT_FOV, SNAP_TURN, bindFrameEsc, viewFov, watchReducedMotion } from '../src/ui/a11y';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const CSS = readFileSync(join(SRC, 'styles.css'), 'utf8');
const APP = readFileSync(join(SRC, 'App.tsx'), 'utf8');
const PLAYER = readFileSync(join(SRC, 'scene', 'Player.tsx'), 'utf8');
const EXPLAIN = readFileSync(join(SRC, 'ui', 'Explain.tsx'), 'utf8');
const rule = (sel: string) => { const i = CSS.indexOf(sel); expect(i, sel).toBeGreaterThan(-1); return CSS.slice(i, CSS.indexOf('}', i)); };

/** WCAG relative luminance of an sRGB colour given as 0..255 channels. */
const lum = (rgb: number[]) => {
  const [r, g, b] = rgb.map((v) => v / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const ratio = (a: number[], b: number[]) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
const cssVar = (name: string) => CSS.match(new RegExp(`--${name}:(#[0-9a-f]{6})`, 'i'))![1]!;

describe('A-09 glass text contrast, worst case (black scene behind the glass)', () => {
  const desktop = CSS.slice(CSS.indexOf('@media (hover:hover) and (pointer:fine)'));
  const alphas = [...desktop.slice(0, desktop.indexOf('\n}')).matchAll(/rgba\(255,255,255,([.\d]+)\)/g)].map((m) => Number(m[1]));
  const badge = Number(rule('.rec-badge{').match(/background:rgba\(255,255,255,([.\d]+)\)/)![1]);
  it('every glass layer is at least 90 % white', () => {
    expect(alphas.length).toBeGreaterThanOrEqual(3);
    for (const a of [...alphas, badge]) expect(a).toBeGreaterThanOrEqual(0.9);
  });
  it.each(['mut', 'acc-text', 'ink'])('--%s on the most see-through glass over black ≥ 4.5:1', (v) => {
    const a = Math.min(...alphas, badge);
    const bg = [255 * a, 255 * a, 255 * a];
    expect(ratio(hex(cssVar(v)), bg)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('A-15 progress chips and recording badge have real text', () => {
  it('no aria-label on the chip spans; the full sentence is visually hidden text', () => {
    expect(APP).not.toMatch(/aria-label=\{itemsTip\}/);
    expect(APP).not.toMatch(/aria-label=\{fill\(T\.bar\.quizTip/);
    expect(APP).toContain('<span className="sr-only">{itemsTip}</span>');
  });
  it('the short badge text (shown on phones) is not hidden from screen readers; desktop hides it with display:none', () => {
    expect(APP).not.toMatch(/className="sm" aria-hidden/);
    expect(CSS).toContain('.rec-badge .sm{display:none}');
  });
});

describe('A-16 chat dot and mute button', () => {
  it.each(['ar', 'en'] as const)('%s: the "new message" name starts with the chat button name', (l) => {
    const S = CONTENT[l].ui.soly;
    expect(S.openChatNew.startsWith(S.openChat)).toBe(true);
    expect(S.openChatNew.length).toBeGreaterThan(S.openChat.length);
  });
  it('the chat button name changes with the dot; mute has a fixed name and aria-pressed', () => {
    expect(APP).toContain('aria-label={count > seenCount ? S.openChatNew : S.openChat}');
    expect(APP).toContain('aria-label={S.mute} aria-pressed={muted}');
  });
});

describe('A-17 slider values carry their unit', () => {
  it('aria-valuetext = value + unit', () => expect(APP).toContain('aria-valuetext={`${values?.[c.id] ?? c.def} ${c.unit}`}'));
});

describe('A-19 / A-22 first screen-reader text, landmark and heading', () => {
  it.each(['ar', 'en'] as const)('%s: the hint names the mute button by its label', (l) => {
    const S = CONTENT[l].ui.soly;
    expect(S.srMute).toContain(S.mute);
  });
  it('main landmark, a visually hidden h1 and the hint before the top bar', () => {
    expect(APP).toMatch(/<main className=\{`app/);
    expect(APP).toMatch(/<\/main>\s*\);\s*\}\s*$/);
    const h1 = APP.indexOf('<h1 className="sr-only">{T.appTitle}</h1>');
    const hint = APP.indexOf('<p className="sr-only">{S.srMute}</p>');
    expect(h1).toBeGreaterThan(-1);
    expect(hint).toBeGreaterThan(h1);
    expect(APP.indexOf('<header className="bar">')).toBeGreaterThan(hint);
  });
});

describe('A-20 "Test me" pulse stops', () => {
  it('pulses 3 times, not forever', () => {
    expect(rule('.btn.testme{')).toMatch(/animation:pulse [^;]* 3$/);
    expect(rule('.btn.testme{')).not.toContain('infinite');
  });
});

describe('A-21 motion comfort', () => {
  it('field of view: 70–95° normally, capped at 75° with reduced motion', () => {
    expect(viewFov(16 / 9)).toBe(70);
    expect(viewFov(9 / 19.5)).toBeGreaterThan(90);
    expect(viewFov(9 / 19.5, true)).toBe(COMFORT_FOV);
    expect(viewFov(16 / 9, true)).toBe(70);
    for (let a = 0.3; a < 3; a += 0.1) {
      expect(viewFov(a, true)).toBeLessThanOrEqual(75);
      expect(viewFov(a)).toBeLessThanOrEqual(95);
    }
  });
  it('snap turn is 30°', () => expect(SNAP_TURN).toBeCloseTo(Math.PI / 6));
  it('no matchMedia (Node): reduced motion is off and nothing throws', () => {
    let got: boolean | null = null;
    const off = watchReducedMotion((r) => { got = r; });
    expect(got).toBe(false);
    off();
  });
  it('the player follows the setting: FOV, snap turn and jump instead of glide', () => {
    expect(PLAYER).toContain('viewFov(aspect, reducedOn)');
    expect(PLAYER).toMatch(/reduced\.current && \(code\(e\) === 'KeyQ'/);
    expect(PLAYER).toMatch(/walk\.target && reduced\.current\) \{\s*\/\/[^\n]*\n\s*p\.set\(walk\.target\.x, 0, walk\.target\.z\)/);
  });
});

describe('A-23 Esc inside the explainer page', () => {
  it('closes from inside a same-origin frame, and the cleanup removes the listener', () => {
    const ls = new Set<(e: KeyboardEvent) => void>();
    const w = { addEventListener: (_: string, f: (e: KeyboardEvent) => void) => ls.add(f), removeEventListener: (_: string, f: (e: KeyboardEvent) => void) => ls.delete(f) };
    let closed = 0;
    const off = bindFrameEsc({ contentWindow: w as unknown as Window }, () => { closed++; });
    ls.forEach((f) => f({ key: 'a' } as KeyboardEvent));
    expect(closed).toBe(0);
    ls.forEach((f) => f({ key: 'Escape' } as KeyboardEvent));
    expect(closed).toBe(1);
    off();
    expect(ls.size).toBe(0);
  });
  it('cross-origin or missing frame: no throw, no-op cleanup', () => {
    const hostile = { get contentWindow(): Window { throw new Error('cross-origin'); } };
    expect(() => bindFrameEsc(hostile, () => {})()).not.toThrow();
    expect(() => bindFrameEsc(null, () => {})()).not.toThrow();
    expect(() => bindFrameEsc({ contentWindow: null }, () => {})()).not.toThrow();
  });
  it('the explainer viewer binds it on every page load', () => {
    expect(EXPLAIN).toContain('onLoad={onFrameLoad}');
    expect(EXPLAIN).toContain('bindFrameEsc(frame.current, onClose)');
  });
});

describe('A-24 / A-25 text is not cut, small link is a bigger target', () => {
  it.each(['.chat-head small{', '.explain-bar b{', '.chat-head .who{'])('%s no ellipsis or hidden overflow', (sel) => {
    const r = rule(sel);
    expect(r).not.toContain('text-overflow:ellipsis');
    expect(r).not.toContain('overflow:hidden');
    expect(r).not.toContain('white-space:nowrap');
  });
  it('photo register link: 14 px text with padding (≥ 24 px high)', () => {
    const r = rule('.pv-meta a.pv-reg{');
    expect(r).toContain('font-size:14px');
    expect(r).toMatch(/display:inline-block;padding:6px/);
  });
});
