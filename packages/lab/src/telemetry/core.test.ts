/** Client-side rules of the lab telemetry: learner number, quiz caps and item checks. */
import { describe, expect, it } from 'vitest';
import { validLearnerNo } from './cohort';
import { createTelemetry, type StartOptions } from './core';
import { memoryStorage } from './storage';
import { createMemoryTransport, rpcCall } from './transports';
import { TransportError, type LabSession, type LabTransport, type QueueItem } from './types';

function setup() {
  let n = 0;
  const tabStorage = memoryStorage();
  const transport = createMemoryTransport(false);
  const make = () =>
    createTelemetry({
      mode: 'mock',
      storage: memoryStorage(),
      tabStorage,
      transport,
      appVersion: 'test',
      newId: () => `id-${++n}`,
      schedule: () => null, // flush by hand
    });
  return { t: make(), make, transport };
}

const kinds = (items: QueueItem[]) => items.map((i) => i.kind);
const sessionOf = (items: QueueItem[]) => items.find((i) => i.kind === 'session')!.payload as LabSession;
const klass: StartOptions = { cohort: 'bgd-24a7', ageBand: '15-17', consented: true };

describe('validLearnerNo', () => {
  it('accepts whole numbers 1-60 only', () => {
    expect([1, 30, 60].every(validLearnerNo)).toBe(true);
    for (const bad of [0, 61, 2.5, -1, NaN, '5', null, undefined]) expect(validLearnerNo(bad)).toBe(false);
  });
});

describe('learner number', () => {
  it('is kept with a valid class code', () => {
    const { t } = setup();
    t.startSession({ ...klass, learnerNo: 7 });
    const s = sessionOf(t.queue.items());
    expect(s.cohort).toBe('BGD-24A7');
    expect(s.learnerNo).toBe(7);
    expect(rpcCall(t.queue.items()[0]!).args.p_learner_no).toBe(7);
  });

  it('is dropped without a class code or when out of range', () => {
    const a = setup();
    a.t.startSession({ cohort: null, ageBand: '18-24', consented: true, learnerNo: 7 });
    expect(sessionOf(a.t.queue.items()).learnerNo).toBeNull();
    const b = setup();
    b.t.startSession({ ...klass, learnerNo: 99 });
    expect(sessionOf(b.t.queue.items()).learnerNo).toBeNull();
  });

  it('every start makes a new session, even with the same answers (shared laptop: next learner)', () => {
    const { t, make } = setup();
    t.startSession({ ...klass, learnerNo: 7 });
    t.recordQuiz({ phase: 'pre', score: 2, total: 8 });
    const again = make();
    again.startSession({ ...klass, learnerNo: 7 });
    again.recordQuiz({ phase: 'pre', score: 8, total: 8 });
    const items = again.queue.items();
    expect(kinds(items)).toEqual(['session', 'quiz']);
    expect(sessionOf(items).id).toBe('id-2');
    // The same instance does not resume either.
    again.startSession({ ...klass, learnerNo: 7 });
    expect(again.queue.items().filter((i) => i.kind === 'session').map((i) => (i.payload as LabSession).id)).toEqual(['id-2', 'id-3']);
  });

  it('keeps nothing about the session in tab storage (and removes the key of older versions)', () => {
    const tabStorage = memoryStorage();
    tabStorage.setItem('solarmind.lab.telemetrySession.v1', JSON.stringify({ id: 'old', ageBand: '15-17', gender: null, cohort: 'BGD-24A7', learnerNo: 7 }));
    const t = createTelemetry({ mode: 'mock', storage: memoryStorage(), tabStorage, transport: createMemoryTransport(false), appVersion: 'test', newId: () => 'new', schedule: () => null });
    t.startSession({ ...klass, learnerNo: 7 });
    expect(sessionOf(t.queue.items()).id).toBe('new');
    t.recordItemUnderstood('lfp');
    expect(tabStorage.getItem('solarmind.lab.telemetrySession.v1')).toBeNull();
  });
});

