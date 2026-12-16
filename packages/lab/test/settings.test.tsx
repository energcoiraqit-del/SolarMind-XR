/**
 * Learner settings (14/12/2026, docs/ACCESSIBILITY.md decisions D-1, D-2, D-3): caption size, «keep the caption until
 * the next line», voice speed and Comfort, for this tab only (nothing stored), reset at «End session»; trainer links
 * `?mute=1` and `?comfort=1`. Node only.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/voice', () => ({ speak: () => Promise.resolve(), hush: () => {}, onVoice: () => () => {}, setMuted: () => {}, isMuted: () => false }));
vi.mock('../src/telemetry', async (orig) => {
  const real = await orig<typeof import('../src/telemetry')>();
  return {
    ...real,
    TELEMETRY_MODE: 'mock',
    startSession: vi.fn(), recordItemUnderstood: vi.fn(), recordItemCheck: vi.fn(), recordQuiz: vi.fn(), recordScenario: vi.fn(),
    onSessionRefused: vi.fn(() => () => {}), endSession: vi.fn(async () => ({ sent: 0, remaining: 0 })), forgetErasable: vi.fn(),
  };
});
const ls = { getItem: vi.fn(() => null), setItem: vi.fn(), removeItem: vi.fn() };
vi.stubGlobal('localStorage', ls);

import { CONTENT } from '../src/content';
import * as st from '../src/store';
import { tabStops, watchReducedMotion } from '../src/ui/a11y';
import { SettingsButton, SettingsPop } from '../src/ui/SettingsPanel';
import { CAPTION_SIZES, VOICE_RATES, defaults, getSettings, holdCaption, linkFlags, paced, resetSettings, setSetting } from '../src/ui/settings';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const read = (f: string) => readFileSync(join(SRC, f), 'utf8');
const CSS = read('styles.css');

beforeEach(async () => {
  await st.endLearnerSession();
  ls.setItem.mockClear();
});

describe('D-2 / D-3 trainer links', () => {
  it('?mute=1 and ?comfort=1 turn the switches on', () => {
    expect(linkFlags('?mute=1')).toEqual({ mute: true, comfort: false });
    expect(linkFlags('?comfort=1&lang=en')).toEqual({ mute: false, comfort: true });
    expect(linkFlags('?mute=true&comfort=on')).toEqual({ mute: true, comfort: true });
  });
  it('anything else leaves them off', () => {
    for (const q of ['', '?mute=0', '?comfort=no', '?mute', '?lang=ar', undefined]) expect(linkFlags(q)).toEqual({ mute: false, comfort: false });
  });
  it('the voice and the store start muted from the link (no stored value)', () => {
    expect(read('voice.ts')).toMatch(/let muted = START\.mute;/);
    expect(read('store.ts')).toMatch(/muted: LINK\.mute/);
  });
});

describe('D-1 settings values', () => {
  it('defaults: normal size, normal speed, caption hold follows Mute, Comfort off (no link)', () => {
    expect(defaults()).toEqual({ size: 'normal', rate: 1, hold: null, comfort: false });
    expect(VOICE_RATES).toEqual([0.8, 1, 1.2]);
    expect(CAPTION_SIZES).toEqual(['normal', 'large', 'larger']);
  });
  it('«keep the caption» is on by itself while muted, until the learner chooses', () => {
    expect(holdCaption({ hold: null }, true)).toBe(true);
    expect(holdCaption({ hold: null }, false)).toBe(false);
    expect(holdCaption({ hold: false }, true)).toBe(false);
    expect(holdCaption({ hold: true }, false)).toBe(true);
  });
  it('a slower voice gives the caption more reading time', () => {
    expect(paced(2000, 0.8)).toBe(2500);
    expect(paced(2000, 1)).toBe(2000);
    expect(paced(2400, 1.2)).toBe(2000);
    expect(paced(2000, 0)).toBe(2000);
  });
  it('nothing is written to the device', () => {
    setSetting('size', 'larger');
    setSetting('rate', 0.8);
    setSetting('hold', true);
    setSetting('comfort', true);
    expect(ls.setItem).not.toHaveBeenCalled();
    resetSettings();
  });
  it('«End session» puts every setting back to the defaults; Mute stays as before', async () => {
    st.enterLab(19);
    setSetting('size', 'large');
    setSetting('rate', 1.2);
    setSetting('hold', false);
    setSetting('comfort', true);
    if (!st.getState().muted) st.toggleMute();
    await st.endLearnerSession();
    expect(getSettings()).toEqual(defaults());
    expect(st.getState().muted).toBe(true);
    st.toggleMute();
  });
});

describe('D-3 Comfort = the system "reduce motion" behaviour', () => {
  it('turning Comfort on and off reaches the 3D camera watcher', () => {
    const seen: boolean[] = [];
    const off = watchReducedMotion((r) => seen.push(r));
    setSetting('comfort', true);
    setSetting('comfort', false);
    off();
    setSetting('comfort', true); // after cleanup: not heard
    resetSettings();
    expect(seen).toEqual([false, true, false]);
  });
});

describe('pop-over markup (keyboard and screen readers)', () => {
  for (const lang of ['ar', 'en'] as const) {
    const T = CONTENT[lang].ui.settings;
    it(`${lang}: labelled sizes and speeds match the values; every control has a name`, () => {
      expect(T.sizes).toHaveLength(CAPTION_SIZES.length);
      expect(T.rates).toHaveLength(VOICE_RATES.length);
      for (const v of Object.values(T)) expect(Array.isArray(v) ? v.every(Boolean) : !!v).toBe(true);
    });
  }
  it('gear: a named button that opens a dialog', () => {
    const html = renderToStaticMarkup(<SettingsButton />);
    expect(html).toMatch(/<button[^>]*aria-label="[^"]+"[^>]*aria-haspopup="dialog"[^>]*aria-expanded="false"/);
    expect(html).toContain('aria-hidden="true">⚙');
  });
  it('dialog: modal, named, radio groups with legends, labelled check boxes, a close button; no extra live region', () => {
    const html = renderToStaticMarkup(<SettingsPop onClose={() => {}} />);
    expect(html).toMatch(/role="dialog" aria-modal="true" aria-labelledby="set-title"/);
    expect((html.match(/<fieldset>/g) ?? []).length).toBe(2);
    expect((html.match(/<legend>/g) ?? []).length).toBe(2);
    expect((html.match(/type="radio" name="set-size"/g) ?? []).length).toBe(3);
    expect((html.match(/type="radio" name="set-rate"/g) ?? []).length).toBe(3);
    // Every input sits inside its <label>, so it has a name.
    expect((html.match(/<label[^>]*><input/g) ?? []).length).toBe(8);
    expect(html).toContain('aria-describedby="set-hold-hint"');
    expect(html).toContain('aria-describedby="set-comfort-hint"');
    expect(html).not.toMatch(/aria-live|role="status"|role="alert"/);
    expect(html).toMatch(/<button type="button" class="btn ghost">/);
  });
  it('the defaults are the checked ones', () => {
    const html = renderToStaticMarkup(<SettingsPop onClose={() => {}} />);
    expect(html).toMatch(/checked="" value="normal"/);
    expect(html).toMatch(/checked="" value="1"/);
  });
});

describe('Tab in the pop-over: one stop per radio group, as browsers do', () => {
  const el = (tagName: string, type = '', name = '', checked = false) => ({ tagName, type, name, checked, id: `${name}:${type}:${checked}` });
  const root = (list: object[]) => ({ querySelectorAll: () => list }) as unknown as ParentNode;
  it('keeps the checked radio of each group, the first one when none is checked, and every other control', () => {
    const list = [
      el('INPUT', 'radio', 'a'), el('INPUT', 'radio', 'a', true), el('INPUT', 'radio', 'a'),
      el('INPUT', 'checkbox'),
      el('INPUT', 'radio', 'b'), el('INPUT', 'radio', 'b'),
      el('BUTTON'),
    ];
    expect(tabStops(root(list))).toEqual([list[1], list[3], list[4], list[6]]);
  });
});

describe('caption and CSS', () => {
  it('the caption uses the size class and keeps the line while «keep» is on', () => {
    const app = read('App.tsx');
    expect(app).toContain('<SettingsButton />');
    expect(app).toMatch(/\(!speaking && !view\.keep\)/);
    expect(app).toContain('className={`caption${view.cls}`}');
  });
  it('larger caption sizes are in rem (follow the browser font size) and grow', () => {
    const sizes = [...CSS.matchAll(/\.caption\.cap-(large|larger)\{font-size:([\d.]+)rem/g)].map((m) => Number(m[2]));
    expect(sizes.length).toBe(4); // desktop and phone, large and larger
    for (const s of sizes) expect(s).toBeGreaterThan(0.875);
  });
  it('the open pop-over sits above the question card', () => {
    const q = Number(CSS.match(/\n\.qcard\{[^}]*z-index:(\d+)/)![1]);
    expect(Number(CSS.match(/\.fabs:has\(\.set-pop\)\{z-index:(\d+)\}/)![1])).toBeGreaterThan(q);
  });
});
