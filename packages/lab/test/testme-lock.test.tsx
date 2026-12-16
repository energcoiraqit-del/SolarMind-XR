/**
 * «اختبرني» / "Test me" (project lead, 14/12/2026): in a supervised class session the counted post-test is locked
 * until the trainer unlocks it (press and hold 2 s, or click then confirm, like "End session"). Explore mode,
 * under-15s and adult self-study keep the old behaviour. The locked state is told to screen readers and explained in
 * one short line in both languages.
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
const ls = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => ls.get(k) ?? null, setItem: (k: string, v: string) => void ls.set(k, v), removeItem: (k: string) => void ls.delete(k) });

import { C, CONTENT } from '../src/content';
import { ITEMS } from '../src/data/items';
import * as st from '../src/store';
import { TestMe } from '../src/ui/TestMe';

const L = C.ui.testLock;
const APP = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'App.tsx'), 'utf8');
const three = ITEMS.slice(0, 3).map((i) => i.id);
const flush = () => new Promise((r) => setTimeout(r, 0));

beforeEach(async () => {
  ls.clear();
  await st.endLearnerSession();
});

describe('store: who is locked', () => {
  it('class session (valid class code, recorded): locked until the trainer unlocks it', () => {
    st.enterLab(16, { record: true, cohort: 'BGD-24A7', learnerNo: 4 });
    st.setState({ understood: three });
    const s = st.getState();
    expect(st.isClass(s)).toBe(true);
    expect(st.quizReady(s)).toBe(true); // the button is shown...
    expect(st.testMeLocked(s)).toBe(true); // ...but locked
    st.startQuiz();
    expect(st.getState().quizOpen).toBe(false);
    st.unlockTestMe();
    expect(st.testMeLocked(st.getState())).toBe(false);
    st.startQuiz();
    expect(st.getState().quizOpen).toBe(true);
  });

  it('adult self-study (no class code) and explore mode: unchanged, never locked', () => {
    st.enterLab(30, { record: true });
    st.setState({ understood: three });
    expect(st.testMeLocked(st.getState())).toBe(false);
    st.startQuiz();
    expect(st.getState().quizOpen).toBe(true);
  });

  it('under 15 (explore mode): never locked', () => {
    st.enterLab(13);
    st.setState({ understood: three });
    expect(st.testMeLocked(st.getState())).toBe(false);
  });

  it('a class code without recording (declined) is self-study: not locked', () => {
    st.enterLab(20, { record: false, cohort: 'BGD-24A7' });
    expect(st.testMeLocked(st.getState())).toBe(false);
    st.unlockTestMe(); // nothing to unlock outside a class session
    expect(st.getState().testUnlocked).toBe(false);
  });

  it('the unlock is per learner: End session and a new class learner lock it again', async () => {
    st.enterLab(17, { record: true, cohort: 'BGD-24A7', learnerNo: 5 });
    st.unlockTestMe();
    expect(st.testMeLocked(st.getState())).toBe(false);
    await st.endLearnerSession();
    st.enterLab(17, { record: true, cohort: 'BGD-24A7', learnerNo: 6 });
    expect(st.testMeLocked(st.getState())).toBe(true);
  });

  it('while locked Soly never says "press Test me"; she says the trainer unlocks it', async () => {
    st.enterLab(20, { record: true, cohort: 'BGD-24A7', learnerNo: 7 });
    await flush();
    const open = () => st.getState().msgs.filter((m) => m.from === 'tutor' && m.choices && m.picked === undefined).at(-1);
    st.choose(open()!.id, 1); // skip the pre-test
    await flush();
    st.choose(open()!.id, 1); // free mode
    await flush();
    for (const id of three) {
      st.selectItem(id);
      st.closeItem();
      await flush();
      const q = open();
      if (q) { st.choose(q.id, 0); await flush(); } // "فهمت"
      const c = open();
      if (c) { st.choose(c.id, 0); await flush(); } // the check question
    }
    const said = st.getState().msgs.map((m) => m.text);
    expect(said).not.toContain(C.ui.soly.quizReady);
    expect(said).toContain(L.soly);
  });
});

describe('UI: the locked button', () => {
  it('locked: name says "locked", one short line linked for screen readers, opens the trainer pop-over', () => {
    st.enterLab(16, { record: true, cohort: 'BGD-24A7', learnerNo: 4 });
    st.setState({ understood: three });
    const h = renderToStaticMarkup(<TestMe />);
    expect(h).toContain(`aria-label="${L.button}"`);
    expect(h).toContain('aria-describedby="testme-lock-note"');
    expect(h).toContain(`id="testme-lock-note"`);
    expect(h).toContain(L.locked);
    expect(h).toContain('aria-haspopup="dialog"');
    expect(h).not.toContain('class="btn testme"');
  });

  it('trainer pop-over: "Keep locked" first (focus), then the press-and-hold button with its hint', () => {
    st.enterLab(16, { record: true, cohort: 'BGD-24A7', learnerNo: 4 });
    st.setState({ understood: three });
    const h = renderToStaticMarkup(<TestMe initialOpen />);
    expect(h).toContain('role="dialog"');
    expect(h).toContain(`aria-label="${L.title}"`);
    expect(h).toContain(L.body);
    expect(h).toContain(L.hint);
    const keep = h.indexOf(`data-first="true">${L.keep}`);
    expect(keep).toBeGreaterThan(-1);
    expect(h.indexOf(L.hold)).toBeGreaterThan(keep);
    expect(h).toContain('aria-describedby="tl-hint"');
  });

  it('self-study: the plain "Test me" button, as before', () => {
    st.enterLab(30, { record: true });
    st.setState({ understood: three });
    const h = renderToStaticMarkup(<TestMe />);
    expect(h).toContain(`class="btn testme">${C.ui.soly.testMe}</button>`);
    expect(h).not.toContain(L.locked);
  });

  it('nothing before enough parts are understood', () => {
    st.enterLab(30, { record: true });
    expect(renderToStaticMarkup(<TestMe />)).toBe('');
  });

  it('App.tsx uses it in the top bar', () => {
    expect(APP).toContain('{canQuiz && <TestMe />}');
  });

  it.each(['ar', 'en'] as const)('%s: every line is present; Arabic never uses «نائبة»', (l) => {
    const t = CONTENT[l].ui.testLock;
    for (const v of Object.values(t)) expect(String(v).length).toBeGreaterThan(0);
    expect(t.locked.length).toBeLessThan(70); // one short line
    if (l === 'ar') for (const v of Object.values(t)) expect(String(v)).not.toContain('نائبة');
  });
});