describe('quiz caps', () => {
  it('sends one pre-test and one post-test per session', () => {
    const { t } = setup();
    t.startSession({ ...klass, learnerNo: 3 });
    t.recordQuiz({ phase: 'pre', score: 2, total: 8 });
    t.recordQuiz({ phase: 'pre', score: 5, total: 8 });
    t.recordQuiz({ phase: 'post', score: 6, total: 8 });
    t.recordQuiz({ phase: 'post', score: 8, total: 8 });
    t.recordQuiz({ phase: 'post', score: 9, total: 8 });
    expect(kinds(t.queue.items())).toEqual(['session', 'quiz', 'quiz']);
  });

  it('drops a post-test before a pre-test in a class session without a learner number', () => {
    const { t } = setup();
    t.startSession(klass);
    t.recordQuiz({ phase: 'post', score: 6, total: 8 });
    expect(kinds(t.queue.items())).toEqual(['session']);
  });

  it('lets the server decide when a learner number may pair with an earlier session', async () => {
    const { t, transport } = setup();
    t.startSession({ ...klass, learnerNo: 4 });
    t.recordQuiz({ phase: 'post', score: 6, total: 8 });
    expect(kinds(t.queue.items())).toEqual(['session', 'quiz']);
    // The mock server refuses it: no pre-test for this class and seat yet.
    const r = await t.flush();
    expect(r).toEqual({ sent: 1, dropped: 1, remaining: 0 });
    expect(kinds(transport.sent)).toEqual(['session']);
  });
});

describe('item checks', () => {
  it('records only the first answer per item and marks the item as understood', () => {
    const { t } = setup();
    t.startSession({ cohort: null, ageBand: '25+', consented: true });
    t.recordItemCheck('lfp', false);
    t.recordItemCheck('lfp', true);
    t.recordItemUnderstood('lfp');
    const items = t.queue.items().filter((i) => i.kind === 'item');
    expect(items).toHaveLength(1);
    expect(rpcCall(items[0]!).args).toEqual({ p_session_id: 'id-1', p_item_id: 'lfp', p_check_correct: false });
  });

  it('a plain "understood" event sends no check field', () => {
    const { t } = setup();
    t.startSession({ cohort: null, ageBand: '25+', consented: true });
    t.recordItemUnderstood('spd');
    t.recordItemCheck('spd', true);
    const items = t.queue.items().filter((i) => i.kind === 'item');
    expect(items.map((i) => rpcCall(i).args)).toEqual([
      { p_session_id: 'id-1', p_item_id: 'spd' },
      { p_session_id: 'id-1', p_item_id: 'spd', p_check_correct: true },
    ]);
  });
});

describe('quiz total (round 5)', () => {
  it('sends only the fixed 8-question form', () => {
    const { t } = setup();
    t.startSession({ cohort: null, ageBand: '25+', consented: true });
    t.recordQuiz({ phase: 'pre', score: 1, total: 1 });
    t.recordQuiz({ phase: 'pre', score: 3, total: 5 });
    expect(kinds(t.queue.items())).toEqual(['session']);
    t.recordQuiz({ phase: 'pre', score: 3, total: 8 });
    expect(kinds(t.queue.items())).toEqual(['session', 'quiz']);
  });
});

describe('class code check and refused sessions (round 5)', () => {
  const make = (transport: LabTransport) => {
    let n = 0;
    return createTelemetry({
      mode: 'mock', storage: memoryStorage(), tabStorage: memoryStorage(), transport,
      appVersion: 'test', newId: () => `id-${++n}`, schedule: () => null,
    });
  };

  it('checkCohort: valid, invalid, busy (guessing limit) and unknown (offline)', async () => {
    const tr = createMemoryTransport(false, ['BGD-24A7']);
    const t = make(tr);
    expect(await t.checkCohort('bgd-24a7')).toBe('valid');
    expect(await t.checkCohort('BGD-9999')).toBe('invalid');
    expect(await t.checkCohort('nonsense')).toBe('invalid');
    tr.offline = true;
    expect(await t.checkCohort('BGD-24A7')).toBe('unknown');
    const busy = make({ send: async () => {}, checkCohort: async () => { throw new TransportError('rpc', false, '54000'); } });
    expect(await busy.checkCohort('BGD-24A7')).toBe('busy');
  });

  it('a refused class code drops all events of the session and stops recording', async () => {
    const t = make(createMemoryTransport(false, ['BGD-24A7']));
    const reasons: string[] = [];
    t.onSessionRefused((r) => reasons.push(r));
    t.startSession({ cohort: 'BGD-0000', ageBand: '15-17', consented: true, learnerNo: 4 });
    t.recordItemUnderstood('lfp');
    t.recordQuiz({ phase: 'pre', score: 2, total: 8 });
    expect(t.isRecording()).toBe(true);
    const r = await t.flush();
    expect(r.remaining).toBe(0);
    expect(t.queue.items()).toEqual([]);
    expect(t.isRecording()).toBe(false);
    expect(reasons).toEqual(['cohort']);
    // Nothing more is queued for it.
    t.recordItemUnderstood('pv');
    expect(t.queue.items()).toEqual([]);
  });

  it('the Supabase transport treats register_lab_session = false as a refused class code', async () => {
    const { createSupabaseTransport } = await import('./transports');
    const real = globalThis.fetch;
    globalThis.fetch = (async () => new Response('false', { status: 200 })) as typeof fetch;
    try {
      const tr = createSupabaseTransport('https://x.supabase.co', 'anon');
      const session: QueueItem = { kind: 'session', payload: { id: 'a', ageBand: '25+', gender: null, cohort: 'BGD-0000', learnerNo: null, appVersion: 't' } };
      await expect(tr.send(session)).rejects.toMatchObject({ code: 'cohort', retryable: false });
      expect(await tr.checkCohort!('BGD-0000')).toBe(false);
      globalThis.fetch = (async () => new Response('true', { status: 200 })) as typeof fetch;
      await tr.send(session);
      expect(await tr.checkCohort!('BGD-24A7')).toBe(true);
    } finally {
      globalThis.fetch = real;
    }
  });
});

