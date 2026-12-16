/**
 * Learning flow (12/12/2026): after "فهمت" Soly asks ONE question about that same item; the review quiz only uses
 * understood items; class sessions get the fixed pre/post form; under-15s explore with nothing recorded.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Speech resolves at once (no Web Speech API in tests).
vi.mock('../src/voice', () => ({
  speak: () => Promise.resolve(),
  hush: () => {},
  onVoice: () => () => {},
  setMuted: () => {},
  isMuted: () => false,
}));

// Real telemetry module, but "configured" (mock mode) and with every recording call spied on.
vi.mock('../src/telemetry', async (orig) => {
  const real = await orig<typeof import('../src/telemetry')>();
  return {
    ...real,
    TELEMETRY_MODE: 'mock',
    startSession: vi.fn(),
    recordItemUnderstood: vi.fn(),
    recordItemCheck: vi.fn(),
    recordQuiz: vi.fn(),
    recordScenario: vi.fn(),
    onSessionRefused: vi.fn(() => () => {}),
    endSession: vi.fn(async () => ({ sent: 0, remaining: 0 })),
  };
});

// A shared localStorage that survives vi.resetModules(), like a real device between sessions.
const ls = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => ls.get(k) ?? null,
  setItem: (k: string, v: string) => void ls.set(k, v),
  removeItem: (k: string) => void ls.delete(k),
});

type Store = typeof import('../src/store');
type Tel = typeof import('../src/telemetry');
let st: Store;
let tel: Tel;

beforeEach(async () => {
  ls.clear();
  vi.resetModules();
  st = await import('../src/store');
  tel = await import('../src/telemetry');
});

const flush = () => new Promise((r) => setTimeout(r, 0));
/** The open question Soly is waiting on. */
const openQ = () => st.getState().msgs.filter((m) => m.from === 'tutor' && m.choices && m.picked === undefined).at(-1);
const pick = async (i: number) => { const q = openQ(); expect(q).toBeDefined(); st.choose(q!.id, i); await flush(); };
const telCalls = () => [tel.startSession, tel.recordItemUnderstood, tel.recordItemCheck, tel.recordQuiz, tel.recordScenario]
  .reduce((n, f) => n + vi.mocked(f).mock.calls.length, 0);

/** Enter as an adult in free mode, open an item's card, close it and say "فهمت". */
async function understand(id: string, first = true) {
  if (first) { st.enterLab(20); await pick(1); /* free mode */ }
  st.selectItem(id);
  st.closeItem();
  await pick(0); // "نعم، فهمت"
}

describe('check question after "فهمت"', () => {
  for (const id of ['lfp', 'hybrid']) {
    it(`${id}: the next question is about ${id} only`, async () => {
      await understand(id);
      const q = openQ()!;
      expect(q.about).toBe(id);
      const bank = st.checksFor(id);
      expect(bank.length).toBeGreaterThan(0);
      const asked = bank.find((c) => q.text.includes(c.q));
      expect(asked, q.text).toBeDefined();
      expect([...q.choices!].sort()).toEqual([...asked!.o].sort());
      // No question from any other item's bank.
      for (const other of ['clampMeter', 'spd', 'megger', 'pv']) {
        if (other === id) continue;
        for (const c of st.checksFor(other)) expect(q.text.includes(c.q)).toBe(false);
      }
    });
  }

  it('right answer: praise with the reason, then no more questions about the item', async () => {
    await understand('lfp');
    const q = st.itemCheck('lfp')!;
    const right = openQ()!.choices!.indexOf(q.o[q.a]!);
    await pick(right);
    const s = st.getState();
    expect(s.itemChecks.lfp).toEqual({ id: q.id, ok: true });
    expect(s.msgs.some((m) => m.from === 'tutor' && m.text.includes(q.why))).toBe(true);
    expect(openQ()).toBeUndefined();
  });

  it('wrong answer: points to the card row and gives the reason, then moves on', async () => {
    await understand('lfp');
    const q = st.itemCheck('lfp')!;
    const choices = openQ()!.choices!;
    await pick(choices.findIndex((o) => o !== q.o[q.a]));
    const s = st.getState();
    expect(s.itemChecks.lfp?.ok).toBe(false);
    const last = s.msgs.filter((m) => m.from === 'tutor').at(-2)!;
    const spec = (await import('../src/data/items')).ITEMS.find((i) => i.id === 'lfp')!.rows[q.row]![0];
    const fb = s.msgs.find((m) => m.from === 'tutor' && m.text.includes(q.why) && m.text.includes(spec));
    expect(fb, last.text).toBeDefined();
    // No nagging: nothing about the battery is still waiting.
    expect(s.msgs.some((m) => m.about === 'lfp' && m.choices && m.picked === undefined)).toBe(false);
  });

  it('opening another card drops the unanswered check question', async () => {
    await understand('lfp');
    expect(openQ()?.about).toBe('lfp');
    st.selectItem('pv');
    expect(st.getState().msgs.some((m) => m.about === 'lfp' && m.picked === undefined && m.choices)).toBe(false);
  });
});

