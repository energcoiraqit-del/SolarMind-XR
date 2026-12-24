import { useSyncExternalStore } from 'react';
import { C, fill } from './content';
import { ITEMS, MIN_ITEMS, ZONES, sectionOf, type ZoneId } from './data/items';
import type { Q } from './content/ar/checks';

// Checks in the lab's language (same ids, answers and form in ar and en: test/parity.test.ts).
const CHECKS: Q[] = C.checks;
const FORM: string[] = C.form;
import { SCENARIOS, defaults } from './data/scenarios';
import { SYS } from './sim';
import { tutorFor, tutorSourceText, type TutorProvider, type TutorReply } from './tutor';
import { newTutorSession } from './tutor/index';
import { hush, onVoice, setMuted, speak } from './voice';
import { START as LINK, resetSettings } from './ui/settings';
import * as telemetry from './telemetry';
import type { AgeBand } from './telemetry';

const U = C.ui.tutor;
const S = C.ui.soly;

export interface Msg {
  id: number;
  from: 'tutor' | 'me';
  text: string;
  choices?: string[];
  /** Index picked; -1 = the question was skipped because the trainee moved on. */
  picked?: number;
  warn?: boolean;
  /** Quiz / "why did it trip" questions stay open until answered. */
  hard?: boolean;
  /** Item this question is about; it is dropped if the trainee walks away. */
  about?: string;
  /** Feedback on the previous answer, shown above the question. */
  lead?: string;
  /** Where a free-text answer came from (gateway or on-device retrieval), shown under it. */
  source?: string;
  /** A question asked by the inverter station: dropped when the trainee leaves the station or the quiz starts. */
  station?: boolean;
}

export type Mode = 'guided' | 'free';

export interface LabState {
  phase: 'age' | 'lab';
  ageBand: AgeBand | null;
  /**
   * 12/12/2026 (UNICEF panel): anonymous scores are sent only after consent: 15–17 only inside a class session
   * with a trainer's cohort code (the school keeps the signed guardian forms; the student gives assent here),
   * 18+ by their own opt-in. Everyone else is in explore mode: nothing is recorded or sent.
   */
  recording: boolean;
  /**
   * 12/12/2026 (user): under-15s enter in explore mode. `ageBand` stays null for them (the telemetry AgeBand
   * type has no under-15 band), recording is always off and no telemetry call is made.
   */
  under15: boolean;
  cohort: string | null;
  /** Seat number 1–60 from the trainer's card (class sessions only) for pairing the pre- and post-test. */
  learnerNo: number | null;
  /** Pre-test answers (class sessions only), keyed by position in `quizSet` (= `form`); `quiz` is the later test. */
  preQuiz: Record<number, number>;
  /** The pre-test is running (its questions must not count as the post-test). */
  preOpen: boolean;
  mode: Mode | null;
  selected: string | null;
  /** Item last shown on each section's stand. */
  shown: Record<string, string>;
  activeRow: number;
  seen: string[];
  understood: string[];
  /** The check asked right after "فهمت", per item: its id and whether the first answer was right. */
  itemChecks: Record<string, { id: string; ok: boolean }>;
  /** Answers of the later test, keyed by position k in `quizSet` (option index as shown, i.e. after shuffling). */
  quiz: Record<number, number>;
  /**
   * 12/12/2026: check ids of the current test. Class sessions: the fixed `form` (same for pre- and post-test).
   * Other sessions: set when "اختبرني" starts, from understood items only (reviewSet).
   */
  quizSet: string[];
  /** Shown option order per drawn question: quizPerm[k][shown] = original option index. */
  quizPerm: number[][];
  quizOpen: boolean;
  /**
   * 14/12/2026 (project lead): in a class session the counted post-test ("اختبرني" / "Test me") stays locked until
   * the trainer unlocks it (unlockTestMe, a trainer press-and-hold or confirm). Other sessions never use it.
   */
  testUnlocked: boolean;
  /** Item Soly hovers next to while asking a quiz question. */
  focusItem: string | null;
  scenario: string;
  values: Record<string, Record<string, number>>;
  sim: { acc: number; trip: boolean; asked: boolean };
  done: string[];
  msgs: Msg[];
  /** Where the player should walk to (x, z) and face (yaw), set by UI. */
  goTo: { x: number; z: number; yaw: number; n: number } | null;
  /**
   * 14/12/2026 (demo panel): bumped by endLearnerSession(). The player snaps back to the start spot and view
   * (scene/Player.tsx) and the screen closes its own pop-ups (App.tsx), so the next learner never starts at
   * the previous learner's station.
   */
  resetN: number;
  inXR: boolean;
  nearStation: boolean;
  /** 12/12/2026 (user): the programming panel opens only when the trainee taps the board (or picks it from the menu), never just by walking past. */
  stationPanel: boolean;
  chatOpen: boolean;
  muted: boolean;
  speaking: boolean;
  /** The line Soly is saying right now (captions). */
  caption: string;
  /** 13/12/2026 (engineer): full-screen photo viewer for an item card: which item and which photo. Never opens in the headset. */
  viewer: { itemId: string; index: number } | null;
  /**
   * 14/12/2026: a typed question is still waiting for its answer (the first one may wait up to 3 s for the
   * on-device model). Set only after THINKING_DELAY_MS, so a quick answer shows (and announces) nothing extra.
   */
  thinking: boolean;
}