describe('end session / next learner (14/12/2026)', () => {
  const make = (transport: LabTransport | null, online = true) => {
    let n = 0;
    const storage = memoryStorage();
    const t = createTelemetry({
      mode: 'mock', storage, tabStorage: memoryStorage(), transport,
      appVersion: 'test', newId: () => `id-${++n}`, schedule: () => null, isOnline: () => online,
    });
    return { t, storage };
  };

  it('online: sends what is waiting, then stops recording', async () => {
    const tr = createMemoryTransport(false);
    const { t } = make(tr);
    t.startSession({ cohort: null, ageBand: '25+', consented: true });
    t.recordItemUnderstood('lfp');
    const r = await t.endSession();
    expect(r).toEqual({ sent: 2, remaining: 0 });
    expect(kinds(tr.sent)).toEqual(['session', 'item']);
    expect(t.isRecording()).toBe(false);
    // Nothing more is recorded for the ended learner.
    t.recordItemUnderstood('pv');
    t.recordQuiz({ phase: 'pre', score: 3, total: 8 });
    expect(t.queue.items()).toEqual([]);
  });

  it('offline: keeps only the pseudonymous on-device queue, detached from the ended session; it is sent later', async () => {
    const tr = createMemoryTransport(false);
    tr.offline = true;
    const { t, storage } = make(tr, false);
    t.startSession({ ...klass, learnerNo: 5 });
    t.recordQuiz({ phase: 'pre', score: 2, total: 8 });
    const r = await t.endSession();
    expect(r).toEqual({ sent: 0, remaining: 2 });
    expect(t.isRecording()).toBe(false);
    // The next learner with the same answers gets a NEW session; the old results are not touched.
    t.startSession({ ...klass, learnerNo: 5 });
    t.recordQuiz({ phase: 'pre', score: 7, total: 8 });
    const items = t.queue.items();
    expect(items.filter((i) => i.kind === 'session').map((i) => (i.payload as LabSession).id)).toEqual(['id-1', 'id-2']);
    expect(items.filter((i) => i.kind === 'quiz').map((i) => (i.payload as { sessionId: string }).sessionId)).toEqual(['id-1', 'id-2']);
    expect(storage.getItem('solarmind.lab.telemetryQueue.v1')).not.toBeNull();
    // Back online: both learners' results are sent.
    tr.offline = false;
    expect(await t.flush()).toEqual({ sent: 4, dropped: 0, remaining: 0 });
  });

  it('does not wait forever for a slow server', async () => {
    const slow: LabTransport = { send: () => new Promise(() => {}) };
    const { t } = make(slow);
    t.startSession({ cohort: null, ageBand: '25+', consented: true });
    const r = await t.endSession({ timeoutMs: 20 });
    expect(r.remaining).toBe(1);
    expect(t.isRecording()).toBe(false);
  });

  it('with recording off, it just ends', async () => {
    const { t } = make(null);
    expect(await t.endSession()).toEqual({ sent: 0, remaining: 0 });
  });
});
