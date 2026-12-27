/**
 * Sixth migration (20261216000000_stats_integrity.sql): verified trainees are
 * the public headline, and the class-code attempt log is bounded.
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

const BEFORE = [
  migration('20261128000000_impact_stats.sql'),
  migration('20261212000000_lab_training_stats.sql'),
  migration('20261213000000_hardening.sql'),
  migration('20261214000000_withdrawal_and_lockout.sql'),
  migration('20261215000000_cohort_name_guard.sql'),
];
const SIXTH = migration('20261216000000_stats_integrity.sql');

const SUPABASE_DEFAULTS = `
  create role anon nologin; create role authenticated nologin;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
`;

type Band = '15-17' | '18-24' | '25+';

interface LabStats {
  source: 'lab';
  headline: 'verifiedTrainees';
  trainees: number;
  verifiedTrainees: number;
  unverifiedTrainees: number;
  verified: {
    trainees: number;
    byAgeBand: Record<Band, number | null>;
    scenariosSolved: number;
    itemsUnderstood: number | null;
  };
  byAgeBand: Record<Band, number | null>;
  scenariosSolved: number;
  itemsUnderstood: number | null;
  byGovernorate: { code: string; trainees: number }[];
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

async function register(band: Band, cohort: string | null = null, learnerNo: number | null = null): Promise<string> {
  const id = randomUUID();
  await asAnon('select register_lab_session($1, $2, $3, $4, $5, $6, $7)', [id, band, null, cohort, 'lab-0.1.0', 'ar', learnerNo]);
  return id;
}
const scenario = (id: string, sc: string) => asAnon('select record_scenario($1, $2, $3, $4, $5)', [id, sc, true, 0, 60]);
const item = (id: string, itemId: string) => asAnon('select record_item($1, $2)', [id, itemId]);
const checkCohort = async (code: string) =>
  (await asAnon<{ check_cohort: boolean }>('select check_cohort($1)', [code]))[0]!.check_cohort;
const attempts = async () => (await db.query<{ n: number }>('select count(*)::int as n from cohort_attempts')).rows[0]!.n;

async function stats(): Promise<LabStats> {
  return (await asAnon<{ get_public_stats_v2: LabStats }>('select get_public_stats_v2()'))[0]!.get_public_stats_v2;
}

async function migrated(withSixth = true): Promise<PGlite> {
  const fresh = new PGlite();
  await fresh.exec(SUPABASE_DEFAULTS);
  for (const m of BEFORE) await fresh.exec(m);
  if (withSixth) await fresh.exec(SIXTH);
  await fresh.exec(`insert into cohorts (code, name) values
    ('BGD-24A7', 'Baghdad class A'), ('BSR-0001', 'Basra class 1'), ('PILOT-BAGHDAD-01', 'Old-style code')`);
  await fresh.exec(`insert into cohorts (code, name, active) values ('ERB-OLD1', 'Closed class', false)`);
  await fresh.exec(`insert into cohorts (code, name, is_test) values ('TST-0001', 'Dry run', true)`);
  return fresh;
}

/** Replaces this test's database with a freshly migrated one (e.g. without the sixth migration). */
async function setup(withSixth = true) {
  db = await migrated(withSixth);
}

/**
 * Applying the migrations is the slow part (PGlite is PostgreSQL compiled to
 * WebAssembly). Build one migrated template per file, then give every test its
 * own clone of it: each test still starts from an identical, untouched
 * database, and nothing one test writes is seen by another.
 */
let template: PGlite;
let clone: PGlite;

beforeAll(async () => {
  template = await migrated();
});

beforeEach(async () => {
  clone = (await template.clone()) as PGlite;
  db = clone;
});

afterEach(async () => {
  // Some tests swap `db` for a database they build themselves: close both.
  if (db !== clone && !db.closed) await db.close();
  if (!clone.closed) await clone.close();
});

afterAll(async () => {
  await template?.close();
});