/* ---------- question bank ---------- */
/** The most questions in the "اختبرني" review quiz of a non-class session (one per understood item). */
export const REVIEW_MAX = 8;
const shuffle = <T,>(a: T[]) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j]!, b[i]!]; } return b; };
const checkById = (id: string) => CHECKS.find((c) => c.id === id);
/** All check questions about one item, in bank order. */
export const checksFor = (item: string) => CHECKS.filter((c) => c.item === item);
const inForm = (id: string) => FORM.includes(id);
/** A question set with each question's options shuffled (the answer is remapped in quizQ). */
const draw = (ids: string[]) => ({ quizSet: ids, quizPerm: ids.map((id) => shuffle((checkById(id)?.o ?? []).map((_, j) => j))) });
/** Question k of the current set, with its options in the shown (shuffled) order and `a` remapped. */
export function quizQ(s: LabState, k: number) {
  const id = s.quizSet[k];
  const q = id === undefined ? undefined : checkById(id);
  if (!q) return undefined;
  const perm = s.quizPerm[k] ?? q.o.map((_, j) => j);
  return { ...q, o: perm.map((j) => q.o[j]!), a: perm.indexOf(q.a) };
}
export const quizScore = (s: LabState, ans: Record<number, number>) => Object.entries(ans).filter(([k, a]) => quizQ(s, +k)?.a === a).length;

/** The check asked right after "فهمت": prefer one that is NOT in the pre/post form, so the post-test is not a repeat of it. */
export function itemCheck(item: string): Q | undefined {
  const all = checksFor(item);
  return all.find((c) => !inForm(c.id)) ?? all[0];
}

/**
 * Review quiz (sessions without a class code): one question per understood item, never about an item the
 * trainee has not understood; prefers a question other than the one already asked after "فهمت".
 */
export function reviewSet(s: Pick<LabState, 'understood' | 'itemChecks'>): string[] {
  const ids: string[] = [];
  for (const item of s.understood) {
    const all = checksFor(item);
    const q = all.find((c) => c.id !== s.itemChecks[item]?.id) ?? all[0];
    if (q) ids.push(q.id);
    if (ids.length >= REVIEW_MAX) break;
  }
  return ids;
}

/** A class session (valid cohort code, recorded): it gets the fixed pre/post form. */
export const isClass = (s: LabState) => s.cohort !== null;

/* Short lines of the learning flow: C.ui.soly in the lab's language (moved from here on 13/12/2026 so English shows no Arabic). */
const ft = (k: 'preIntro' | 'checkAsk' | 'checkWrong' | 'postOffer' | 'postIntro' | 'codeRefused' | 'recRefused') => S[k];

/* ---------- per-seat memory (class sessions with a learner number) ---------- */
/**
 * 12/12/2026 (round 5): the pre-test is offered ONCE per (class, learner number) and the post-test prompt
 * ONCE too, not again in every session. Kept on this device only (localStorage), keyed by class code and
 * seat number; nothing personal. Without a seat number the session cannot be told apart from another
 * learner on the same device, so the offers stay per session.
 */
const SEAT_KEY = 'solarmind.lab.seats.v1';
interface SeatMark { pre?: boolean; postOffered?: boolean; post?: boolean }
const seatMemory = new Map<string, string>();
const localStore = (): Pick<Storage, 'getItem' | 'setItem'> => {
  try {
    const ls = (globalThis as { localStorage?: Storage }).localStorage;
    if (ls) return ls;
  } catch { /* blocked */ }
  return { getItem: (k) => seatMemory.get(k) ?? null, setItem: (k, v) => void seatMemory.set(k, v) };
};
const seatId = (s: Pick<LabState, 'cohort' | 'learnerNo'>) => (s.cohort && s.learnerNo ? `${s.cohort.trim().toUpperCase()}#${s.learnerNo}` : null);
function seatAll(): Record<string, SeatMark> {
  try { const v = JSON.parse(localStore().getItem(SEAT_KEY) ?? '{}') as unknown; return v && typeof v === 'object' ? v as Record<string, SeatMark> : {}; } catch { return {}; }
}
/** What this seat has already done on this device ({} without a seat number). */
export const seatMarks = (s: Pick<LabState, 'cohort' | 'learnerNo'> = state): SeatMark => { const id = seatId(s); return id ? seatAll()[id] ?? {} : {}; };
function markSeat(m: SeatMark) {
  const id = seatId(state);
  if (!id) return;
  try { const all = seatAll(); all[id] = { ...all[id], ...m }; localStore().setItem(SEAT_KEY, JSON.stringify(all)); } catch { /* storage full or blocked */ }
}

const initial: LabState = {
  phase: 'age', ageBand: null, under15: false, recording: false, cohort: null, learnerNo: null, preQuiz: {}, preOpen: false, mode: null, selected: null, shown: {}, activeRow: -1, seen: [], understood: [], itemChecks: {}, quiz: {}, ...draw(FORM), quizOpen: false,
  testUnlocked: false, focusItem: null, scenario: 's1', values: Object.fromEntries(SCENARIOS.map((s) => [s.id, defaults(s)])),
  sim: { acc: 0, trip: false, asked: false }, done: [], msgs: [], goTo: null, resetN: 0, inXR: false, nearStation: false, stationPanel: false,
  // D-2: a trainer link `?mute=1` starts muted (voice.ts reads the same switch); nothing is stored on the device.
  chatOpen: false, muted: LINK.mute, speaking: false, caption: '', viewer: null, thinking: false,
};