describe('review quiz', () => {
  it('asks only about understood items', async () => {
    await understand('lfp');
    await pick(0);
    await understand('hybrid', false);
    await pick(0);
    await understand('pv', false);
    await pick(0);
    expect(st.quizReady(st.getState())).toBe(true);
    st.startQuiz();
    const s = st.getState();
    expect(s.quizSet.length).toBe(3);
    for (let k = 0; k < s.quizSet.length; k++) expect(['lfp', 'hybrid', 'pv']).toContain(st.quizQ(s, k)!.item);
  });

  it('shuffles options but keeps the right answer', () => {
    const s = { ...st.getState(), quizSet: [st.itemCheck('lfp')!.id], quizPerm: [[2, 0, 1]] };
    const q = st.quizQ(s, 0)!;
    const orig = st.itemCheck('lfp')!;
    expect(q.o[q.a]).toBe(orig.o[orig.a]);
  });
});

describe('class session: pre/post form and learner number', () => {
  it('a class session starts with the pre-test on the fixed form and passes the learner number', async () => {
    st.enterLab(16, { record: true, cohort: 'BGD-24A7', learnerNo: 12 });
    const s = st.getState();
    expect(s.recording).toBe(true);
    expect(s.learnerNo).toBe(12);
    expect(vi.mocked(tel.startSession).mock.calls[0]![0]).toMatchObject({ cohort: 'BGD-24A7', learnerNo: 12 });
    expect(openQ()!.text).toContain('اختبار قصير قبل أن نبدأ');
    await pick(0);
    const { form } = await import('../src/content/ar/checks');
    expect(st.getState().quizSet).toEqual(form);
    expect(st.getState().preOpen).toBe(true);
    // Every pre-test question is from the form, in its fixed order.
    expect(openQ()!.text).toContain(st.quizQ(st.getState(), 0)!.q);
  });

  it('an out-of-range learner number is dropped', () => {
    st.enterLab(16, { record: true, cohort: 'BGD-24A7', learnerNo: 99 });
    expect(st.getState().learnerNo).toBeNull();
  });

  it('adults without a class code get no pre-test and no learner number', () => {
    st.enterLab(20, { record: true, learnerNo: 5 });
    expect(st.getState().learnerNo).toBeNull();
    expect(openQ()!.text).not.toContain('اختبار قصير');
  });
});