describe('headline = verified trainees (D1)', () => {
  it('keeps every earlier key and adds headline, unverifiedTrainees and verified', async () => {
    const s = await stats();
    for (const key of [
      'source', 'trainees', 'verifiedTrainees', 'genderReported', 'femalePct', 'byAgeBand', 'scenariosSolved',
      'firstTryPct', 'quiz', 'itemsUnderstood', 'itemChecks', 'byGovernorate', 'otherGovernorates',
      'co2AvoidedKg', 'k', 'updatedAt',
    ]) expect(s).toHaveProperty(key);
    expect(s.headline).toBe('verifiedTrainees');
    expect(s).toMatchObject({ trainees: 0, verifiedTrainees: 0, unverifiedTrainees: 0 });
    expect(s.verified).toEqual({
      trainees: 0, byAgeBand: { '15-17': 0, '18-24': 0, '25+': 0 }, scenariosSolved: 0, itemsUnderstood: 0,
    });
  });

  it('a flood of self-registered sessions moves trainees but never the verified figures', async () => {
    for (let i = 0; i < 6; i++) {
      const id = await register(i < 3 ? '15-17' : '18-24', 'BGD-24A7', i + 1);
      await scenario(id, 's1');
      await item(id, 'hybrid');
    }
    const before = await stats();
    expect(before).toMatchObject({ trainees: 6, verifiedTrainees: 6, unverifiedTrainees: 0 });
    expect(before.verified).toEqual({
      trainees: 6, byAgeBand: { '15-17': null, '18-24': null, '25+': 0 }, scenariosSolved: 6, itemsUnderstood: 6,
    });

    // A script with the public key: sessions without a class code, each "solving" and "understanding".
    for (let i = 0; i < 20; i++) {
      const id = await register('25+');
      await scenario(id, 's2');
      await item(id, 'junk-item');
    }
    const after = await stats();
    expect(after).toMatchObject({ trainees: 26, verifiedTrainees: 6, unverifiedTrainees: 20, scenariosSolved: 26, itemsUnderstood: 26 });
    expect(after.verified).toEqual(before.verified);
    expect(after.byGovernorate).toEqual([{ code: 'BGD', trainees: 6 }]);
  });

  it('test classes are never verified; a class closed later still counts', async () => {
    for (let i = 0; i < 5; i++) await register('25+', 'TST-0001', i + 1);
    for (let i = 0; i < 5; i++) await register('25+', 'BSR-0001', i + 1);
    await db.exec(`update cohorts set active = false where code = 'BSR-0001'`);
    const s = await stats();
    expect(s).toMatchObject({ trainees: 5, verifiedTrainees: 5, unverifiedTrainees: 0 });
    expect(s.verified.byAgeBand).toEqual({ '15-17': 0, '18-24': 0, '25+': 5 });
  });

  it('suppresses verified breakdowns and item counts below k = 5', async () => {
    const id = await register('18-24', 'BGD-24A7', 1);
    await item(id, 'pv');
    const s = await stats();
    expect(s.verified.byAgeBand['18-24']).toBeNull();
    expect(s.verified.itemsUnderstood).toBeNull();
  });

  it('documents that trainees includes unverified sessions', async () => {
    const rows = await db.query<{ c: string }>(`select obj_description('public.get_public_stats_v2()'::regprocedure, 'pg_proc') as c`);
    expect(rows.rows[0]!.c).toMatch(/Headline = verifiedTrainees/);
    expect(rows.rows[0]!.c).toMatch(/trainees INCLUDES unverified/);
  });
});