let state = initial;
const listeners = new Set<() => void>();
export const getState = () => state;
export function setState(p: Partial<LabState> | ((s: LabState) => Partial<LabState>)) {
  state = { ...state, ...(typeof p === 'function' ? p(state) : p) };
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function useLab<T>(sel: (s: LabState) => T): T {
  const get = () => sel(state);
  return useSyncExternalStore(subscribe, get, get);
}

onVoice((speaking, text) => setState(speaking ? { speaking, caption: text } : { speaking }));

/* ---------- Soly's messages ---------- */
let nextId = 1;
const handlers = new Map<number, (i: number) => void>();

interface SayOpts { choices?: string[]; onPick?: (i: number) => void; hard?: boolean; warn?: boolean; spoken?: string; about?: string; lead?: string; source?: string; station?: boolean }

/** Soly says a line (chat + voice). Resolves when the line has been spoken. */
function say(text: string, o: SayOpts = {}): Promise<void> {
  const id = nextId++;
  if (o.choices && o.onPick) {
    handlers.set(id, o.onPick);
    // A new question replaces any older soft question still waiting.
    setState((s) => ({ msgs: s.msgs.map((m) => (m.choices && m.picked === undefined && !m.hard ? { ...m, picked: -1 } : m)) }));
  }
  setState((s) => ({ msgs: [...s.msgs, { id, from: 'tutor', text, choices: o.choices, warn: o.warn, hard: o.hard, about: o.about, lead: o.lead, source: o.source, station: o.station }] }));
  return speak(o.spoken ?? (o.lead ? `${o.lead} ${text}` : text));
}

/** Close the open card quietly (no "did you understand" question): the trainee walked away. */
export function dropCard() { if (!state.selected) return; hush(); flow++; setState({ selected: null, activeRow: -1 }); }

/** Drop soft questions about an item once the trainee has walked away from it. */
const askedAt = new Map<number, [number, number]>();
export function dropFarQuestions(x: number, z: number) {
  const far = state.msgs.filter((m) => m.about && m.choices && m.picked === undefined && !m.hard).filter((m) => {
    const it = ITEMS.find((i) => i.id === m.about);
    if (!it) return false;
    // 12/12/2026 (user): the question must not follow the trainee. Remember where they stood
    // when it appeared and drop it as soon as they walk on (1.2 m) — no nagging.
    const at = askedAt.get(m.id) ?? (askedAt.set(m.id, [x, z]), [x, z]);
    return Math.hypot(at[0] - x, at[1] - z) > 1.2;
  });
  // An open card whose stand the trainee has walked away from closes quietly (no question).
  // (Player calls dropCard() once the trainee is 2.5 m from the spot the card was viewed from.)
  if (!far.length) return;
  far.forEach((m) => handlers.delete(m.id));
  const ids = new Set(far.map((m) => m.id));
  setState((s) => ({ msgs: s.msgs.map((m) => (ids.has(m.id) ? { ...m, picked: -1 } : m)) }));
}
const ask2 = (text: string, choices: string[], onPick: (i: number) => void, hard = false, spoken?: string) =>
  say(text, { choices, onPick, hard, spoken });
const hardPending = () => state.msgs.some((m) => m.choices && m.picked === undefined && m.hard);

export function choose(msgId: number, i: number) {
  const m = state.msgs.find((x) => x.id === msgId);
  if (!m || m.picked !== undefined || !m.choices) return;
  hush();
  setState((s) => ({ msgs: s.msgs.map((x) => (x.id === msgId ? { ...x, picked: i } : x)).concat({ id: nextId++, from: 'me', text: m.choices![i]! }) }));
  const h = handlers.get(msgId);
  handlers.delete(msgId);
  h?.(i);
}

/** Test override; null = choose per session by age band (tutorFor: AI server for adults only). */
let tutorOverride: TutorProvider | null = null;
export const setTutor = (t: TutorProvider | null) => { tutorOverride = t; };
/**
 * Free-text questions to the tutor: off for 15–17 outside a recorded class session (explore mode).
 * Scripted guidance and the choice buttons always work.
 */
export const freeTextAllowed = (s: LabState) => !s.under15 && s.ageBand !== null && (s.ageBand !== '15-17' || s.recording);

/** Telemetry is called only while this session records (consent given, not stopped). */
function rec(f: () => void) {
  if (!state.recording) return;
  try { f(); } catch { /* recording must never break the lab */ }
}

/** The trainee stops recording at any time; the lab keeps working in explore mode. */
export function stopRecording() { setState({ recording: false }); }

/** Forgets every seat flag on this device (pre-test / post-test offers per class and seat number). */
function clearSeatFlags() {
  seatMemory.clear();
  try { const ls = (globalThis as { localStorage?: Storage }).localStorage; ls?.removeItem(SEAT_KEY); } catch { /* blocked */ }
}

let ending = false;
/** Bumped for every new learner, so a late tutor reply never reaches the next learner's chat. */
let learner = 0;
/**
 * 14/12/2026 (DPIA, shared laptops): the trainer's "next learner" button. Sends waiting results if online
 * (results that cannot be sent stay in the offline queue, detached from this session: no names; pseudonymous;
 * kept on this device until sent), then
 * clears this learner's session, class code, seat number and seat flags, and returns to the start screen,
 * so the next learner always starts a fresh session.
 */
export async function endLearnerSession(): Promise<void> {
  if (ending) return;
  ending = true;
  try {
    hush();
    flow++;
    learner++;
    handlers.clear();
    askedAt.clear();
    scnTrack.clear();
    quizOffered = false; quizAnnounced = false; postOffered = false; quizRunning = false; stationWasOpen = true;
    // Stop recording at once: nothing of this learner is recorded while the queue is being sent.
    setState({ recording: false });
    try { await telemetry.endSession(); } catch { /* the queue keeps what was not sent */ }
    clearSeatFlags();
    newTutorSession();
    // D-1 / D-3: caption size, voice speed, caption hold and Comfort go back to the defaults (Mute stays, as before).
    resetSettings();
    // Back to the start state, including the view: no walk target, no open panel, card, chat or photo viewer,
    // and the player returns to the start spot (resetN).
    setState({ ...initial, values: Object.fromEntries(SCENARIOS.map((s) => [s.id, defaults(s)])), sim: freshSim(), muted: state.muted, inXR: state.inXR, resetN: state.resetN + 1, ...draw(FORM) });
  } finally {
    ending = false;
  }
}

/**
 * The server refused this session (for example a class code typed while offline that turns out unknown):
 * its events are already dropped, so the badge must not say "recording" any more, and the trainee is told.
 */
try {
  telemetry.onSessionRefused((reason) => {
    if (!state.recording) return;
    setState({ recording: false });
    void say(ft(reason === 'cohort' ? 'codeRefused' : 'recRefused'), { warn: true });
  });
} catch { /* recording must never break the lab */ }

export async function ask(q: string) {
  if (!freeTextAllowed(state)) return;
  hush();
  setState((s) => ({ msgs: [...s.msgs, { id: nextId++, from: 'me', text: q }] }));
  const ctx = tutorContext(state);
  const who = learner;
  const tutor = tutorOverride ?? tutorFor(state.ageBand);
  // «يبحث المرشد…» / "The guide is looking…": only if the answer takes longer than THINKING_DELAY_MS.
  const mine = ++askSeq;
  const timer = setTimeout(() => { if (mine === askSeq && who === learner) setState({ thinking: true }); }, THINKING_DELAY_MS);
  const done = () => { clearTimeout(timer); if (mine === askSeq && state.thinking) setState({ thinking: false }); };
  let a: TutorReply;
  try {
    a = await tutor.replyWithSource(q, ctx);
  } finally {
    done();
  }
  if (who !== learner || state.phase !== 'lab') return;
  const near = a.near;
  // A quiz or "why did it trip" question is waiting: no second question on top of it.
  if (near?.length && !hardPending()) {
    const choices = near.map((n) => n.label);
    const text = C.tutor.near.ask;
    // The learner picks the topic, so the answer is labelled as the saved information, not as the model's choice.
    void say(text, { choices, spoken: `${text} ${choices.map((c, i) => fill(S.option, { n: i + 1, text: c })).join(' ')}`,
      onPick: (i) => { void say(near[i]!.text, { source: tutorSourceText('retrieval') }); } });
    return;
  }
  void say(a.text, { source: tutorSourceText(a.via) });
}
/**
 * What the tutor is told is in front of the trainee (15/12/2026, demo panel round 9): the item card that is open,
 * and the scenario ONLY while the trainee is at the programming station (near it, or with its panel open).
 * `state.scenario` is 's1' from the start so the station is ready, but that must not pull every question in the
 * room towards s1's fault codes («ما هو العاكس؟» answered with F01).
 */
export function tutorContext(s: LabState) {
  const item = ITEMS.find((i) => i.id === s.selected);
  const scn = isStationOpen(s) && (s.nearStation || s.stationPanel) ? SCENARIOS.find((x) => x.id === s.scenario) : undefined;
  return { itemName: item?.name, itemId: item?.id, scenarioTitle: scn?.title, scenarioId: scn?.id, audience: audienceOf(s) };
}
/**
 * (16/12/2026) Who the tutor's self-harm and harming-people replies refer the learner to: under 18 (explore mode under
 * 15, or 15–17) → parents, teacher, school counsellor; 18 and over → trainer, university counsellor; no age yet → neutral.
 */
export function audienceOf(s: Pick<LabState, 'under15' | 'ageBand'>): 'minor' | 'adult' | undefined {
  if (s.under15 || s.ageBand === '15-17') return 'minor';
  return s.ageBand === '18-24' || s.ageBand === '25+' ? 'adult' : undefined;
}
/** The context the lab starts with (nothing open, away from the station): used by the semantic evaluation. */
export const defaultTutorContext = () => tutorContext(initial);
/** How long a typed question may wait before the "looking" line shows (ms). */
export const THINKING_DELAY_MS = 300;
let askSeq = 0;

export function toggleMute() {
  const muted = !state.muted;
  setMuted(muted);
  setState({ muted });
}
export const setChatOpen = (chatOpen: boolean) => setState({ chatOpen });

/* ---------- flow ---------- */
/** 9/12/2026: the station is open from the start (no quiz gate). Set true to bring the gate back. */
export const STATION_GATED = false;
const quizDone = (s: LabState) => Object.keys(s.quiz).length === s.quizSet.length;
export const isStationOpen = (s: LabState) => !STATION_GATED || quizDone(s);
export const stationOpen = () => isStationOpen(state);

/**
 * Items Soly walks through in guided mode, in order. 14/12/2026 (curriculum review): every item is in the tour;
 * hybrid2, vfd and bms were missing and could only be reached by tapping them.
 */
export const TOUR = ['hybrid', 'lfp', 'pv', 'spd', 'dcBreaker', 'mc4', 'dcCable', 'acBreaker', 'ats', 'galvanized', 'clamps', 'multimeter', 'clampMeter',
  'ongrid', 'offgrid', 'hybrid2', 'vfd', 'tubular', 'bms', 'fuseHolder', 'acCable', 'changeover', 'meccano', 'powerAnalyzer', 'megger', 'tools'];

/**
 * 14/12/2026 (curriculum review): Soly reads the answer options aloud after the question, not only "Choose the
 * answer", so trainees who listen (or cannot read the screen well) hear every option.
 */
export function spokenChoices(choices: readonly string[]): string {
  const opts = choices.map((c, i) => fill(S.option, { n: i + 1, text: c.trim().replace(/[.!?؟]+$/u, '') }));
  return `${S.readChoices} ${opts.join(' ')}`;
}
/** Bumped whenever the trainee takes over, so an old guided explanation stops. */
let flow = 0;

export const ageBandOf = (age: number): AgeBand => (age < 18 ? '15-17' : age <= 24 ? '18-24' : '25+');

export interface EntryChoice {
  /** Cohort (class) code from the trainer, already format-checked; null when none. */
  cohort?: string | null;
  /** Consent / assent given on the entry screen. */
  record?: boolean;
  gender?: 'f' | 'm' | null;
  /** Seat number 1–60 from the trainer's card; used only in a class session (valid cohort code). */
  learnerNo?: number | null;
}

/** Enter the lab. Without `record`, or under 15, nothing is recorded or sent. */
export function enterLab(age: number, o: EntryChoice = {}) {
  if (!Number.isFinite(age) || age <= 0) return;
  quizOffered = false; quizAnnounced = false; postOffered = false; quizRunning = false;
  if (age < 15) {
    // 12/12/2026 (user): under-15s explore the lab. No recording, no cohort, no free text, no pre-test,
    // and no telemetry call of any kind (not even startSession). Only the previous learner's erase token is
    // forgotten (this page's memory; nothing is recorded or sent), so "Delete my data" cannot reach their session.
    try { telemetry.forgetErasable(); } catch { /* keep going */ }
    setState({ phase: 'lab', ageBand: null, under15: true, cohort: null, learnerNo: null, recording: false, quiz: {}, preQuiz: {}, itemChecks: {}, quizOpen: false, testUnlocked: false, ...draw(FORM) });
    welcome();
    return;
  }
  const ageBand = ageBandOf(age);
  const cohort = o.cohort ?? null;
  // A 15–17 year old is recorded only inside a class session (valid cohort code) and with their assent.
  const recording = !!o.record && telemetry.TELEMETRY_MODE !== 'off' && (ageBand !== '15-17' || (cohort !== null && telemetry.validCohortCode(cohort)));
  const classCohort = recording && cohort !== null && telemetry.validCohortCode(cohort) ? cohort : null;
  const learnerNo = classCohort !== null && telemetry.validLearnerNo(o.learnerNo) ? o.learnerNo : null;
  setState({ phase: 'lab', ageBand, under15: false, cohort: classCohort, learnerNo, recording, quiz: {}, preQuiz: {}, itemChecks: {}, quizOpen: false, testUnlocked: false, ...draw(FORM) });
  if (recording) {
    try { telemetry.startSession({ cohort: classCohort, ageBand, gender: o.gender ?? null, consented: true, learnerNo }); } catch { /* keep going */ }
  } else {
    // A new learner who is not recorded must not be offered "Delete my data" for the previous learner's session.
    try { telemetry.forgetErasable(); } catch { /* keep going */ }
  }
  // Pre-test only in class sessions, and only once per seat (not again in a later session).
  if (classCohort !== null && !seatMarks().pre) {
    void ask2(ft('preIntro'), [S.preYes, S.preSkip], (i) => { markSeat({ pre: true }); if (i === 0) startPreTest(); else welcome(); }, true);
    return;
  }
  welcome();
}

function welcome() {
  void ask2(S.welcome, [S.modeGuided, S.modeFree], (i) => setMode(i === 0 ? 'guided' : 'free'));
}

/** Pre-test: the fixed `form`, once at entry, no feedback; the post-test later uses the same form. */
function startPreTest() {
  setState({ preOpen: true, preQuiz: {}, ...draw(FORM) });
  askPre(0);
}

function askPre(k: number) {
  const q = quizQ(state, k);
  if (!q) {
    const right = quizScore(state, state.preQuiz);
    rec(() => telemetry.recordQuiz({ phase: 'pre', score: right, total: state.quizSet.length }));
    setState({ preOpen: false });
    void say(S.preDone).then(welcome);
    return;
  }
  const text = fill(U.quizQuestion, { n: k + 1, q: q.q });
  void say(text, {
    choices: q.o, hard: true, spoken: `${text} ${spokenChoices(q.o)}`,
    onPick: (i) => { setState((s) => ({ preQuiz: { ...s.preQuiz, [k]: i } })); askPre(k + 1); },
  });
}

export function setMode(mode: Mode) {
  flow++;
  setState({ mode });
  if (mode === 'guided') { void say(S.guidedStart).then(guideNext); return; }
  void say(S.freeStart);
}

let quizOffered = false;
let quizAnnounced = false;
let postOffered = false;
/** The quiz is being answered right now (startQuiz → finishQuiz): the station stays quiet meanwhile. */
let quizRunning = false;
/** Whether the station was already open when the quiz started (the end text says "now open" only if it was not). */
let stationWasOpen = true;

/** Class session: every item of the form is understood, so the post-test can be offered. */
const formItemsDone = (s: LabState) => FORM.every((id) => { const q = checkById(id); return !q || s.understood.includes(q.item); });

/** Offer the post-test once, when all form items are understood (class sessions). True if it was offered. */
function offerPost(): boolean {
  if (!isClass(state) || testMeLocked(state) || state.quizOpen || postOffered || seatMarks().postOffered || seatMarks().post || !formItemsDone(state) || hardPending()) return false;
  postOffered = true;
  markSeat({ postOffered: true });
  void ask2(ft('postOffer'), [S.quizNow, S.quizLater], (i) => (i === 0 ? startQuiz() : guideNext()));
  return true;
}

function guideNext() {
  if (state.mode !== 'guided' || hardPending()) return;
  if (offerPost()) return;
  // Non-class sessions: a short review quiz on understood items. Class sessions wait for the post-test above.
  if (!isClass(state) && state.understood.length >= MIN_ITEMS && !state.quizOpen && !quizOffered) {
    quizOffered = true;
    void ask2(S.quizOffer, [S.quizNow, S.quizLater], (i) => (i === 0 ? startQuiz() : guideNext()));
    return;
  }
  if (quizDone(state)) { void goToStation(); return; }
  const next = TOUR.find((id) => !state.understood.includes(id));
  if (next) { void guideItem(next); return; }
  // Class session, tour finished, post-test still locked: say once that the trainer unlocks it.
  if (testMeLocked(state) && !quizAnnounced) { quizAnnounced = true; void say(C.ui.testLock.soly); }
}

/** Guided: walk to an item and explain its label row by row. */
async function guideItem(id: string) {
  const it = ITEMS.find((i) => i.id === id);
  if (!it) return;
  hush();
  const mine = ++flow;
  show(id);
  await say(fill(S.goingTo, { name: it.name }));
  for (let i = 0; i < it.rows.length; i++) {
    if (mine !== flow) return;
    const r = it.rows[i]!;
    setState({ activeRow: i });
    await say(fill(U.row, { spec: r[0], text: r[2] }));
  }
  if (mine !== flow) return;
  askUnderstood(id);
}

/** Free mode: the trainee tapped an item. */
export function selectItem(id: string) {
  const it = ITEMS.find((i) => i.id === id);
  if (!it) return;
  hush();
  flow++;
  show(id);
  void say(fill(U.thisItem, { name: it.name }));
}

function show(id: string) {
  const sec = sectionOf(id);
  setState((s) => ({
    selected: id, activeRow: -1, focusItem: null,
    // Opening another card drops an unanswered soft question about an earlier one.
    msgs: s.msgs.map((m) => (m.about && m.about !== id && m.choices && m.picked === undefined && !m.hard ? { ...m, picked: -1 } : m)),
    seen: s.seen.includes(id) ? s.seen : [...s.seen, id],
    shown: sec ? { ...s.shown, [sec.id]: id } : s.shown,
  }));
}

/** ◀ ▶ on the card: show the next / previous item of the same section. */
export function flipItem(dir: 1 | -1) {
  const sec = state.selected ? sectionOf(state.selected) : undefined;
  if (!sec || sec.items.length < 2) return;
  const i = sec.items.indexOf(state.selected as never);
  selectItem(sec.items[(i + dir + sec.items.length) % sec.items.length]!);
}

export function explainRow(i: number) {
  const it = ITEMS.find((x) => x.id === state.selected);
  const r = it?.rows[i];
  if (!it || !r) return;
  hush();
  flow++;
  setState({ activeRow: i });
  void say(fill(U.row, { spec: r[0], text: r[2] }));
}

/** Open the full-screen photo viewer on an item's photo `index` (screens only; skipped in the headset). */
export function openViewer(itemId: string, index = 0) {
  if (state.inXR || !ITEMS.some((i) => i.id === itemId)) return;
  setState({ viewer: { itemId, index: Math.max(0, Math.floor(index)) } });
}
/** Show photo `index` of `count` in the open viewer (wraps around both ends). */
export function viewerTo(index: number, count: number) {
  const v = state.viewer;
  if (!v || count < 1) return;
  setState({ viewer: { ...v, index: ((index % count) + count) % count } });
}
export function closeViewer() { if (state.viewer) setState({ viewer: null }); }

export function closeItem() {
  const id = state.selected;
  hush();
  flow++;
  setState({ selected: null, activeRow: -1 });
  if (id) askUnderstood(id);
}

function askUnderstood(id: string) {
  const it = ITEMS.find((x) => x.id === id);
  if (!it || state.understood.includes(id) || hardPending()) return;
  void say(fill(U.check, { name: it.name }), { about: id, choices: [U.yes, U.simpler], onPick: (i) => {
    if (i === 1) {
      void say(fill(U.simplerReply, { basic: it.rows[0]![2], spec: it.rows[1]![0], text: it.rows[1]![2] })).then(() => askUnderstood(id));
      return;
    }
    setState((s) => ({ understood: [...s.understood, id], selected: s.selected === id ? null : s.selected, activeRow: -1 }));
    rec(() => telemetry.recordItemUnderstood(id));
    askItemCheck(id);
  } });
}

/**
 * 12/12/2026 (user): after "فهمت", ONE question about that same item, answered from its own card.
 * Right: short praise and the reason. Wrong: point to the card row that holds the answer, give the reason, move on.
 * It is a soft question tied to the item (`about`): opening another card or walking away drops it, no nagging.
 */
function askItemCheck(id: string) {
  const it = ITEMS.find((x) => x.id === id);
  const q = itemCheck(id);
  if (!it || !q) { afterUnderstood(); return; }
  const perm = shuffle(q.o.map((_, j) => j));
  const a = perm.indexOf(q.a);
  const text = fill(ft('checkAsk'), { name: it.name, q: q.q });
  const shown = perm.map((j) => q.o[j]!);
  void say(text, {
    about: id, choices: shown, spoken: `${text} ${spokenChoices(shown)}`,
    onPick: (i) => {
      const ok = i === a;
      setState((s) => ({ itemChecks: { ...s.itemChecks, [id]: { id: q.id, ok } } }));
      // First answer only (telemetry ignores later ones); it upserts onto the "understood" row recorded above.
      rec(() => telemetry.recordItemCheck(id, ok));
      const spec = it.rows[q.row]?.[0] ?? it.name;
      void say(ok ? fill(S.rightWhy, { why: q.why }) : fill(ft('checkWrong'), { spec, name: it.name, why: q.why })).then(afterUnderstood);
    },
  });
}

function afterUnderstood() {
  const n = state.understood.length;
  // Guided: the answer moves straight on to the next step.
  if (state.mode === 'guided') { guideNext(); return; }
  if (offerPost()) return;
  if (n < MIN_ITEMS) { void say(fill(U.remaining, { n: MIN_ITEMS - n })); return; }
  // Free: never pop the quiz up; say once that it is available on demand.
  // A class session whose post-test is still locked: say that the trainer unlocks it (not "press Test me").
  if (!quizAnnounced && !state.quizOpen) { quizAnnounced = true; void say(testMeLocked(state) ? C.ui.testLock.soly : S.quizReady); }
}

/** The "اختبرني" button shows when enough items are done and the quiz has not started. */
export const quizReady = (s: LabState) => s.understood.length >= MIN_ITEMS && !s.quizOpen;

/**
 * 14/12/2026 (project lead): "اختبرني" is locked in a supervised class session (valid class code, recorded) until the
 * trainer unlocks it. Explore mode, under-15s and adult self-study (no class code) keep the button as before: their
 * quiz is a review quiz that is never sent, so there is nothing to supervise.
 */
export const testMeLocked = (s: LabState) => isClass(s) && !s.testUnlocked;

/** Trainer action (press and hold, or confirm): unlocks "اختبرني" for this learner; the post-test is then offered. */
export function unlockTestMe() {
  if (!isClass(state) || state.testUnlocked) return;
  setState({ testUnlocked: true });
  if (state.phase === 'lab' && !state.quizOpen && !state.preOpen) offerPost();
}

/** The trainee asked for the quiz. Each step follows the answer at once. */
export function startQuiz() {
  if (state.quizOpen || testMeLocked(state)) return;
  hush();
  flow++;
  // Class session: the post-test is the fixed form (paired with the pre-test). Otherwise: understood items only.
  const set = isClass(state) ? FORM : reviewSet(state);
  // 13/12/2026 (demo panel #5): the quiz and a station question are never on screen together.
  leaveScenario();
  stationWasOpen = stationOpen();
  quizRunning = true;
  setState({ quizOpen: true, selected: null, activeRow: -1, quiz: {}, ...draw(set) });
  askQ(0, false, isClass(state) ? ft('postIntro') : U.quizIntro);
}

/** Re-teaching after a wrong answer: the card row Soly explained, then the reason. */
function reteachOf(q: Q) {
  const r = ITEMS.find((x) => x.id === q.item)?.rows[q.row];
  return r ? `${fill(U.row, { spec: r[0], text: r[2] })} ${q.why}` : q.why;
}

function askQ(k: number, retry: boolean, lead?: string) {
  const q = quizQ(state, k);
  if (!q) { void finishQuiz(lead); return; }
  setState({ focusItem: q.item });
  const text = fill(U.quizQuestion, { n: k + 1, q: q.q });
  void say(text, {
    choices: q.o, hard: true, lead,
    spoken: `${lead ? `${lead} ` : ''}${text} ${spokenChoices(q.o)}`,
    onPick: (i) => {
      if (!retry) setState((s) => ({ quiz: { ...s.quiz, [k]: i } }));
      if (i === q.a) { askQ(k + 1, false, fill(S.rightWhy, { why: q.why })); return; }
      void say(S.wrongAsk, {
        choices: S.wrongReasons, hard: true,
        onPick: (why) => {
          const intro = why === 0 ? S.guessReply : why === 1 ? S.thoughtReply : S.reteachIntro;
          const lesson = `${intro} ${reteachOf(q)}`;
          if (retry) { askQ(k + 1, false, lesson); return; }
          void say(S.retryQ, { choices: [S.retryYes, S.retryNo], hard: true, lead: lesson, onPick: (j) => askQ(j === 0 ? k : k + 1, j === 0) });
        },
      });
    },
  });
}

async function finishQuiz(lead?: string) {
  setState({ focusItem: null });
  const right = quizScore(state, state.quiz);
  const total = state.quizSet.length;
  // Only the fixed form counts as the post-test (paired with the pre-test); the review quiz is not sent.
  // A seat's post-test is sent once; a retake on this device is practice only.
  if (isClass(state) && !seatMarks().post) {
    rec(() => telemetry.recordQuiz({ phase: 'post', score: right, total }));
    if (state.recording) markSeat({ post: true });
  }
  // "The station is now open" only when it really was closed before this quiz (STATION_GATED).
  const opened = !stationWasOpen && stationOpen() ? ` ${U.stationOpened}` : '';
  quizRunning = false;
  await say(`${lead ? `${lead} ` : ''}${fill(U.quizDone, { right, total })}${opened}`);
  if (state.mode === 'guided') await goToStation();
}

async function goToStation() {
  await say(S.toStation);
  walkToZone('station');
  const next = SCENARIOS.find((s) => !state.done.includes(s.id));
  if (next) setTimeout(() => pickScenario(next.id), 2500);
}

export function walkToZone(z: ZoneId | 'station') {
  const n = (state.goTo?.n ?? 0) + 1;
  if (z === 'station') {
    // Portrait phones see less to the sides: stand in front of the console, a bit further back.
    const portrait = typeof window !== 'undefined' && window.innerWidth / window.innerHeight < 0.8;
    trackScenario(state.scenario);
    setState({ goTo: portrait ? { x: 0.95, z: -2.6, yaw: 0, n } : { x: 0.5, z: -2.3, yaw: 0, n }, stationPanel: true });
    return;
  }
  const zone = ZONES[z];
  setState({ goTo: { x: zone.view[0], z: zone.view[1], yaw: zone.facing, n } });
}

/* ---------- inverter station ---------- */
/** Per scenario: when it was picked, hints used ("not this" / the answer shown) and whether the first "why" was right. */
const scnTrack = new Map<string, { start: number; hints: number; firstTry: boolean }>();
function trackScenario(id: string) { if (!scnTrack.has(id)) scnTrack.set(id, { start: Date.now(), hints: 0, firstTry: true }); }

export const openStationPanel = () => { trackScenario(state.scenario); if (!state.stationPanel) setState({ stationPanel: true }); };
export const closeStationPanel = () => setState({ stationPanel: false });

/**
 * 13/12/2026 (demo panel #5): station questions never follow the trainee. Every question the station asks is tagged
 * `station`; leaving the station, starting the quiz, saying "no, let's continue", restarting or picking another option
 * drops them and resets the scenario, so an old "why did it trip?" never comes back at another stand.
 */
function dropStationQuestions() {
  const open = state.msgs.filter((m) => m.station && m.choices && m.picked === undefined);
  if (!open.length) return;
  open.forEach((m) => handlers.delete(m.id));
  const ids = new Set(open.map((m) => m.id));
  setState((s) => ({ msgs: s.msgs.map((m) => (ids.has(m.id) ? { ...m, picked: -1 } : m)) }));
}
const stationAsking = () => state.msgs.some((m) => m.station && m.choices && m.picked === undefined);
const freshSim = () => ({ acc: 0, trip: false, asked: false });
/** Fresh inverter and the current option's settings back to their defaults; open station questions dropped. */
function leaveScenario() {
  dropStationQuestions();
  const sc = SCENARIOS.find((x) => x.id === state.scenario);
  const cur = sc ? state.values[sc.id] : undefined;
  const changed = !!sc && !!cur && sc.controls.some((c) => cur[c.id] !== undefined && cur[c.id] !== c.def);
  if (!state.sim.trip && !state.sim.acc && !changed) return;
  setState((s) => ({ sim: freshSim(), values: sc ? { ...s.values, [sc.id]: defaults(sc) } : s.values }));
}

/**
 * 13/12/2026 (demo panel #5): s1 counts as done only after the trainee APPLIES the fix (discharge limit below the
 * BMS limit, e.g. 90 A) after seeing B01, and the inverter then protects the battery itself. Answering why alone is not enough.
 */
const fixPending = new Set<string>();
/** The s1 fix: the inverter's discharge limit at the recommended value or above it, but below the BMS limit. */
const s1Fixed = (v: Record<string, number> | undefined) => { const lim = v?.lim ?? 0; return lim >= SYS.recommendedLimA && lim < SYS.bmsMaxA; };

export function pickScenario(id: string) {
  const s = SCENARIOS.find((x) => x.id === id);
  if (!s) return;
  hush();
  dropStationQuestions();
  // Time and hints count from when the scenario is picked (the first time it is still open).
  trackScenario(id);
  setState({ scenario: id, sim: freshSim() });
  void say(fill(U.scenarioIntro, { title: s.title, context: s.context, task: s.task }));
}

export function setValue(cid: string, v: number) {
  setState((s) => ({ values: { ...s.values, [s.scenario]: { ...s.values[s.scenario], [cid]: v } } }));
}

export function nudge(cid: string, dir: 1 | -1) {
  const sc = SCENARIOS.find((x) => x.id === state.scenario)!;
  const c = sc.controls.find((x) => x.id === cid)!;
  const cur = state.values[sc.id]?.[cid] ?? c.def;
  setValue(cid, Math.min(c.max, Math.max(c.min, +(cur + dir * c.step).toFixed(2))));
}

export function resetInverter() { dropStationQuestions(); setState({ sim: freshSim() }); }
export function resetDefaults() {
  const sc = SCENARIOS.find((x) => x.id === state.scenario)!;
  dropStationQuestions();
  setState((s) => ({ values: { ...s.values, [sc.id]: defaults(sc) }, sim: freshSim() }));
}

export function currentResult() {
  const sc = SCENARIOS.find((x) => x.id === state.scenario)!;
  return { sc, r: sc.run(state.values[sc.id] ?? defaults(sc)) };
}

function markDone(key: string) {
  const t = scnTrack.get(key) ?? { start: Date.now(), hints: 0, firstTry: true };
  if (!state.done.includes(key)) {
    rec(() => telemetry.recordScenario({ id: key, solvedFirstTry: t.firstTry, hints: t.hints, seconds: Math.round((Date.now() - t.start) / 1000) }));
  }
  fixPending.delete(key);
  setState((s) => ({ done: s.done.includes(key) ? s.done : [...s.done, key] }));
}

/**
 * Advance the protection timer; called ~10× a second. It runs only while the trainee is AT the station and no quiz
 * is being answered. Away from the station, the scenario is reset and its open questions dropped (never a stale
 * "why did it trip?" at another stand).
 */
export function tick(dt: number) {
  if (!stationOpen()) return;
  if (!state.nearStation) { if (state.sim.trip || state.sim.acc || stationAsking()) leaveScenario(); return; }
  if (quizRunning) return;
  const { sc, r } = currentResult();
  const sim = state.sim;
  if (sim.trip) return;
  if (r.delay == null) { if (sim.acc) setState({ sim: { ...sim, acc: 0 } }); return; }
  const acc = sim.acc + dt;
  if (acc < r.delay) { setState({ sim: { ...sim, acc } }); return; }
  setState({ sim: { acc, trip: true, asked: true } });
  hush();
  dropStationQuestions();
  const key = sc.id;
  // s1 after B01: the trainee set the fix and the inverter (not the BMS) acted first. The option is done.
  if (fixPending.has(key) && r.cause !== 'bms' && s1Fixed(state.values[key])) {
    markDone(key);
    void say(U.fixDone, { station: true }).then(afterScenario);
    return;
  }
  // The "why" of the fault that actually tripped (SimResult carries it; scenarios with several faults).
  const why = r.why ?? sc.why;
  const cause = r.cause;
  /** After the why: s1 is done only once the fix is applied; other options are done now. */
  const settle = (lead: string) => {
    if (key === 's1' && !state.done.includes(key)) {
      if (cause === 'bms') fixPending.add(key);
      void say(fixPending.has(key) ? U.applyFix : U.continueTask, { lead, station: true });
      return;
    }
    markDone(key);
    void say(lead, { station: true }).then(afterScenario);
  };
  const whyQ = (second: boolean) => void say(second ? U.notThis : r.soft ? (cause === 'chgLimit' || cause === 'bmsSetting' ? U.whyChg : U.whyClip) : cause === 'bms' ? U.whyBms : U.whyTrip, {
    choices: why.options, hard: true, warn: true, station: true,
    onPick: (i) => {
      const t = scnTrack.get(key) ?? { start: Date.now(), hints: 0, firstTry: true };
      scnTrack.set(key, t);
      if (i === why.answer) settle(fill(U.exactly, { tip: why.tip }));
      else if (!second) { t.firstTry = false; t.hints++; whyQ(true); }
      else { t.firstTry = false; t.hints++; settle(fill(U.reason, { answer: why.options[why.answer] ?? '', tip: why.tip })); }
    },
  });
  whyQ(false);
}

function afterScenario() {
  // Never on top of the quiz, and never away from the station.
  if (quizRunning || !state.nearStation || hardPending()) return;
  if (state.done.length === SCENARIOS.length) { void say(U.allDone); return; }
  const next = SCENARIOS.find((s) => !state.done.includes(s.id) && s.id !== state.scenario) ?? SCENARIOS.find((s) => !state.done.includes(s.id));
  if (!next) return;
  // "No, let's continue": the finished option is reset so its trip and its question cannot come back.
  void say(S.nextScenario, { choices: [S.next, S.retryNo], station: true, onPick: (i) => { if (i === 0) pickScenario(next.id); else leaveScenario(); } });
}
