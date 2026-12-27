/**
 * Runs the real migration on PostgreSQL (PGlite, in-process) and checks the
 * security model and statistics exactly as an anonymous website visitor
 * (the `anon` role) would experience them.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const MIGRATION = readFileSync(
  fileURLToPath(new URL('../supabase/migrations/20261128000000_impact_stats.sql', import.meta.url)),
  'utf8',
);

interface PublicStats {
  trainees: number;
  verifiedTrainees: number;
  genderReported: number;
  femalePct: number | null;
  scenariosCompleted: number;
  avgMastery: number | null;
  co2AvoidedKg: number;
  updatedAt: string;
}

let db: PGlite;

/** Runs a query as the anonymous public API role, like a website visitor. */
async function asAnon<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec('set role anon');
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec('reset role');
  }
}

async function register(gender: 'female' | 'male' | null = null, cohort: string | null = null): Promise<string> {
  const id = randomUUID();
  await asAnon('select register_session($1, $2, $3, $4, $5)', [id, 'ar', gender, cohort, '0.4.0']);
  return id;
}

async function record(sessionId: string, scenario: string, mastery: number, completed = true, co2 = 1.5) {
  await asAnon('select record_result($1, $2, $3, $4, $5, $6)', [sessionId, scenario, mastery, completed, 600, co2]);
}

async function stats(): Promise<PublicStats> {
  const rows = await asAnon<{ get_public_stats: PublicStats }>('select get_public_stats()');
  return rows[0]!.get_public_stats;
}

async function migrated(): Promise<PGlite> {
  const fresh = new PGlite();
  // Supabase provides these roles; a plain PostgreSQL needs them created.
  await fresh.exec('create role anon nologin; create role authenticated nologin;');
  await fresh.exec(MIGRATION);
  await fresh.exec(`insert into cohorts (code, name) values ('PILOT-BAGHDAD-01', 'Baghdad pilot cohort')`);
  return fresh;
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

describe('security model', () => {
  it('denies anonymous visitors any direct read of the tables', async () => {
    await register('female');
    for (const table of ['trainee_sessions', 'scenario_results', 'cohorts']) {
      await expect(asAnon(`select * from ${table}`)).rejects.toThrow(/permission denied/);
    }
  });

  it('denies anonymous visitors any direct write to the tables', async () => {
    await expect(
      asAnon(`insert into trainee_sessions (id, locale, app_version) values ($1, 'ar', 'x')`, [randomUUID()]),
    ).rejects.toThrow(/permission denied/);
    await expect(asAnon(`insert into cohorts (code, name) values ('HACK-0001', 'x')`)).rejects.toThrow(/permission denied/);
    await expect(asAnon(`delete from scenario_results`)).rejects.toThrow(/permission denied/);
  });
});

describe('register_session', () => {
  it('registers an anonymous device once (idempotent)', async () => {
    const id = randomUUID();
    await asAnon('select register_session($1, $2)', [id, 'en']);
    await asAnon('select register_session($1, $2)', [id, 'en']);
    expect((await stats()).trainees).toBe(1);
  });

  it('accepts a valid cohort code (case-insensitive) and counts the trainee as verified', async () => {
    const rows = await asAnon<{ register_session: boolean }>('select register_session($1, $2, null, $3)', [
      randomUUID(),
      'ar',
      '  pilot-baghdad-01 ',
    ]);
    expect(rows[0]!.register_session).toBe(true);
    expect((await stats()).verifiedTrainees).toBe(1);
  });

  it('reports an invalid cohort code but still registers the session without a cohort', async () => {
    const rows = await asAnon<{ register_session: boolean }>('select register_session($1, $2, null, $3)', [
      randomUUID(),
      'ar',
      'WRONG-CODE',
    ]);
    expect(rows[0]!.register_session).toBe(false);
    const s = await stats();
    expect(s.trainees).toBe(1);
    expect(s.verifiedTrainees).toBe(0);
  });

  it('rejects invalid values', async () => {
    await expect(asAnon('select register_session($1, $2)', [randomUUID(), 'fr'])).rejects.toThrow(/check constraint/);
    await expect(asAnon('select register_session($1, $2, $3)', [randomUUID(), 'ar', 'other'])).rejects.toThrow(
      /check constraint/,
    );
  });

  it('exposes cohort validation without revealing the cohort list', async () => {
    const valid = await asAnon<{ check_cohort: boolean }>('select check_cohort($1)', ['pilot-baghdad-01']);
    const invalid = await asAnon<{ check_cohort: boolean }>('select check_cohort($1)', ['NOPE-0000']);
    expect(valid[0]!.check_cohort).toBe(true);
    expect(invalid[0]!.check_cohort).toBe(false);
  });
});

describe('record_result', () => {
  it('rejects results for unknown sessions and out-of-range values', async () => {
    await expect(record(randomUUID(), 'generator-overload', 80)).rejects.toThrow(/unknown session/);
    const id = await register();
    await expect(record(id, 'generator-overload', 150)).rejects.toThrow(/check constraint/);
    await expect(record(id, 'made-up-scenario', 50)).rejects.toThrow(/check constraint/);
  });

  it('rate-limits a single session to 30 results per hour', async () => {
    const id = await register();
    for (let i = 0; i < 30; i++) await record(id, 'generator-overload', 50, false, 0);
    await expect(record(id, 'generator-overload', 50, false, 0)).rejects.toThrow(/rate limit/);
  });
});

describe('get_public_stats', () => {
  it('aggregates trainees, completions, best mastery per scenario and CO₂ avoided', async () => {
    const genders: ('female' | 'male')[] = ['female', 'female', 'female', 'male', 'male', 'male'];
    const ids: string[] = [];
    for (const g of genders) ids.push(await register(g, 'PILOT-BAGHDAD-01'));

    // Each trainee completes scenario 1; the first improves on a second attempt (best score counts).
    for (const id of ids) await record(id, 'generator-overload', 60, true, 2);
    await record(ids[0]!, 'generator-overload', 100, true, 2);

    const s = await stats();
    expect(s.trainees).toBe(6);
    expect(s.verifiedTrainees).toBe(6);
    expect(s.femalePct).toBe(50);
    expect(s.scenariosCompleted).toBe(7);
    // Best per (trainee, scenario): 100 + 60 * 5 = 400 / 6 = 66.7
    expect(s.avgMastery).toBe(66.7);
    expect(s.co2AvoidedKg).toBe(14);
  });

  it('hides percentages and averages for groups smaller than 5 (k-anonymity)', async () => {
    const a = await register('female');
    await register('male');
    await register(null);
    await record(a, 'iec-safety-audit', 90);

    const s = await stats();
    expect(s.trainees).toBe(3);
    expect(s.genderReported).toBe(2);
    expect(s.femalePct).toBeNull();
    expect(s.avgMastery).toBeNull();
  });
});

describe('delete_session (right to erasure)', () => {
  it('deletes the session and all its results', async () => {
    const id = await register('female');
    await record(id, 'summer-bms-cutoff', 80, true, 3);
    const rows = await asAnon<{ delete_session: boolean }>('select delete_session($1)', [id]);
    expect(rows[0]!.delete_session).toBe(true);

    const s = await stats();
    expect(s.trainees).toBe(0);
    expect(s.scenariosCompleted).toBe(0);
    expect(s.co2AvoidedKg).toBe(0);
  });
});