describe('under-15: explore mode only', () => {
  it('enterLab(14, {record, cohort}) records nothing and allows no free text', async () => {
    st.enterLab(14, { record: true, cohort: 'BGD-24A7', learnerNo: 3, gender: 'f' });
    const s = st.getState();
    expect(s.phase).toBe('lab');
    expect(s.under15).toBe(true);
    expect(s.recording).toBe(false);
    expect(s.cohort).toBeNull();
    expect(s.learnerNo).toBeNull();
    expect(s.ageBand).toBeNull();
    expect(st.freeTextAllowed(s)).toBe(false);
    // No pre-test: the first question is the mode choice.
    expect(openQ()!.text).not.toContain('اختبار قصير');
    // Walk through an item, its check and the quiz: still no telemetry call of any kind.
    await pick(1);
    st.selectItem('lfp');
    st.closeItem();
    await pick(0);
    await pick(0);
    expect(telCalls()).toBe(0);
  });
});

/** Answers the current pre-test (or quiz) question with option 0 until no hard question is open. */
async function answerAll() {
  for (let i = 0; i < 40 && openQ()?.hard; i++) await pick(0);
}

describe('pre/post-test offered once per seat (round 5)', () => {
  it('the fixed form has exactly the length the database accepts', async () => {
    const { form } = await import('../src/content/ar/checks');
    expect(form.length).toBe(tel.QUIZ_FORM_TOTAL);
    expect(tel.QUIZ_FORM_TOTAL).toBe(8);
  });

  it('a seat that already had the pre-test offered is not offered it again in a new session', async () => {
    st.enterLab(16, { record: true, cohort: 'BGD-24A7', learnerNo: 7 });
    expect(openQ()!.text).toContain('اختبار قصير قبل أن نبدأ');
    await pick(0); // start
    await answerAll();
    expect(vi.mocked(tel.recordQuiz).mock.calls.at(-1)![0]).toMatchObject({ phase: 'pre', total: 8 });
    // Next session on the same device, same class and seat.
    vi.resetModules();
    st = await import('../src/store');
    st.enterLab(16, { record: true, cohort: 'bgd-24a7', learnerNo: 7 });
    expect(openQ()!.text).not.toContain('اختبار قصير قبل أن نبدأ');
    // Another seat still gets it.
    vi.resetModules();
    st = await import('../src/store');
    st.enterLab(16, { record: true, cohort: 'BGD-24A7', learnerNo: 8 });
    expect(openQ()!.text).toContain('اختبار قصير قبل أن نبدأ');
  });

  it('the next learner starts at the entrance with nothing open, not at the previous station (demo panel)', async () => {
    st.enterLab(20);
    await pick(1); // free mode
    st.walkToZone('station');
    st.setChatOpen(true);
    st.openViewer('pv');
    let s = st.getState();
    expect(s.stationPanel).toBe(true);
    expect(s.goTo).not.toBeNull();
    const n = s.resetN;
    await st.endLearnerSession();
    s = st.getState();
    expect(s.resetN).toBe(n + 1); // the player snaps back to START (scene/Player.tsx) and App closes its pop-ups
    expect(s.goTo).toBeNull();
    expect(s.stationPanel).toBe(false);
    expect(s.nearStation).toBe(false);
    expect(s.chatOpen).toBe(false);
    expect(s.viewer).toBeNull();
    expect(s.selected).toBeNull();
    expect(s.phase).toBe('age');
    // The next learner gets the welcome without any station panel open.
    st.enterLab(20);
    s = st.getState();
    expect(s.stationPanel).toBe(false);
    expect(s.goTo).toBeNull();
  });

  it('skipping the pre-test also counts as offered', async () => {
    st.enterLab(17, { record: true, cohort: 'BGD-24A7', learnerNo: 3 });
    await pick(1);
    vi.resetModules();
    st = await import('../src/store');
    st.enterLab(17, { record: true, cohort: 'BGD-24A7', learnerNo: 3 });
    expect(openQ()!.text).not.toContain('اختبار قصير قبل أن نبدأ');
  });

  it('without a seat number the pre-test stays per session', async () => {
    st.enterLab(16, { record: true, cohort: 'BGD-24A7' });
    await pick(1);
    vi.resetModules();
    st = await import('../src/store');
    st.enterLab(16, { record: true, cohort: 'BGD-24A7' });
    expect(openQ()!.text).toContain('اختبار قصير قبل أن نبدأ');
  });

  it('the post-test is sent once per seat; a later retake is not recorded', async () => {
    const { form } = await import('../src/content/ar/checks');
    st.enterLab(18, { record: true, cohort: 'BGD-24A7', learnerNo: 9 });
    await pick(1); // skip the pre-test
    await pick(1); // free mode
    st.startQuiz(); // 14/12/2026: locked in a class session until the trainer unlocks it
    expect(st.getState().quizOpen).toBe(false);
    st.unlockTestMe();
    st.startQuiz();
    expect(st.getState().quizSet).toEqual(form);
    await answerAll();
    const posts = () => vi.mocked(tel.recordQuiz).mock.calls.filter((c) => c[0].phase === 'post').length;
    expect(posts()).toBe(1);
    expect(st.seatMarks().post).toBe(true);
    vi.resetModules();
    st = await import('../src/store');
    st.enterLab(18, { record: true, cohort: 'BGD-24A7', learnerNo: 9 });
    await pick(1); // free mode (no pre-test offer this time)
    st.unlockTestMe();
    st.startQuiz();
    await answerAll();
    expect(posts()).toBe(1);
  });
});

