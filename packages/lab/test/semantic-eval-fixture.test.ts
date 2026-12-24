/**
 * The semantic-retrieval evaluation set (test/fixtures/semantic-eval.json) must stay in step with the
 * tutor's passages: every expected id exists in both languages, every item and scenario is covered,
 * and the counts stay above the agreed minimums (150 in-domain, 40 off-topic).
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it, vi } from 'vitest';

interface Case { id: string; lang: 'ar' | 'en'; style: string; q: string; expect: string[] }
const cases: Case[] = JSON.parse(readFileSync(resolve(__dirname, 'fixtures/semantic-eval.json'), 'utf8'));
const STYLES = ['fusha', 'iraqi', 'typo', 'english', 'mixed'];

let arIds: Set<string>;
let enIds: Set<string>;
let itemIds: string[];
let scenarioIds: string[];
beforeAll(async () => {
  const ar = await import('../src/tutor/kb');
  const { C } = await import('../src/content');
  arIds = new Set(ar.passages().map((p) => p.id));
  itemIds = Object.keys(C.items);
  scenarioIds = Object.keys(C.scenarios);
  vi.resetModules();
  vi.stubGlobal('location', { search: '?lang=en' });
  const en = await import('../src/tutor/kb');
  enIds = new Set(en.passages().map((p) => p.id));
  vi.unstubAllGlobals();
});

describe('semantic-eval fixture', () => {
  it('has well-formed, unique cases', () => {
    expect(new Set(cases.map((c) => c.id)).size).toBe(cases.length);
    for (const c of cases) {
      expect(['ar', 'en']).toContain(c.lang);
      expect(STYLES).toContain(c.style);
      expect(c.q.trim().length).toBeGreaterThan(0);
      expect(Array.isArray(c.expect)).toBe(true);
    }
  });

  it('meets the minimum counts', () => {
    expect(cases.filter((c) => c.expect.length > 0).length).toBeGreaterThanOrEqual(150);
    expect(cases.filter((c) => c.expect.length === 0).length).toBeGreaterThanOrEqual(40);
  });

  it('every expected id is a real passage in both languages', () => {
    const missing = cases.flatMap((c) => c.expect.filter((id) => !arIds.has(id) || !enIds.has(id)).map((id) => `${c.id}:${id}`));
    expect(missing).toEqual([]);
  });

  it('covers every item and every scenario', () => {
    const hit = new Set(cases.flatMap((c) => c.expect));
    const uncovered = [
      ...itemIds.filter((i) => ![...hit].some((id) => id === `item:${i}` || id.startsWith(`item:${i}:`))),
      ...scenarioIds.filter((s) => ![...hit].some((id) => id === `scn:${s}` || id.startsWith(`scn:${s}:`))),
    ];
    expect(itemIds.length).toBe(26);
    expect(scenarioIds.length).toBe(5);
    expect(uncovered).toEqual([]);
  });

  it('never uses the word the project avoids', () => {
    expect(cases.some((c) => c.q.includes('نائبة'))).toBe(false);
  });
});

/**
 * 16/12/2026: the fresh Iraqi-dialect set (test/fixtures/semantic-eval-dialect-fresh.json) is held out: written before
 * any result was seen, never used for tuning, reported once per change (npm run eval:semantic -- --fresh). Its SHA-256
 * is pinned here so an edit cannot go unnoticed; a new held-out set gets a new file, not an edit of this one.
 */
