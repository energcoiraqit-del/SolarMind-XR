/**
 * Station and quiz flow (13/12/2026, demo panel #5): station questions never follow the trainee away from the
 * station, s1 is done only after the 90 A fix, the quiz and a station question are never on screen together,
 * and the quiz end text says "now open" only when the station really was closed.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/voice', () => ({
  speak: () => Promise.resolve(),
  hush: () => {},
  onVoice: () => () => {},
  setMuted: () => {},
  isMuted: () => false,
}));

type Store = typeof import('../src/store');
let st: Store;

beforeEach(async () => {
  vi.resetModules();
  st = await import('../src/store');
});

const flush = () => new Promise((r) => setTimeout(r, 0));
const openQs = () => st.getState().msgs.filter((m) => m.from === 'tutor' && m.choices && m.picked === undefined);
const openQ = () => openQs().at(-1);
const pick = async (i: number) => { const q = openQ(); expect(q).toBeDefined(); st.choose(q!.id, i); await flush(); };
/** Run the protection timer for `s` seconds. */
const run = (s: number) => { for (let t = 0; t < s; t += 0.1) st.tick(0.1); };
const lastText = () => st.getState().msgs.filter((m) => m.from === 'tutor').at(-1)!.text;

async function atStation() {
  st.enterLab(20);
  await pick(1); // free mode
  st.setState({ nearStation: true, stationPanel: true });
  st.pickScenario('s1');
}

describe('station questions stay at the station', () => {
  it('leaving the station drops the open trip question and resets the scenario', async () => {
    await atStation();
    st.setValue('lim', 120);
    st.setValue('load', 6);
    run(2);
    expect(st.getState().sim.trip).toBe(true);
    expect(openQ()?.station).toBe(true);
    st.setState({ nearStation: false, stationPanel: false });
    st.tick(0.1);
    expect(openQs().filter((m) => m.station)).toEqual([]);
    expect(st.getState().sim.trip).toBe(false);
    expect(st.getState().values.s1).toEqual({ lim: 80, load: 3 });
    // Walking around the lab never brings it back.
    run(5);
    expect(openQs()).toEqual([]);
  });

  it('no trip, no question while away from the station', async () => {
    await atStation();
    st.setState({ nearStation: false });
    st.setValue('lim', 120);
    st.setValue('load', 6);
    run(5);
    expect(st.getState().sim.trip).toBe(false);
    expect(openQs()).toEqual([]);
  });

  it('restart drops the old question, so two trip questions never stack', async () => {
    await atStation();
    st.setValue('lim', 120);
    st.setValue('load', 6);
    run(2);
    st.resetInverter();
    run(2);
    expect(openQs().filter((m) => m.station).length).toBe(1);
  });
});

describe('s1 is done only after the 90 A fix', () => {
  it('B01 answered right is not enough; the fix at 90 A with the same load completes it', async () => {
    await atStation();
    st.setValue('lim', 120);
    st.setValue('load', 6);
    run(2);
    const q = openQ()!;
    expect(q.text).not.toMatch(/رمز العطل/);
    const right = q.choices!.findIndex((c) => c.includes('حماية البطارية'));
    expect(right).toBe(1);
    await pick(right);
    expect(st.getState().done).not.toContain('s1');
    expect(lastText()).toBe(C().ui.tutor.applyFix);
    st.resetInverter();
    st.setValue('lim', 90);
    run(4);
    expect(st.getState().done).toContain('s1');
    expect(st.getState().msgs.some((m) => m.text === C().ui.tutor.fixDone)).toBe(true);
  });

  it('F01 answered right does not complete s1 either', async () => {
    await atStation();
    st.setValue('load', 6); // 125 A over the 80 A setting: F01
    run(4);
    await pick(2);
    expect(st.getState().done).not.toContain('s1');
  });

  it('"no, let\'s continue" resets the finished option', async () => {
    await atStation();
    st.pickScenario('s4');
    st.setValue('f', 47);
    run(15);
    expect(openQ()?.station).toBe(true);
    await pick(C().scenarios.s4.why.answer);
    expect(st.getState().done).toContain('s4');
    await pick(1); // "لا، لنكمل"
    expect(st.getState().sim.trip).toBe(false);
    expect(st.getState().values.s4).toEqual({ f: 50 });
    expect(openQs()).toEqual([]);
  });

  it('the B01 options do not repeat the words on the B01 screen', () => {
    const s1 = C().scenarios.s1;
    const opt = s1.faults.bms.why.options[s1.faults.bms.why.answer]!;
    expect(opt).not.toMatch(/BMS|فصل|فصلها/);
    expect(C().ui.tutor.whyBms).not.toMatch(/رمز العطل|انفصلت البطارية/);
    expect(C().ui.tutor.whyTrip).not.toMatch(/رمز العطل/);
  });
});

describe('quiz', () => {
  async function understand3() {
    st.enterLab(20);
    await pick(1);
    for (const id of ['lfp', 'hybrid', 'pv']) {
      st.selectItem(id);
      st.closeItem();
      await pick(0); // understood
      await pick(0); // item check (any answer)
    }
  }

  it('the counter score is right answers, not answered questions', async () => {
    await understand3();
    st.startQuiz();
    const s0 = st.getState();
    // Answer every question wrong, then "guess" and "no retry".
    for (let k = 0; k < s0.quizSet.length; k++) {
      const q = st.quizQ(st.getState(), k)!;
      await pick((q.a + 1) % q.o.length);
      await pick(0);
      await pick(1);
    }
    const s = st.getState();
    expect(Object.keys(s.quiz).length).toBe(3);
    expect(st.quizScore(s, s.quiz)).toBe(0);
  });

  it('the end text does not say the station "has now opened" when it was already open', async () => {
    await understand3();
    st.startQuiz();
    for (let k = 0; k < 3; k++) { const q = st.quizQ(st.getState(), k)!; await pick(q.a); }
    await flush();
    const end = st.getState().msgs.filter((m) => m.from === 'tutor').map((m) => m.text).find((t) => t.includes('أنهيت الاختبار'));
    expect(end).toBeDefined();
    expect(end).not.toContain(C().ui.tutor.stationOpened);
  });

  it('a station question never sits on top of the quiz', async () => {
    await understand3();
    st.setState({ nearStation: true, stationPanel: true });
    st.setValue('lim', 120);
    st.setValue('load', 6);
    run(2);
    expect(openQ()?.station).toBe(true);
    st.startQuiz();
    expect(openQs().filter((m) => m.station)).toEqual([]);
    st.setValue('lim', 120);
    st.setValue('load', 6);
    run(3);
    expect(openQs().length).toBe(1);
    expect(openQ()!.text).toMatch(/السؤال 1/);
  });
});

let content: typeof import('../src/content')['C'] | null = null;
const C = () => content!;
beforeEach(async () => { content = (await import('../src/content')).C; });
