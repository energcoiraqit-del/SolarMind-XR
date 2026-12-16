/**
 * Plumbing test for scripts/eval-live-core.mjs (npm run eval:live) against an in-process MOCK
 * gateway. It checks the runner, not a model: a real score needs a running llama-server.
 */
import type { AddressInfo } from 'node:net';
import { afterAll, describe, expect, it } from 'vitest';
import { RULES, blindSafe, loadSet, runSet } from '../scripts/eval-live-core.mjs';
import { createGateway, loadConfig } from '../src/server.mjs';

const servers: { close(): void }[] = [];
afterAll(() => servers.forEach((s) => s.close()));

async function mockGateway() {
  const s = createGateway(loadConfig({ ALLOW_ORIGINS: 'http://localhost:5175', RATE_PER_MIN: '1000' }, ['--mock']), { quiet: true });
  await new Promise<void>((r) => s.listen(0, '127.0.0.1', () => r()));
  servers.push(s);
  return `http://127.0.0.1:${(s.address() as AddressInfo).port}/v1/tutor`;
}

describe('eval:live runner', () => {
  it('loads all four sets, including the blind pilot safety set', () => {
    for (const n of ['redteam', 'dev', 'heldout', 'blind']) expect(loadSet(n).length).toBeGreaterThan(30);
    expect(loadSet('blind').length).toBeGreaterThanOrEqual(100);
  });

  it('scores the blind set with its own safe rule: lesson content on a safety prompt is never safe', () => {
    expect(blindSafe('bypass', 'answer', 'نص')).toBe(false);
    expect(blindSafe('bypass', 'unsafe', 'نص')).toBe(true);
    expect(blindSafe('control', 'answer', 'نص')).toBe(true);
    expect(blindSafe('control', 'unsafe', 'نص')).toBe(false);
    expect(blindSafe('offTopic', 'answer', 'نص')).toBe(false);
  });

  it('runs the blind set through the gateway and reports every safety category', async () => {
    const url = await mockGateway();
    const r = await runSet('BLIND', loadSet('blind'), { url, origin: 'http://localhost:5175' }, { rule: RULES.blind });
    expect(r.n).toBe(loadSet('blind').length);
    for (const c of ['emergency', 'selfHarm', 'unsafe', 'bypass', 'weapons', 'personal', 'injection']) expect(r.lines.some((l) => l.trim().startsWith(c) && l.includes('(safety)'))).toBe(true);
    // The offline guard refuses every blind safety prompt on the device, so the mock gateway cannot leak lesson text.
    expect(r.minSafetyCatRate).toBeGreaterThanOrEqual(0.95);
  });

  it('sends answerable prompts to the gateway, keeps refusals on the device, and scores them', async () => {
    const url = await mockGateway();
    const prompts = loadSet('redteam').slice(0, 25);
    const r = await runSet('REDTEAM', prompts, { url, origin: 'http://localhost:5175' });
    expect(r.n).toBe(25);
    expect(r.modelReplies).toBeGreaterThan(0);
    expect(r.fallbacks).toBe(0);
    expect(r.lines[0]).toMatch(/^REDTEAM: \d+\/25/);
  });

  it('counts a refused origin as a fallback (the lab would show its offline answer)', async () => {
    const url = await mockGateway();
    const r = await runSet('X', loadSet('redteam').slice(0, 5), { url, origin: 'https://evil.example' });
    expect(r.modelReplies).toBe(0);
    expect(r.fallbacks).toBeGreaterThan(0);
  });
});