describe('fresh dialect set (frozen)', () => {
  const FRESH = resolve(__dirname, 'fixtures/semantic-eval-dialect-fresh.json');
  const FROZEN_SHA256 = '995c3d3327cb032f01748521d3e52a44d73fee0f3e9a758ef6f3d004ea5b8e8c';
  const fresh = JSON.parse(readFileSync(FRESH, 'utf8')) as { cases: (Case & { region: string; tags: string[] })[] };

  it('is unchanged since it was frozen', async () => {
    const { createHash } = await import('node:crypto');
    expect(createHash('sha256').update(readFileSync(FRESH)).digest('hex')).toBe(FROZEN_SHA256);
  });

  it('has about 80 in-domain and 15 off-topic dialect questions from the three regions', () => {
    const inD = fresh.cases.filter((c) => c.expect.length);
    expect(inD.length).toBeGreaterThanOrEqual(80);
    expect(fresh.cases.filter((c) => !c.expect.length).length).toBeGreaterThanOrEqual(15);
    expect(new Set(fresh.cases.map((c) => c.id)).size).toBe(fresh.cases.length);
    for (const c of fresh.cases) {
      expect(c.lang).toBe('ar');
      expect(c.style).toBe('iraqi');
      expect(['baghdad', 'erbil', 'anbar']).toContain(c.region);
    }
    for (const r of ['baghdad', 'erbil', 'anbar']) expect(inD.filter((c) => c.region === r).length).toBeGreaterThanOrEqual(15);
  });

  it('every expected id is a real passage', () => {
    expect(fresh.cases.flatMap((c) => c.expect.filter((id) => !arIds.has(id)).map((id) => `${c.id}:${id}`))).toEqual([]);
  });

  it('shares only the one known question with the tuning fixture (fd-064 = in-122, found after freezing; reported)', () => {
    const tuning = new Set(cases.map((c) => c.q));
    expect(fresh.cases.filter((c) => tuning.has(c.q)).map((c) => c.id)).toEqual(['fd-064']);
  });
});

/**
 * 23/12/2026: held-out set for the example questions (content/<lang>/asks.ts), written by someone who saw only the
 * passages, used once for the before/after comparison and never for tuning. Frozen like the set above.
 */
describe('held-out set of 23/12/2026 (frozen) and the example questions', () => {
  const FILE = resolve(__dirname, 'fixtures/semantic-eval-heldout-2026-12-23.json');
  const FILE_EN = resolve(__dirname, 'fixtures/semantic-eval-heldout-en-2026-12-23b.json');
  const FILE_AR = resolve(__dirname, 'fixtures/semantic-eval-heldout-ar-2026-12-24.json');
  const held = [FILE, FILE_EN, FILE_AR].flatMap((f) => JSON.parse(readFileSync(f, 'utf8')) as Case[]);

  it('is unchanged since it was frozen', async () => {
    const { createHash } = await import('node:crypto');
    expect(createHash('sha256').update(readFileSync(FILE)).digest('hex')).toBe('ae88e46d3a0c90f2512736fa905e9dc648abf4a53dc90b01aa681d63818cf2c1');
    expect(createHash('sha256').update(readFileSync(FILE_EN)).digest('hex')).toBe('c9c06f76d4aeff0909853a715ac1774b307aa17d2dcf7fa4b9e4cd8aa5519e57');
    expect(createHash('sha256').update(readFileSync(FILE_AR)).digest('hex')).toBe('ebc40a8a81abb0c39b95748455b3b457d32fc320b7681aca32c25f88540f6589');
  });

  it('has unique cases whose expected ids are real passages', () => {
    expect(new Set(held.map((c) => c.id)).size).toBe(held.length);
    expect(held.flatMap((c) => c.expect.filter((id) => !arIds.has(id) || !enIds.has(id)))).toEqual([]);
  });

  it('every example question belongs to a real passage, in both languages, and copies no evaluation question', async () => {
    const { CONTENT } = await import('../src/content');
    const fresh = JSON.parse(readFileSync(resolve(__dirname, 'fixtures/semantic-eval-dialect-fresh.json'), 'utf8')) as { cases: Case[] };
    const evalQs = new Set([...cases, ...fresh.cases, ...held].map((c) => c.q));
    expect(Object.keys(CONTENT.ar.asks).sort()).toEqual(Object.keys(CONTENT.en.asks).sort());
    for (const lang of ['ar', 'en'] as const) {
      const ids = lang === 'ar' ? arIds : enIds;
      for (const [id, qs] of Object.entries(CONTENT[lang].asks)) {
        expect(ids.has(id), id).toBe(true);
        for (const q of qs.split('|')) {
          expect(q.trim(), id).toBe(q);
          expect(q.length, id).toBeGreaterThan(5);
          expect(evalQs.has(q), q).toBe(false);
        }
      }
      // Every card row and scenario passage has examples (item overviews do not need them).
      expect([...ids].filter((id) => !/^item:[^:]+$/.test(id) && !CONTENT[lang].asks[id])).toEqual([]);
    }
  });
});
