import { describe, expect, it } from 'vitest';
import { OfflineQueue } from '../src/telemetry/queue';
import { memoryStorage } from '../src/telemetry/storage';
import { createMemoryTransport } from '../src/telemetry/transports';
import { loadConsent, newSessionId, normalizeCohortCode, saveConsent } from '../src/telemetry/consent';
import { TransportError, type ImpactTransport, type ResultInfo, type SessionInfo } from '../src/telemetry/types';
import { eraseHashOf, newEraseToken, validEraseHash } from '../src/telemetry/erase';

const session = (id: string, gender: SessionInfo['gender'] = null, cohortCode: string | null = null): SessionInfo => ({
  id,
  locale: 'ar',
  gender,
  cohortCode,
  appVersion: '0.4.0',
});

const result = (sessionId: string, mastery = 80, completed = true): ResultInfo => ({
  sessionId,
  scenarioId: 'generator-overload',
  mastery,
  completed,
  durationS: 300,
  co2AvoidedKg: 1.25,
});

/** A transport that fails while "offline". */
function flakyTransport(inner: ImpactTransport) {
  const state = { offline: false };
  const guard = async <T>(fn: () => Promise<T>) => {
    if (state.offline) throw new TransportError('Failed to fetch', true);
    return fn();
  };
  const transport: ImpactTransport = {
    registerSession: (s) => guard(() => inner.registerSession(s)),
    recordResult: (r) => guard(() => inner.recordResult(r)),
    eraseSession: (id, token) => guard(() => inner.eraseSession(id, token)),
    checkCohort: (c) => guard(() => inner.checkCohort(c)),
    getPublicStats: () => guard(() => inner.getPublicStats()),
  };
  return { transport, state };
}

describe('offline queue', () => {
  it('keeps items while offline and sends them in order when back online', async () => {
    const backend = createMemoryTransport();
    const { transport, state } = flakyTransport(backend);
    const queue = new OfflineQueue(memoryStorage());

    state.offline = true;
    queue.enqueue({ kind: 'session', payload: session('s1') });
    queue.enqueue({ kind: 'result', payload: result('s1') });
    expect(await queue.flush(transport)).toEqual({ sent: 0, dropped: 0, remaining: 2 });

    state.offline = false;
    expect(await queue.flush(transport)).toEqual({ sent: 2, dropped: 0, remaining: 0 });
    const stats = await backend.getPublicStats();
    expect(stats.trainees).toBe(1);
    expect(stats.scenariosCompleted).toBe(1);
  });

  it('persists across page reloads (same storage, new queue instance)', () => {
    const storage = memoryStorage();
    new OfflineQueue(storage).enqueue({ kind: 'session', payload: session('s1') });
    expect(new OfflineQueue(storage).size).toBe(1);
  });

  it('drops items the server rejects as invalid so they cannot block the queue', async () => {
    const backend = createMemoryTransport();
    const queue = new OfflineQueue(memoryStorage());
    queue.enqueue({ kind: 'result', payload: result('never-registered') });
    queue.enqueue({ kind: 'session', payload: session('s2') });
    expect(await queue.flush(backend)).toEqual({ sent: 1, dropped: 1, remaining: 0 });
  });

  it('caps the queue size', () => {
    const queue = new OfflineQueue(memoryStorage(), 'k', 3);
    for (let i = 0; i < 5; i++) queue.enqueue({ kind: 'session', payload: session(`s${i}`) });
    expect(queue.items().map((i) => (i.payload as SessionInfo).id)).toEqual(['s2', 's3', 's4']);
  });

  it('survives corrupted storage', () => {
    const storage = memoryStorage();
    storage.setItem('solarmind.impactQueue.v1', '{not json');
    expect(new OfflineQueue(storage).items()).toEqual([]);
  });
});

describe('memory transport (same rules as the database)', () => {
  it('hides the female percentage below 5 answers and reports it from 5', async () => {
    const t = createMemoryTransport();
    for (const [i, g] of (['female', 'female', 'male', 'male'] as const).entries()) await t.registerSession(session(`s${i}`, g));
    expect((await t.getPublicStats()).femalePct).toBeNull();
    await t.registerSession(session('s9', 'female'));
    expect((await t.getPublicStats()).femalePct).toBe(60);
  });

  it('accepts valid cohort codes and erases a session with its results only with the erase token', async () => {
    const t = createMemoryTransport(['PILOT-01']);
    const token = newEraseToken()!;
    const hash = (await eraseHashOf(token))!;
    expect(await t.registerSession({ ...session('a', null, 'PILOT-01'), eraseHash: hash })).toBe(true);
    expect(await t.registerSession(session('b', null, 'WRONG'))).toBe(false);
    await t.recordResult(result('a'));
    expect((await t.getPublicStats()).verifiedTrainees).toBe(1);
    expect(await t.eraseSession('a', newEraseToken()!)).toBe(0); // wrong token
    expect(await t.eraseSession('a', hash)).toBe(0); // the hash is not the token
    expect(await t.eraseSession('b', token)).toBe(0); // session without a token
    expect(await t.eraseSession('a', token)).toBe(2); // 1 session + 1 result
    const stats = await t.getPublicStats();
    expect(stats.trainees).toBe(1);
    expect(stats.scenariosCompleted).toBe(0);
    expect(await t.eraseSession('a', token)).toBe(0);
  });
});

describe('erase token (same approach as the lab)', () => {
  it('makes a 32-byte base64url token and sends only its SHA-256 hex', async () => {
    const token = newEraseToken()!;
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(newEraseToken()).not.toBe(token);
    const hash = await eraseHashOf(token);
    expect(validEraseHash(hash)).toBe(true);
    expect(hash).not.toContain(token);
  });

  it('has no Math.random fallback: no Web Crypto means no token and no hash', async () => {
    expect(newEraseToken(null)).toBeNull();
    expect(newEraseToken({ getRandomValues: crypto.getRandomValues.bind(crypto) })).toBeNull(); // no subtle.digest
    expect(await eraseHashOf('x'.repeat(43), null)).toBeNull();
  });

  it('the queued session holds the hash, never the token', () => {
    const storage = memoryStorage();
    const token = 'A'.repeat(43);
    new OfflineQueue(storage).enqueue({ kind: 'session', payload: { ...session('s1'), eraseHash: 'a'.repeat(64) } });
    const raw = storage.getItem('solarmind.impactQueue.v1')!;
    expect(raw).toContain('a'.repeat(64));
    expect(raw).not.toContain(token);
  });
});

describe('consent and identifiers', () => {
  it('generates random, distinct UUIDs', () => {
    const a = newSessionId();
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(newSessionId()).not.toBe(a);
  });

  it('normalises cohort codes to the database format', () => {
    expect(normalizeCohortCode('  pilot-baghdad-01 ')).toBe('PILOT-BAGHDAD-01');
    expect(normalizeCohortCode('ab')).toBeNull();
    expect(normalizeCohortCode('bad code!')).toBeNull();
  });

  it('round-trips the consent record and ignores invalid data', () => {
    const storage = memoryStorage();
    expect(loadConsent(storage)).toBeNull();
    saveConsent(storage, { choice: 'share', sessionId: 'x', gender: 'female', cohortCode: null, decidedAt: 'now' });
    expect(loadConsent(storage)?.gender).toBe('female');
    storage.setItem('solarmind.consent.v1', '{"choice":"maybe"}');
    expect(loadConsent(storage)).toBeNull();
  });
});
