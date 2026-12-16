/**
 * "Delete my data" (14/12/2026): erase token and hash, what reaches the offline queue and the server, and every
 * answer of eraseMyData() with the mock transport (backend: migration 20261218000000_erase_session.sql).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createTelemetry, ERASE_WINDOW_MS, type StartOptions } from './core';
import { base64url, eraseHashOf, newEraseToken, validEraseHash, type CryptoLike } from './erase';
import { memoryStorage } from './storage';
import { createMemoryTransport, createSupabaseTransport, rpcCall } from './transports';
import { TransportError, type LabSession, type LabTransport, type QueueItem } from './types';

const TOKEN = 'A'.repeat(20) + '_-' + 'z9'.repeat(10) + 'Q'; // 43 base64url characters, like a real token
const adult: StartOptions = { cohort: null, ageBand: '18-24', consented: true };
/** Lets crypto.subtle.digest finish (the erase hash is computed asynchronously). */
const settle = () => new Promise((r) => setTimeout(r, 5));
const sessionOf = (items: QueueItem[]) => items.find((i) => i.kind === 'session')?.payload as LabSession | undefined;

function setup(o: { token?: string | null; transport?: LabTransport & Partial<{ offline: boolean }> } = {}) {
  let n = 0;
  const storage = memoryStorage();
  const mock = createMemoryTransport(false);
  const transport = o.transport ?? mock;
  const t = createTelemetry({
    mode: 'mock',
    storage,
    tabStorage: memoryStorage(),
    transport,
    appVersion: 'test',
    newId: () => `00000000-0000-4000-8000-00000000000${++n}`,
    schedule: () => null, // flush by hand
    newEraseToken: () => (o.token === undefined ? TOKEN : o.token),
  });
  return { t, storage, mock };
}