describe('server refuses the session (round 5)', () => {
  it('recording stops, so the badge no longer says "recording", and the trainee is told', async () => {
    st.enterLab(16, { record: true, cohort: 'BGD-24A7', learnerNo: 2 });
    expect(st.getState().recording).toBe(true);
    const listener = vi.mocked(tel.onSessionRefused).mock.calls.at(-1)![0];
    listener('cohort');
    const s = st.getState();
    expect(s.recording).toBe(false);
    expect(st.freeTextAllowed(s)).toBe(false); // 15-17 without an accepted class: explore rules
    expect(s.msgs.some((m) => m.warn && m.text.includes('رمز الصف'))).toBe(true);
  });
});

describe('trainer ends the session: next learner (14/12/2026)', () => {
  it('sends waiting results, clears session, class, seat flags, and returns to the start screen', async () => {
    st.enterLab(16, { record: true, cohort: 'BGD-24A7', learnerNo: 7 });
    await pick(1); // skip the pre-test (sets the seat flag)
    expect(st.seatMarks().pre).toBe(true);
    expect(ls.get('solarmind.lab.seats.v1')).toBeDefined();
    await st.endLearnerSession();
    expect(tel.endSession).toHaveBeenCalledTimes(1);
    const s = st.getState();
    expect(s.phase).toBe('age');
    expect(s.recording).toBe(false);
    expect(s.cohort).toBeNull();
    expect(s.learnerNo).toBeNull();
    expect(s.ageBand).toBeNull();
    expect(s.msgs).toEqual([]);
    expect(s.understood).toEqual([]);
    expect(ls.has('solarmind.lab.seats.v1')).toBe(false);
    // The next learner with the same class and seat starts fresh: a new session and the pre-test offer again.
    st.enterLab(16, { record: true, cohort: 'BGD-24A7', learnerNo: 7 });
    expect(vi.mocked(tel.startSession)).toHaveBeenCalledTimes(2);
    expect(openQ()!.text).toContain('اختبار قصير قبل أن نبدأ');
  });

  it('nothing is recorded for the ended learner while the queue is being sent', async () => {
    st.enterLab(20, { record: true });
    await pick(1); // free mode
    expect(st.getState().recording).toBe(true);
    let release!: () => void;
    vi.mocked(tel.endSession).mockImplementationOnce(() => new Promise((r) => { release = () => r({ sent: 0, remaining: 0 }); }));
    const ending = st.endLearnerSession();
    expect(st.getState().recording).toBe(false);
    release();
    await ending;
    expect(st.getState().phase).toBe('age');
  });
});