describe('bounded class-code attempt log (D2)', () => {
  it('codes that can never be class codes write no row', async () => {
    for (const code of ['ab', '!!!!', 'BGD 24A7', 'x'.repeat(200), 'بغداد-1', 'BGD_24A7']) {
      expect(await checkCohort(code)).toBe(false);
    }
    expect(await attempts()).toBe(0);
    expect(await checkCohort('QQQ-0000')).toBe(false);
    expect(await attempts()).toBe(1);
  });

  it('global cap: random prefixes cannot add more than 600 rows per 10 minutes', async () => {
    await db.query(`insert into cohort_attempts (prefix)
      select chr(65 + (g % 26)) || chr(65 + (g / 26 % 26)) || chr(48 + (g % 10)) from generate_series(1, 595) g`);
    for (let i = 0; i < 5; i++) expect(await checkCohort(`Z${i}Q-0000`)).toBe(false);
    expect(await attempts()).toBe(600);
    await expect(checkCohort('ZZY-0000')).rejects.toThrow(/too many class code attempts/);
    await expect(register('25+', 'QWE-1234')).rejects.toThrow(/too many class code attempts/);
    expect(await attempts()).toBe(600);
    // Real classes, old-style codes and sessions without a code still work.
    expect(await checkCohort('bgd-24a7')).toBe(true);
    expect(await checkCohort('PILOT-BAGHDAD-01')).toBe(true);
    await register('15-17', 'BSR-0001', 2);
    await register('18-24');
    expect((await stats()).verifiedTrainees).toBe(1);
  });

  it('the global window passes after 10 minutes', async () => {
    await db.query(`insert into cohort_attempts (prefix, created_at) select 'R' || (g % 100), now() - interval '11 minutes' from generate_series(1, 700) g`);
    expect(await checkCohort('NEW-0000')).toBe(false);
  });

  it('keeps the per-prefix limit of 30', async () => {
    await db.query(`insert into cohort_attempts (prefix) select 'BGD' from generate_series(1, 30)`);
    await expect(checkCohort('BGD-ZZZZ')).rejects.toThrow(/too many class code attempts/);
    expect(await checkCohort('BGD-24A7')).toBe(true);
    expect(await checkCohort('BSR-ZZZZ')).toBe(false);
  });

  it('deletes rows older than 1 hour on every unknown lookup', async () => {
    await db.query(`insert into cohort_attempts (prefix, created_at) select 'OLD', now() - interval '2 hours' from generate_series(1, 50)`);
    await db.query(`insert into cohort_attempts (prefix, created_at) select 'MID', now() - interval '30 minutes' from generate_series(1, 5)`);
    expect(await checkCohort('NEW-0000')).toBe(false);
    const rows = await db.query<{ prefix: string; n: number }>(`select prefix, count(*)::int as n from cohort_attempts group by prefix order by prefix`);
    expect(rows.rows).toEqual([{ prefix: 'MID', n: 5 }, { prefix: 'NEW', n: 1 }]);
  });

  it('the migration itself cleans rows older than 1 hour', async () => {
    await setup(false);
    await db.query(`insert into cohort_attempts (prefix, created_at) select 'OLD', now() - interval '5 hours' from generate_series(1, 40)`);
    await db.query(`insert into cohort_attempts (prefix) values ('NOW')`);
    await db.exec(SIXTH);
    const rows = await db.query<{ prefix: string }>('select prefix from cohort_attempts');
    expect(rows.rows).toEqual([{ prefix: 'NOW' }]);
  });
});

describe('security settings and grants (D5)', () => {
  it('re-created functions use an empty search_path and stay SECURITY DEFINER', async () => {
    const rows = await db.query<{ proname: string; prosecdef: boolean; proconfig: string[] | null }>(
      `select proname, prosecdef, proconfig from pg_proc
       where proname in ('cohort_lookup', 'get_public_stats_v2') order by proname`,
    );
    expect(rows.rows).toEqual([
      { proname: 'cohort_lookup', prosecdef: true, proconfig: ['search_path=""'] },
      { proname: 'get_public_stats_v2', prosecdef: true, proconfig: ['search_path=""'] },
    ]);
  });

  it('grants are unchanged: stats public, cohort_lookup and the attempt log private', async () => {
    for (const role of ['anon', 'authenticated'] as const) {
      expect((await asRole(role, 'select get_public_stats_v2()')).length).toBe(1);
      await expect(asRole(role, 'select cohort_lookup($1)', ['BGD-24A7'])).rejects.toThrow(/permission denied/);
      await expect(asRole(role, 'select * from cohort_attempts')).rejects.toThrow(/permission denied/);
    }
    const priv = await db.query<{ fn: string; anon: boolean; auth: boolean; pub: boolean }>(
      `select p.proname as fn,
              has_function_privilege('anon', p.oid, 'execute') as anon,
              has_function_privilege('authenticated', p.oid, 'execute') as auth,
              exists (select 1 from aclexplode(p.proacl) a where a.grantee = 0 and a.privilege_type = 'EXECUTE') as pub
       from pg_proc p where p.proname in ('cohort_lookup', 'get_public_stats_v2', 'check_cohort', 'register_lab_session')
       order by p.proname`,
    );
    expect(priv.rows).toEqual([
      { fn: 'check_cohort', anon: true, auth: true, pub: false },
      { fn: 'cohort_lookup', anon: false, auth: false, pub: false },
      { fn: 'get_public_stats_v2', anon: true, auth: true, pub: false },
      { fn: 'register_lab_session', anon: true, auth: true, pub: false },
    ]);
  });
});
