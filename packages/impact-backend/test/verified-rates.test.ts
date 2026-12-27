/**
 * Seventh migration (20261217000000_verified_rates.sql): the rates in the
 * public totals (female %, first-try %, quiz averages and gain, item-check %)
 * also come in verified-only form, inside `verified`.
 * Runs every migration on PostgreSQL (PGlite, in-process), as an anonymous
 * website visitor (`anon`) would call the API.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const migration = (name: string) =>
  readFileSync(fileURLToPath(new URL(`../supabase/migrations/${name}`, import.meta.url)), 'utf8');

const ALL = [
  '20261128000000_impact_stats.sql',
  '20261212000000_lab_training_stats.sql',
  '20261213000000_hardening.sql',
  '20261214000000_withdrawal_and_lockout.sql',
  '20261215000000_cohort_name_guard.sql',
  '20261216000000_stats_integrity.sql',
  '20261217000000_verified_rates.sql',
].map(migration);

const SUPABASE_DEFAULTS = `
  create role anon nologin; create role authenticated nologin;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
`;

type Band = '15-17' | '18-24' | '25+';
type Gender = 'female' | 'male' | null;

interface Quiz {
  preCount: number | null;
  postCount: number | null;
  preAvgPct: number | null;
  postAvgPct: number | null;
  pairedCount: number | null;
  gainPct: number | null;
}
interface ItemChecks { answered: number | null; firstTryPct: number | null }

interface LabStats {
  trainees: number;
  verifiedTrainees: number;
  genderReported: number;
  femalePct: number | null;
  firstTryPct: number | null;
  quiz: Quiz;
  itemChecks: ItemChecks;
  verified: {
    trainees: number;
    byAgeBand: Record<Band, number | null>;
    scenariosSolved: number;
    itemsUnderstood: number | null;
    genderReported: number;
    femalePct: number | null;
    firstTryPct: number | null;
    quiz: Quiz;
    itemChecks: ItemChecks;
  };
  [key: string]: unknown;
}

let db: PGlite;

async function asRole<T = Record<string, unknown>>(role: 'anon' | 'authenticated', sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec(`set role ${role}`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec('reset role');
  }
}
const asAnon = <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => asRole<T>('anon', sql, params);

async function register(band: Band, gender: Gender, cohort: string | null = null, learnerNo: number | null = null): Promise<string> {
  const id = randomUUID();
  await asAnon('select register_lab_session($1, $2, $3, $4, $5, $6, $7)', [id, band, gender, cohort, 'lab-0.1.0', 'ar', learnerNo]);
  return id;
}
const scenario = (id: string, sc: string, firstTry: boolean) =>
  asAnon('select record_scenario($1, $2, $3, $4, $5)', [id, sc, firstTry, firstTry ? 0 : 2, 120]);
const quiz = (id: string, phase: 'pre' | 'post', score: number) =>
  asAnon('select record_quiz($1, $2, $3, $4)', [id, phase, score, 8]);
const check = (id: string, itemId: string, correct: boolean) =>
  asAnon('select record_item($1, $2, $3)', [id, itemId, correct]);

async function stats(): Promise<LabStats> {
  return (await asAnon<{ get_public_stats_v2: LabStats }>('select get_public_stats_v2()'))[0]!.get_public_stats_v2;
}

async function migrated(): Promise<PGlite> {
  const fresh = new PGlite();
  await fresh.exec(SUPABASE_DEFAULTS);
  for (const m of ALL) await fresh.exec(m);
  await fresh.exec(`insert into cohorts (code, name) values ('BGD-24A7', 'Baghdad class A'), ('BSR-0001', 'Basra class 1')`);
  await fresh.exec(`insert into cohorts (code, name, is_test) values ('TST-0001', 'Dry run', true)`);
  return fresh;
}

/**
 * Applying the migrations is the slow part (PGlite is PostgreSQL compiled to
 * WebAssembly). Build one migrated template per file, then give every test its
 * own clone of it, so each test starts from an identical, untouched database.
 */
let template: PGlite;

beforeAll(async () => {
  template = await migrated();
});

beforeEach(async () => {
  db = (await template.clone()) as PGlite;
});

afterEach(async () => {
  if (db && !db.closed) await db.close();
});

afterAll(async () => {
  await template?.close();
});

const EMPTY_QUIZ = { preCount: null, postCount: null, preAvgPct: null, postAvgPct: null, pairedCount: null, gainPct: null };