describe('erase token and hash', () => {
  it('token: 32 bytes from getRandomValues, base64url without padding (43 characters)', () => {
    let asked = 0;
    const fake: CryptoLike = {
      getRandomValues: <T extends ArrayBufferView | null>(a: T) => { asked = (a as unknown as Uint8Array).length; (a as unknown as Uint8Array).fill(0xfb); return a; },
      subtle: { digest: async () => new ArrayBuffer(32) },
    };
    const tok = newEraseToken(fake)!;
    expect(asked).toBe(32);
    expect(tok).toHaveLength(43);
    expect(tok).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(tok).toBe(base64url(new Uint8Array(32).fill(0xfb)));
    expect(tok).toContain('-'); // 0xfb → '+' / '/' in plain base64 become '-' / '_'
  });

  it('real Web Crypto: different every time and accepted by the server rule', () => {
    const a = newEraseToken()!, b = newEraseToken()!;
    expect(a).not.toBe(b);
    for (const x of [a, b]) expect(x).toMatch(/^[A-Za-z0-9_-]{32,128}$/);
  });

  it('no Web Crypto (or no crypto.subtle): no token at all, never a Math.random fallback', () => {
    expect(newEraseToken(null)).toBeNull();
    expect(newEraseToken({ getRandomValues: (a) => a })).toBeNull();
  });

  it('hash: lowercase hex SHA-256 of the UTF-8 token', async () => {
    expect(await eraseHashOf('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    const h = await eraseHashOf(TOKEN);
    expect(validEraseHash(h)).toBe(true);
    expect(await eraseHashOf('abc', null)).toBeNull();
    expect(await eraseHashOf('abc', { getRandomValues: (a) => a, subtle: { digest: async () => { throw new Error('blocked'); } } })).toBeNull();
  });
});

describe('what is queued and sent', () => {
  it('only the hash enters the queue (never the token), and register_lab_session_v2 sends it', async () => {
    const { t, storage } = setup();
    t.startSession(adult);
    t.recordItemUnderstood('spd');
    await settle();
    const s = sessionOf(t.queue.items())!;
    expect(s.eraseHash).toBe(await eraseHashOf(TOKEN));
    const raw = storage.getItem('solarmind.lab.telemetryQueue.v1')!;
    expect(raw).not.toContain(TOKEN);
    const call = rpcCall(t.queue.items()[0]!);
    expect(call.fn).toBe('register_lab_session_v2');
    expect(call.args.p_erase_hash).toBe(s.eraseHash);
    expect(JSON.stringify(call)).not.toContain(TOKEN);
  });

  it('a flush right after the start waits for the hash, so the session is never sent without it', async () => {
    const { t, mock } = setup();
    t.startSession(adult);
    await t.flush(); // no settle() first
    const sent = mock.sent[0];
    expect(sent?.kind).toBe('session');
    expect(validEraseHash((sent!.payload as LabSession).eraseHash)).toBe(true);
  });

  it('an older queued session (no hash) is sent with p_erase_hash null', () => {
    const old: QueueItem = { kind: 'session', payload: { id: 'x', ageBand: '25+', gender: null, cohort: null, learnerNo: null, appVersion: 'old' } };
    expect(rpcCall(old).args.p_erase_hash).toBeNull();
    const bad: QueueItem = { kind: 'session', payload: { ...(old.payload as LabSession), eraseHash: 'NOT-HEX' } };
    expect(rpcCall(bad).args.p_erase_hash).toBeNull();
  });

  it('without Web Crypto the session is still recorded, with no hash', async () => {
    const { t, mock } = setup({ token: null });
    t.startSession(adult);
    await t.flush();
    expect(sessionOf(mock.sent)!.eraseHash).toBeUndefined();
  });
});

describe('eraseMyData()', () => {
  it('never sent: removed on this device only ("local"), recording stops, nothing reaches the server', async () => {
    const { t, mock } = setup();
    t.startSession(adult);
    t.recordItemUnderstood('spd');
    t.recordScenario({ id: 's1', solvedFirstTry: true, hints: 0, seconds: 30 });
    expect(await t.eraseMyData()).toEqual({ status: 'local' });
    expect(t.queue.size).toBe(0);
    expect(t.isRecording()).toBe(false);
    expect(t.canErase()).toBe(false);
    await t.flush();
    expect(mock.sent).toHaveLength(0);
  });

  it('sent: the server deletes the session and all its results and returns the count', async () => {
    const { t, mock } = setup();
    t.startSession(adult);
    t.recordItemUnderstood('spd');
    t.recordItemUnderstood('mc4');
    await t.flush();
    expect(mock.sent).toHaveLength(3);
    t.recordScenario({ id: 's1', solvedFirstTry: true, hints: 0, seconds: 30 }); // still waiting on the device
    expect(await t.eraseMyData()).toEqual({ status: 'erased', rows: 3 });
    expect(mock.sent).toHaveLength(0);
    expect(t.queue.size).toBe(0);
    expect(t.isRecording()).toBe(false);
    expect(t.canErase()).toBe(false);
    expect(await mock.eraseSession!('00000000-0000-4000-8000-000000000001', TOKEN)).toBe(0); // already gone
  });

  it('a wrong token deletes nothing (the mock answers like the server: 0)', async () => {
    const { t, mock } = setup();
    t.startSession(adult);
    await t.flush();
    expect(await mock.eraseSession!('00000000-0000-4000-8000-000000000001', 'B'.repeat(43))).toBe(0);
    expect(mock.sent).toHaveLength(1);
  });

  it('still works after the session ended (same page), but not after a new session started', async () => {
    const a = setup();
    a.t.startSession(adult);
    await a.t.endSession();
    expect(a.mock.sent).toHaveLength(1);
    expect(a.t.canErase()).toBe(true);
    expect(await a.t.eraseMyData()).toEqual({ status: 'erased', rows: 1 });

    const b = setup();
    b.t.startSession(adult);
    await b.t.endSession();
    b.t.startSession({ ...adult, ageBand: '25+' }); // next learner
    await b.t.flush();
    expect(await b.t.eraseMyData()).toEqual({ status: 'erased', rows: 1 });
    expect(b.mock.sent.map((i) => (i.payload as LabSession).ageBand)).toEqual(['18-24']); // the first learner's data is untouched

    const c = setup();
    c.t.startSession(adult);
    await c.t.endSession();
    c.t.forgetErasable(); // next learner entered without recording
    expect(await c.t.eraseMyData()).toEqual({ status: 'unavailable' });
    expect(c.mock.sent).toHaveLength(1);
  });

  it('offline: "retry", the token is kept, and a later try succeeds', async () => {
    const { t, mock } = setup();
    t.startSession(adult);
    await t.flush();
    mock.offline = true;
    expect(await t.eraseMyData()).toEqual({ status: 'retry' });
    expect(t.canErase()).toBe(true);
    expect(t.isRecording()).toBe(false);
    mock.offline = false;
    expect(await t.eraseMyData()).toEqual({ status: 'erased', rows: 1 });
  });

  it('server busy (54000, too many failed attempts): "retry"', async () => {
    const mock = createMemoryTransport(false);
    const busy: LabTransport = {
      send: (i) => mock.send(i),
      eraseSession: async () => { throw new TransportError('erase_session: HTTP 400 54000', false, '54000'); },
    };
    const { t } = setup({ transport: busy });
    t.startSession(adult);
    await t.flush();
    expect(await t.eraseMyData()).toEqual({ status: 'retry' });
  });

  it('no token (no Web Crypto) after the session was sent: "unavailable" (manual route); unsent: still "local"', async () => {
    const a = setup({ token: null });
    a.t.startSession(adult);
    await a.t.flush();
    expect(await a.t.eraseMyData()).toEqual({ status: 'unavailable' });
    const b = setup({ token: null });
    b.t.startSession(adult);
    expect(await b.t.eraseMyData()).toEqual({ status: 'local' });
  });

  it('a session the server refused is erased locally (nothing of it is stored there)', async () => {
    const mock = createMemoryTransport(false, ['BGD-24A7']);
    const { t } = setup({ transport: mock });
    t.startSession({ cohort: 'XXX-9999', ageBand: '15-17', consented: true });
    await t.flush();
    expect(await t.eraseMyData()).toEqual({ status: 'local' });
  });

  it('nothing found on the server: "none"', async () => {
    const mock = createMemoryTransport(false);
    const empty: LabTransport = { send: (i) => mock.send(i), eraseSession: async () => 0 };
    const { t } = setup({ transport: empty });
    t.startSession(adult);
    await t.flush();
    expect(await t.eraseMyData()).toEqual({ status: 'none' });
  });

  it('no session on this page: "unavailable"', async () => {
    expect(await setup().t.eraseMyData()).toEqual({ status: 'unavailable' });
  });
});

describe('Supabase transport', () => {
  const real = globalThis.fetch;
  afterEach(() => { globalThis.fetch = real; });

  it('erase_session gets the session id and the token, and the count comes back', async () => {
    const calls: { url: string; body: unknown }[] = [];
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      calls.push({ url, body: JSON.parse(String(init.body)) });
      return new Response('4', { status: 200 });
    }) as typeof fetch;
    const tr = createSupabaseTransport('https://x.supabase.co/', 'anon');
    expect(await tr.eraseSession!('id-1', TOKEN)).toBe(4);
    expect(calls[0]).toEqual({ url: 'https://x.supabase.co/rest/v1/rpc/erase_session', body: { p_session: 'id-1', p_secret: TOKEN } });
  });

  it('rate limit 54000 is reported with its code', async () => {
    globalThis.fetch = (async () => new Response(JSON.stringify({ code: '54000' }), { status: 400 })) as typeof fetch;
    const tr = createSupabaseTransport('https://x.supabase.co', 'anon');
    await expect(tr.eraseSession!('id-1', TOKEN)).rejects.toMatchObject({ code: '54000' });
  });

  it('a database without the new migration (PGRST202): registers with register_lab_session, without the hash', async () => {
    const fns: string[] = [];
    let lastBody: Record<string, unknown> = {};
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      const fn = url.split('/').pop()!;
      fns.push(fn);
      lastBody = JSON.parse(String(init.body));
      if (fn === 'register_lab_session_v2') return new Response(JSON.stringify({ code: 'PGRST202' }), { status: 404 });
      return new Response('true', { status: 200 });
    }) as typeof fetch;
    const tr = createSupabaseTransport('https://x.supabase.co', 'anon');
    await tr.send({ kind: 'session', payload: { id: 'id-1', ageBand: '25+', gender: null, cohort: null, learnerNo: null, appVersion: 't', eraseHash: 'a'.repeat(64) } });
    expect(fns).toEqual(['register_lab_session_v2', 'register_lab_session']);
    expect(lastBody).not.toHaveProperty('p_erase_hash');
  });
});