describe('verified-only rates', () => {
  it('starts empty, with every earlier verified key kept', async () => {
    const s = await stats();
    expect(s.verified).toEqual({
      trainees: 0,
      byAgeBand: { '15-17': 0, '18-24': 0, '25+': 0 },
      scenariosSolved: 0,
      itemsUnderstood: 0,
      genderReported: 0,
      femalePct: null,
      firstTryPct: null,
      quiz: EMPTY_QUIZ,
      itemChecks: { answered: 0, firstTryPct: null },
    });
  });

  it('a flood of self-registered sessions moves the all-session rates but never the verified ones', async () => {
    // Six adult learners in a class: 4 female, 2 male.
    const genders: Gender[] = ['female', 'female', 'female', 'female', 'male', 'male'];
    for (let i = 0; i < 6; i++) {
      const id = await register('18-24', genders[i]!, 'BGD-24A7', i + 1);
      await scenario(id, 's1', i < 3); // 3 of 6 on the first try
      await quiz(id, 'pre', 2); // 25%
      await quiz(id, 'post', 6); // 75%
      await check(id, 'hybrid', i < 3); // 3 of 6 right
    }
    // Five under-18s in a class. The client sends a gender; the server never stores it.
    for (let i = 0; i < 5; i++) await register('15-17', 'female', 'BSR-0001', i + 1);

    const before = await stats();
    expect(before.verified).toMatchObject({
      trainees: 11,
      genderReported: 6,
      femalePct: 66.7,
      firstTryPct: 50,
      quiz: { preCount: 6, postCount: 6, preAvgPct: 25, postAvgPct: 75, pairedCount: 6, gainPct: 50 },
      itemChecks: { answered: 6, firstTryPct: 50 },
    });
    // With only class sessions, both views agree.
    expect(before.femalePct).toBe(before.verified.femalePct);
    expect(before.firstTryPct).toBe(before.verified.firstTryPct);
    expect(before.quiz).toEqual(before.verified.quiz);
    expect(before.itemChecks).toEqual(before.verified.itemChecks);

    // A script with the public key: 20 "male" adults without a class code, perfect at everything.
    for (let i = 0; i < 20; i++) {
      const id = await register('25+', 'male');
      await scenario(id, 's2', true);
      await quiz(id, 'pre', 8);
      await quiz(id, 'post', 8);
      await check(id, 'junk-item', true);
    }
    const after = await stats();
    expect(after.verified).toEqual(before.verified);
    // The old, all-session figures moved (kept for compatibility only).
    expect(after.genderReported).toBe(26);
    expect(after.femalePct).toBe(15.4);
    expect(after.firstTryPct).toBe(88.5);
    expect(after.quiz.preAvgPct).toBe(82.7);
    expect(after.itemChecks.firstTryPct).toBe(88.5);
    // Gain was already class-only (numbered learners).
    expect(after.quiz.gainPct).toBe(50);
    expect(after.quiz.pairedCount).toBe(6);
  });

  it('under-18s never enter the verified gender denominator', async () => {
    for (let i = 0; i < 10; i++) await register('15-17', i % 2 ? 'male' : 'female', 'BGD-24A7', i + 1);
    const s = await stats();
    expect(s.verified.trainees).toBe(10);
    expect(s.verified.genderReported).toBe(0);
    expect(s.verified.femalePct).toBeNull();
  });

  it('test classes are not verified', async () => {
    for (let i = 0; i < 6; i++) {
      const id = await register('18-24', 'female', 'TST-0001', i + 1);
      await scenario(id, 's1', true);
      await check(id, 'pv', true);
    }
    const s = await stats();
    expect(s.verified).toMatchObject({ genderReported: 0, femalePct: null, firstTryPct: null, itemChecks: { answered: 0, firstTryPct: null } });
  });

  it('suppresses verified rates below k = 5 even when the all-session rates are shown', async () => {
    for (let i = 0; i < 4; i++) {
      const id = await register('18-24', 'female', 'BGD-24A7', i + 1);
      await scenario(id, 's1', true);
      await quiz(id, 'pre', 4);
      await quiz(id, 'post', 8);
      await check(id, 'pv', true);
    }
    for (let i = 0; i < 4; i++) {
      const id = await register('25+', 'male');
      await scenario(id, 's1', false);
      await quiz(id, 'pre', 4);
      await quiz(id, 'post', 8);
      await check(id, 'pv', false);
    }
    const s = await stats();
    expect(s.femalePct).toBe(50);
    expect(s.firstTryPct).toBe(50);
    expect(s.quiz.preAvgPct).toBe(50);
    expect(s.itemChecks.firstTryPct).toBe(50);
    expect(s.verified).toMatchObject({
      genderReported: 4,
      femalePct: null,
      firstTryPct: null,
      quiz: EMPTY_QUIZ,
      itemChecks: { answered: null, firstTryPct: null },
    });
  });

  it('a learner who returns in a new class session counts once in the verified quiz', async () => {
    for (let n = 1; n <= 5; n++) {
      const id = await register('15-17', null, 'BGD-24A7', n);
      await quiz(id, 'pre', 2);
      const later = await register('15-17', null, 'BGD-24A7', n);
      await quiz(later, 'post', 8);
    }
    const s = await stats();
    expect(s.verified.quiz).toEqual({ preCount: 5, postCount: 5, preAvgPct: 25, postAvgPct: 100, pairedCount: 5, gainPct: 75 });
  });
});

describe('security settings and grants', () => {
  it('stays SECURITY DEFINER with an empty search_path', async () => {
    const rows = await db.query<{ prosecdef: boolean; proconfig: string[] | null }>(
      `select prosecdef, proconfig from pg_proc where proname = 'get_public_stats_v2'`,
    );
    expect(rows.rows).toEqual([{ prosecdef: true, proconfig: ['search_path=""'] }]);
  });

  it('grants are unchanged: anon and authenticated may call it, PUBLIC may not', async () => {
    for (const role of ['anon', 'authenticated'] as const) {
      expect((await asRole(role, 'select get_public_stats_v2()')).length).toBe(1);
    }
    const priv = await db.query<{ pub: boolean }>(
      `select exists (select 1 from aclexplode(p.proacl) a where a.grantee = 0 and a.privilege_type = 'EXECUTE') as pub
       from pg_proc p where p.proname = 'get_public_stats_v2'`,
    );
    expect(priv.rows).toEqual([{ pub: false }]);
  });

  it('documents the verified rates', async () => {
    const rows = await db.query<{ c: string }>(`select obj_description('public.get_public_stats_v2()'::regprocedure, 'pg_proc') as c`);
    expect(rows.rows[0]!.c).toMatch(/Headline = verifiedTrainees/);
    expect(rows.rows[0]!.c).toMatch(/verified\.\* repeats the main figures AND rates/);
  });
});