describe('2-minute window after the session ended (14/12/2026)', () => {
  /** An injectable clock and a hand-run timer, so the window is tested without waiting. */
  function clocked() {
    let clock = 1_000_000;
    const timers: { fn: () => void; ms: number }[] = [];
    let n = 0;
    const mock = createMemoryTransport(false);
    const t = createTelemetry({
      mode: 'mock', storage: memoryStorage(), tabStorage: memoryStorage(), transport: mock, appVersion: 'test',
      newId: () => `00000000-0000-4000-8000-00000000000${++n}`, schedule: () => null, newEraseToken: () => TOKEN,
      now: () => clock, eraseTimer: (fn, ms) => { timers.push({ fn, ms }); return null; },
    });
    return { t, mock, timers, advance: (ms: number) => { clock += ms; } };
  }

  it('the window is 2 minutes', () => expect(ERASE_WINDOW_MS).toBe(120_000));

  it('the running session can always be erased (in-session badge), however long it runs', async () => {
    const { t, timers, advance } = clocked();
    t.startSession(adult);
    advance(60 * 60 * 1000);
    expect(t.canErase()).toBe(true);
    expect(t.eraseWindowLeft()).toBeNull();
    expect(timers).toHaveLength(0);
  });

  it('after the session ended: available for 2 minutes, then forgotten (lazy check, the clock)', async () => {
    const { t, advance } = clocked();
    t.startSession(adult);
    await t.flush();
    await t.endSession();
    expect(t.canErase()).toBe(true);
    expect(t.eraseWindowLeft()).toBe(ERASE_WINDOW_MS);
    advance(ERASE_WINDOW_MS - 1);
    expect(t.canErase()).toBe(true);
    expect(t.eraseWindowLeft()).toBe(1);
    advance(1);
    expect(t.canErase()).toBe(false);
    expect(t.eraseWindowLeft()).toBeNull();
    expect(await t.eraseMyData()).toEqual({ status: 'unavailable' });
  });

  it('the timer forgets the token by itself when the window closes (memory only)', async () => {
    const { t, timers } = clocked();
    t.startSession(adult);
    await t.endSession();
    expect(timers).toHaveLength(1);
    expect(timers[0]!.ms).toBe(ERASE_WINDOW_MS);
    timers[0]!.fn();
    expect(t.canErase()).toBe(false);
  });

  it('erasing inside the window still works; "retry" keeps the token only until the window closes', async () => {
    const { t, mock, advance } = clocked();
    t.startSession(adult);
    await t.flush();
    await t.endSession();
    mock.offline = true;
    advance(30_000);
    expect(await t.eraseMyData()).toEqual({ status: 'retry' });
    expect(t.canErase()).toBe(true);
    mock.offline = false;
    advance(ERASE_WINDOW_MS);
    expect(t.canErase()).toBe(false);
    expect(await t.eraseMyData()).toEqual({ status: 'unavailable' });
    expect(mock.sent).toHaveLength(1); // still on the server: the manual route in docs/PRIVACY.md section 7
  });

  it('a stale timer of an earlier session never forgets a newer session', async () => {
    const { t, timers } = clocked();
    t.startSession(adult);
    await t.endSession();
    t.startSession({ ...adult, ageBand: '25+' });
    timers[0]!.fn();
    expect(t.canErase()).toBe(true);
  });
});
