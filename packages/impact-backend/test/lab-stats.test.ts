/**
 * Runs both migrations on PostgreSQL (PGlite, in-process) and checks the lab
 * training statistics (packages/lab) as an anonymous website visitor (the
 * `anon` role) would experience them.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const migration = (name: string) =>
  readFileSync(fileURLToPath(new URL(`../supabase/migrations/${name}`, import.meta.url)), 'utf8');

const MIGRATIONS = [
  migration('20261128000000_impact_stats.sql'),
  migration('20261212000000_lab_training_stats.sql'),
  migration('20261213000000_hardening.sql'),
  migration('20261214000000_withdrawal_and_lockout.sql'),
  migration('20261215000000_cohort_name_guard.sql'),
];

/**
 * Supabase grants every new table and function in `public` to anon and
 * authenticated by default. Plain PostgreSQL does not, so the tests turn the
 * same default on: a migration that only revokes from `public` would then fail.
 */
const SUPABASE_DEFAULTS = `
  create role anon nologin; create role authenticated nologin;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
`;

interface LabStats {
  source: 'lab';
  trainees: number;
  verifiedTrainees: number;
  genderReported: number;
  femalePct: number | null;
  byAgeBand: Record<'15-17' | '18-24' | '25+', number | null>;
  scenariosSolved: number;
  firstTryPct: number | null;
  quiz: {
    preCount: number | null;
    postCount: number | null;
    preAvgPct: number | null;
    postAvgPct: number | null;
    pairedCount: number | null;
    gainPct: number | null;
  };
  itemsUnderstood: number | null;
  itemChecks: { answered: number | null; firstTryPct: number | null };
  byGovernorate: { code: string; trainees: number }[];
  otherGovernorates: number | null;
  co2AvoidedKg: null;
  k: number;
  updatedAt: string;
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

async function asAnon<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec('set role anon');
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec('reset role');
  }
}

type Band = '15-17' | '18-24' | '25+';

async function register(
  band: Band,
  gender: 'female' | 'male' | null = null,
  cohort: string | null = null,
  learnerNo: number | null = null,
): Promise<string> {
  const id = randomUUID();
  await asAnon('select register_lab_session($1, $2, $3, $4, $5, $6, $7)', [id, band, gender, cohort, 'lab-0.1.0', 'ar', learnerNo]);
  return id;
}

const scenario = (id: string, sc: string, firstTry: boolean, hints = 0, seconds = 120) =>
  asAnon('select record_scenario($1, $2, $3, $4, $5)', [id, sc, firstTry, hints, seconds]);
const quiz = (id: string, phase: 'pre' | 'post', score: number, total: number) =>
  asAnon('select record_quiz($1, $2, $3, $4)', [id, phase, score, total]);
const item = (id: string, itemId: string) => asAnon('select record_item($1, $2)', [id, itemId]);
const check = (id: string, itemId: string, correct: boolean) =>
  asAnon('select record_item($1, $2, $3)', [id, itemId, correct]);

/** Inserts many lab sessions directly (as the database owner), to test the rate limits quickly. */
const bulkSessions = (n: number, cohort: string | null) =>
  db.query(
    `insert into trainee_sessions (id, locale, cohort_code, app_version, app, age_band)
     select gen_random_uuid(), 'ar', $1, 'lab-0.1.0', 'lab', '18-24' from generate_series(1, $2::int)`,
    [cohort, n],
  );

/** register_lab_session's answer: true = stored, false = class code refused (nothing stored). */
async function registerResult(band: Band, cohort: string | null, learnerNo: number | null = null): Promise<boolean> {
  const rows = await asAnon<{ register_lab_session: boolean }>('select register_lab_session($1, $2, $3, $4, $5, $6, $7)', [
    randomUUID(), band, null, cohort, 'lab-0.1.0', 'ar', learnerNo,
  ]);
  return rows[0]!.register_lab_session;
}

/** Creates an older-app (webxr-client) session as the database owner; visitors can no longer do this. */
async function oldSession(): Promise<string> {
  const id = randomUUID();
  await db.query('select register_session($1, $2)', [id, 'ar']);
  return id;
}

async function stats(): Promise<LabStats> {
  const rows = await asAnon<{ get_public_stats_v2: LabStats }>('select get_public_stats_v2()');
  return rows[0]!.get_public_stats_v2;
}

async function migrated(): Promise<PGlite> {
  const fresh = new PGlite();
  await fresh.exec(SUPABASE_DEFAULTS);
  for (const m of MIGRATIONS) await fresh.exec(m);
  await fresh.exec(`insert into cohorts (code, name) values
    ('BGD-24A7', 'Baghdad class A'), ('BSR-0001', 'Basra class 1'), ('NJF-0001', 'Najaf class 1'),
    ('PILOT-BAGHDAD-01', 'Old-style code')`);
  await fresh.exec(`insert into cohorts (code, name, active) values ('ERB-OLD1', 'Closed class', false)`);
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
  it('denies anonymous visitors any direct read or write of the new tables', async () => {
    const id = await register('18-24');
    await item(id, 'pv');
    for (const table of ['quiz_results', 'items_understood']) {
      await expect(asAnon(`select * from ${table}`)).rejects.toThrow(/permission denied/);
    }
    await expect(
      asAnon(`insert into items_understood (session_id, item_id) values ($1, 'x')`, [id]),
    ).rejects.toThrow(/permission denied/);
    await expect(asAnon(`delete from quiz_results`)).rejects.toThrow(/permission denied/);
  });

  it('keeps the internal helpers out of the public API, even with Supabase default grants', async () => {
    for (const role of ['anon', 'authenticated'] as const) {
      await expect(asRole(role, 'select assert_lab_session($1)', [randomUUID()])).rejects.toThrow(/permission denied/);
      await expect(asRole(role, 'select cohort_lookup($1)', ['BGD-24A7'])).rejects.toThrow(/permission denied/);
      await expect(asRole(role, 'select * from cohort_attempts')).rejects.toThrow(/permission denied/);
    }
  });

  it('without the hardening migration, Supabase defaults would expose assert_lab_session (the bug it fixes)', async () => {
    db = new PGlite();
    await db.exec(SUPABASE_DEFAULTS);
    for (const m of MIGRATIONS.slice(0, 2)) await db.exec(m);
    // Callable: it answers "unknown session" instead of "permission denied".
    await expect(asAnon('select assert_lab_session($1)', [randomUUID()])).rejects.toThrow(/unknown session/);
  });

  it('closes the older app functions to visitors', async () => {
    for (const role of ['anon', 'authenticated'] as const) {
      await expect(asRole(role, 'select register_session($1, $2)', [randomUUID(), 'ar'])).rejects.toThrow(/permission denied/);
      await expect(
        asRole(role, 'select record_result($1, $2, $3, $4, $5, $6)', [randomUUID(), 'generator-overload', 80, true, 60, 0]),
      ).rejects.toThrow(/permission denied/);
    }
  });
});

describe('register_lab_session', () => {
  it('refuses under-18 trainees without a valid, active cohort code', async () => {
    await expect(register('15-17')).rejects.toThrow(/cohort code is required/);
    // An unknown or closed code: refused (false) and nothing is stored.
    expect(await registerResult('15-17', 'XYZ-9999')).toBe(false);
    expect(await registerResult('15-17', 'ERB-OLD1')).toBe(false);
    expect((await stats()).trainees).toBe(0);
    await register('15-17', 'female', 'bgd-24a7');
    const s = await stats();
    expect(s.trainees).toBe(1);
    expect(s.verifiedTrainees).toBe(1);
  });

  it('lets adults join without a code, and records the age band', async () => {
    await register('18-24');
    await register('25+', 'male');
    const s = await stats();
    expect(s.trainees).toBe(2);
    expect(s.verifiedTrainees).toBe(0);
  });

  it('rejects unknown age bands and genders', async () => {
    await expect(register('12-14' as Band)).rejects.toThrow(/check constraint/);
    await expect(
      asAnon('select register_lab_session($1, $2, $3)', [randomUUID(), '18-24', 'other']),
    ).rejects.toThrow(/check constraint/);
  });

  it('is idempotent and keeps lab sessions separate from the older app statistics', async () => {
    const id = randomUUID();
    await asAnon('select register_lab_session($1, $2)', [id, '18-24']);
    await asAnon('select register_lab_session($1, $2)', [id, '18-24']);
    await oldSession();
    expect((await stats()).trainees).toBe(1);
  });
});

describe('lab events', () => {
  it('accepts only s1..s5, forces CO2 to 0 and derives mastery on the server', async () => {
    const id = await register('18-24');
    await scenario(id, 's1', true, 1);
    await expect(scenario(id, 'generator-overload', true)).rejects.toThrow(/unknown lab scenario/);
    await expect(scenario(id, 's9', true)).rejects.toThrow(/unknown lab scenario/);
    const rows = await db.query<{ mastery: number; co2_avoided_kg: string }>(
      'select mastery, co2_avoided_kg from scenario_results',
    );
    expect(rows.rows).toEqual([{ mastery: 90, co2_avoided_kg: '0.000' }]);
  });

  it('the older record_result never touches lab sessions or lab scenarios (even for the owner)', async () => {
    const lab = await register('18-24');
    const rr = (id: string, sc: string, mastery: number, co2: number) =>
      db.query('select record_result($1, $2, $3, $4, $5, $6)', [id, sc, mastery, true, 60, co2]);
    await expect(rr(lab, 's2', 100, 0)).rejects.toThrow(/unknown session/);
    await expect(rr(lab, 'generator-overload', 100, 0)).rejects.toThrow(/unknown session/);
    const old = await oldSession();
    await expect(rr(old, 's2', 100, 0)).rejects.toThrow(/record_scenario only/);
    await rr(old, 'generator-overload', 80, 1);
    expect((await stats()).scenariosSolved).toBe(0);
  });

  it('rejects events for unknown or non-lab sessions and invalid values', async () => {
    await expect(scenario(randomUUID(), 's1', true)).rejects.toThrow(/unknown session/);
    const old = await oldSession();
    await expect(quiz(old, 'pre', 3, 8)).rejects.toThrow(/unknown session/);

    const id = await register('18-24');
    await expect(quiz(id, 'mid' as 'pre', 3, 8)).rejects.toThrow(/check constraint/);
    await expect(quiz(id, 'pre', 9, 8)).rejects.toThrow(/check constraint/);
    await expect(item(id, 'bad item!')).rejects.toThrow(/check constraint/);
    await expect(scenario(id, 's1', true, 99)).rejects.toThrow(/check constraint/);
  });

  it('rate-limits each session', async () => {
    const id = await register('18-24');
    for (let i = 0; i < 30; i++) await scenario(id, 's3', false, 2);
    await expect(scenario(id, 's3', false, 2)).rejects.toThrow(/rate limit/);
    for (let i = 0; i < 60; i++) await item(id, `item-${i}`);
    await expect(item(id, 'one-more')).rejects.toThrow(/rate limit/);
  });

  it('counts an item once per session', async () => {
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) ids.push(await register('18-24'));
    for (const id of ids) {
      await item(id, 'pv');
      await item(id, 'pv');
    }
    await item(ids[0]!, 'lfp');
    expect((await stats()).itemsUnderstood).toBe(6);
  });
});

describe('get_public_stats_v2', () => {
  it('reports the full set of lab totals once groups reach 5', async () => {
    const plan: [Band, 'female' | 'male', string | null, number | null][] = [
      ['15-17', 'female', 'BGD-24A7', 1],
      ['15-17', 'female', 'BGD-24A7', 2],
      ['15-17', 'male', 'BGD-24A7', 3],
      ['15-17', 'female', 'BGD-24A7', 4],
      ['15-17', 'male', 'BGD-24A7', 5],
      ['18-24', 'female', 'BSR-0001', 1],
      ['18-24', 'male', null, null],
      ['18-24', 'female', null, null],
      ['18-24', 'male', null, null],
      ['18-24', 'female', null, null],
    ];
    const ids: string[] = [];
    for (const [band, g, c, n] of plan) ids.push(await register(band, g, c, n));

    // Six trainees solve s1: four on the first try.
    for (let i = 0; i < 6; i++) await scenario(ids[i]!, 's1', i < 4, i < 4 ? 0 : 2);
    // Quiz (8-question form): 5 pre-tests at 3/8 = 37.5%, 4 post-tests at 6/8 = 75%.
    for (let i = 0; i < 5; i++) await quiz(ids[i]!, 'pre', 3, 8);
    for (let i = 0; i < 4; i++) await quiz(ids[i]!, 'post', 6, 8);
    // Trainee 4 takes the post-test the next day in a new session (same class, same learner number).
    const later = await register('15-17', 'male', 'BGD-24A7', 5);
    await quiz(later, 'post', 8, 8);
    for (let i = 0; i < 5; i++) await item(ids[i]!, 'hybrid');

    const s = await stats();
    expect(s.source).toBe('lab');
    // 11 sessions (one learner came back in a second session).
    expect(s.trainees).toBe(11);
    expect(s.verifiedTrainees).toBe(7);
    expect(s.femalePct).toBe(60); // gender is stored only for 18+; 15-17 rows are forced to null on the server
    expect(s.byAgeBand).toEqual({ '15-17': 6, '18-24': 5, '25+': 0 });
    expect(s.scenariosSolved).toBe(6);
    expect(s.firstTryPct).toBe(66.7);
    // Posts per learner: (75*4 + 100) / 5 = 80; gains: 37.5*4 + 62.5 = 212.5 / 5 = 42.5 (learner 5 paired across sessions).
    expect(s.quiz).toEqual({ preCount: 5, postCount: 5, preAvgPct: 37.5, postAvgPct: 80, pairedCount: 5, gainPct: 42.5 });
    expect(s.itemsUnderstood).toBe(5);
    // Baghdad has 6 sessions; Basra has 1, which is hidden (and "other" is below 5 too).
    expect(s.byGovernorate).toEqual([{ code: 'BGD', trainees: 6 }]);
    expect(s.otherGovernorates).toBeNull();
    expect(s.co2AvoidedKg).toBeNull();
    expect(s.k).toBe(5);
  });

  it('hides every percentage, average and breakdown below 5 contributors', async () => {
    const a = await register('15-17', 'female', 'NJF-0001');
    const b = await register('18-24', 'male');
    await scenario(a, 's2', true);
    await quiz(a, 'pre', 2, 8);
    await quiz(a, 'post', 8, 8);
    await quiz(b, 'pre', 4, 8);
    await item(a, 'spd');

    const s = await stats();
    expect(s.trainees).toBe(2);
    expect(s.femalePct).toBeNull();
    expect(s.byAgeBand).toEqual({ '15-17': null, '18-24': null, '25+': 0 });
    expect(s.scenariosSolved).toBe(1);
    expect(s.firstTryPct).toBeNull();
    expect(s.quiz).toEqual({
      preCount: null, postCount: null, preAvgPct: null, postAvgPct: null, pairedCount: null, gainPct: null,
    });
    expect(s.itemsUnderstood).toBeNull();
    expect(s.itemChecks).toEqual({ answered: 0, firstTryPct: null }); // no check answered yet
    expect(s.byGovernorate).toEqual([]);
    expect(s.otherGovernorates).toBeNull();
  });

  it('merges small governorates into "other" when together they reach 5', async () => {
    for (let i = 0; i < 3; i++) await register('18-24', null, 'BSR-0001');
    for (let i = 0; i < 2; i++) await register('18-24', null, 'NJF-0001');
    // An old-style code is accepted as a cohort but gives no governorate.
    await register('18-24', null, 'PILOT-BAGHDAD-01');
    const s = await stats();
    expect(s.byGovernorate).toEqual([]);
    expect(s.otherGovernorates).toBe(5);
    expect(s.verifiedTrainees).toBe(6);
  });

  it('starts empty', async () => {
    const s = await stats();
    expect(s.trainees).toBe(0);
    expect(s.itemsUnderstood).toBe(0);
    expect(s.itemChecks).toEqual({ answered: 0, firstTryPct: null });
    expect(s.byAgeBand).toEqual({ '15-17': 0, '18-24': 0, '25+': 0 });
  });
});

describe('learner number (seat 1-60 from the trainer card)', () => {
  const learnerOf = async (id: string) =>
    (await db.query<{ learner_no: number | null }>('select learner_no from trainee_sessions where id = $1', [id])).rows[0]!.learner_no;

  it('is kept only inside an accepted class and must be 1-60', async () => {
    expect(await learnerOf(await register('15-17', null, 'BGD-24A7', 7))).toBe(7);
    // No class, or a class code that is not active: the number is dropped.
    expect(await learnerOf(await register('18-24', null, null, 7))).toBeNull();
    // A closed class: the session is refused and nothing is stored.
    expect(await registerResult('18-24', 'ERB-OLD1', 7)).toBe(false);
    await expect(register('15-17', null, 'BGD-24A7', 0)).rejects.toThrow(/between 1 and 60/);
    await expect(register('15-17', null, 'BGD-24A7', 61)).rejects.toThrow(/between 1 and 60/);
    // The table itself refuses a number without a class.
    await expect(
      db.query(`insert into trainee_sessions (id, locale, app_version, app, age_band, learner_no)
                values (gen_random_uuid(), 'ar', 'x', 'lab', '18-24', 3)`),
    ).rejects.toThrow(/learner_needs_cohort/);
  });

  it('blocks deleting a class that still has numbered learners (deactivate it instead)', async () => {
    await register('18-24', null, 'BSR-0001', 2);
    await expect(db.query(`delete from cohorts where code = 'BSR-0001'`)).rejects.toThrow(/learner_needs_cohort/);
    await db.query(`update cohorts set active = false where code = 'BSR-0001'`);
  });

  it('works with older clients that do not send it', async () => {
    const id = randomUUID();
    await asAnon('select register_lab_session($1, $2, $3, $4, $5)', [id, '15-17', null, 'BGD-24A7', 'lab-0.1.0']);
    expect(await learnerOf(id)).toBeNull();
  });

  it('is never published', async () => {
    for (let n = 1; n <= 6; n++) {
      const id = await register('15-17', null, 'BGD-24A7', n);
      await quiz(id, 'pre', 2, 8);
      await quiz(id, 'post', 6, 8);
    }
    const s = await stats();
    expect(s.quiz.pairedCount).toBe(6);
    expect(JSON.stringify(s)).not.toMatch(/learner|BGD-24A7/i);
  });
});

describe('quiz integrity', () => {
  it('keeps one pre-test and one post-test per session', async () => {
    const id = await register('18-24');
    await quiz(id, 'pre', 2, 8);
    await expect(quiz(id, 'pre', 8, 8)).rejects.toThrow(/already recorded/);
    await quiz(id, 'post', 6, 8);
    await expect(quiz(id, 'post', 8, 8)).rejects.toThrow(/already recorded/);
    await expect(quiz(id, 'post', -1, 8)).rejects.toThrow(/already recorded|check constraint/);
    const other = await register('18-24');
    await expect(quiz(other, 'pre', -1, 8)).rejects.toThrow(/check constraint/);
    await expect(quiz(other, 'pre', 9, 8)).rejects.toThrow(/check constraint/);
    await expect(quiz(other, 'pre', 0, 0)).rejects.toThrow(/8 questions/);
  });

  it('refuses a post-test before any pre-test in a class session', async () => {
    const noNumber = await register('15-17', null, 'BGD-24A7');
    await expect(quiz(noNumber, 'post', 8, 8)).rejects.toThrow(/before pre-test/);
    const numbered = await register('15-17', null, 'BGD-24A7', 9);
    await expect(quiz(numbered, 'post', 8, 8)).rejects.toThrow(/before pre-test/);
    // A pre-test of the same seat in another class does not count.
    const elsewhere = await register('18-24', null, 'BSR-0001', 9);
    await quiz(elsewhere, 'pre', 1, 8);
    await expect(quiz(numbered, 'post', 8, 8)).rejects.toThrow(/before pre-test/);
    // An adult outside any class may take either test in any order.
    const adult = await register('25+');
    await quiz(adult, 'post', 5, 8);
  });

  it('accepts a post-test in a later session when the same class and learner number took the pre-test', async () => {
    const first = await register('15-17', null, 'BGD-24A7', 12);
    await quiz(first, 'pre', 2, 8);
    const second = await register('15-17', null, 'BGD-24A7', 12);
    await quiz(second, 'post', 7, 8);
  });

  it('pairs the gain only for the same (class, learner number)', async () => {
    // Five numbered learners with a pre-test and a post-test in different sessions.
    for (let n = 1; n <= 5; n++) {
      const a = await register('15-17', null, 'NJF-0001', n);
      await quiz(a, 'pre', 2, 8);
      const b = await register('15-17', null, 'NJF-0001', n);
      await quiz(b, 'post', 6, 8);
    }
    // Adults without a class: pre and post in one session, but no learner number, so not paired.
    for (let i = 0; i < 5; i++) {
      const id = await register('25+');
      await quiz(id, 'pre', 0, 8);
      await quiz(id, 'post', 8, 8);
    }
    // A class session without a learner number: not paired either.
    const anon = await register('18-24', null, 'NJF-0001');
    await quiz(anon, 'pre', 0, 8);
    await quiz(anon, 'post', 8, 8);

    const s = await stats();
    expect(s.quiz.pairedCount).toBe(5);
    expect(s.quiz.gainPct).toBe(50); // 75% - 25%
    expect(s.quiz.preCount).toBe(11);
    expect(s.quiz.postCount).toBe(11);
  });

  it('hides the gain below 5 paired learners', async () => {
    for (let n = 1; n <= 4; n++) {
      const id = await register('15-17', null, 'BGD-24A7', n);
      await quiz(id, 'pre', 1, 8);
      await quiz(id, 'post', 7, 8);
    }
    const s = await stats();
    expect(s.quiz.pairedCount).toBeNull();
    expect(s.quiz.gainPct).toBeNull();
  });
});

describe('item check answers', () => {
  it('stores the first answer only and reports the first-try rate from 5 learners', async () => {
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) ids.push(await register('18-24'));
    for (let i = 0; i < 5; i++) {
      await item(ids[i]!, 'lfp');
      await check(ids[i]!, 'lfp', i < 3);
      await check(ids[i]!, 'lfp', true); // a later answer never changes the first one
    }
    await check(ids[0]!, 'spd', false); // a check also marks the item as understood
    const s = await stats();
    expect(s.itemsUnderstood).toBe(6);
    expect(s.itemChecks).toEqual({ answered: 6, firstTryPct: 50 });
  });
});

describe('rate limits per class', () => {
  it('a flood without a class code does not block a class', async () => {
    await bulkSessions(300, null);
    await expect(register('18-24')).rejects.toThrow(/rate limit/);
    await register('15-17', null, 'BGD-24A7', 1);
  });

  it('a flood in one class does not block another class', async () => {
    await bulkSessions(120, 'BSR-0001');
    await expect(register('18-24', null, 'BSR-0001', 1)).rejects.toThrow(/rate limit exceeded for this class/);
    await register('15-17', null, 'BGD-24A7', 1);
    await register('18-24');
  });

  it('limits new sessions per learner number', async () => {
    for (let i = 0; i < 10; i++) await register('15-17', null, 'BGD-24A7', 4);
    await expect(register('15-17', null, 'BGD-24A7', 4)).rejects.toThrow(/this learner number/);
    await register('15-17', null, 'BGD-24A7', 5);
  });
});

describe('hardening (third migration)', () => {
  it('accepts only the fixed 8-question form', async () => {
    const id = await register('18-24');
    await expect(quiz(id, 'pre', 1, 1)).rejects.toThrow(/8 questions/);
    await expect(quiz(id, 'pre', 4, 5)).rejects.toThrow(/8 questions/);
    await expect(quiz(id, 'pre', 10, 10)).rejects.toThrow(/8 questions/);
    await quiz(id, 'pre', 4, 8);
  });

  it('uses each learner\'s FIRST pre-test and FIRST post-test, so retakes do not inflate the gain', async () => {
    for (let n = 1; n <= 5; n++) {
      const a = await register('15-17', null, 'BGD-24A7', n);
      await quiz(a, 'pre', 2, 8); // 25%
      await quiz(a, 'post', 4, 8); // 50%
      // The same seat comes back in a new session and retakes both tests with the remembered answers.
      const b = await register('15-17', null, 'BGD-24A7', n);
      await quiz(b, 'pre', 8, 8);
      await quiz(b, 'post', 8, 8);
    }
    const s = await stats();
    expect(s.quiz).toEqual({ preCount: 5, postCount: 5, preAvgPct: 25, postAvgPct: 50, pairedCount: 5, gainPct: 25 });
  });

  it('an adult with an unknown class code is refused, not saved as "not verified"', async () => {
    expect(await registerResult('25+', 'BGD-ZZZZ')).toBe(false);
    expect(await registerResult('25+', 'BGD-24A7')).toBe(true);
    expect(await registerResult('25+', null)).toBe(true);
    const s = await stats();
    expect(s.trainees).toBe(2);
    expect(s.verifiedTrainees).toBe(1);
  });

  it('limits guessing class codes: 30 wrong codes per governorate prefix in 10 minutes', async () => {
    const checkCohort = async (code: string) =>
      (await asAnon<{ check_cohort: boolean }>('select check_cohort($1)', [code]))[0]!.check_cohort;
    expect(await checkCohort('bgd-24a7')).toBe(true);
    for (let i = 0; i < 20; i++) expect(await checkCohort(`BGD-${String(i).padStart(4, '0')}`)).toBe(false);
    // Wrong codes sent to register_lab_session count too.
    for (let i = 0; i < 10; i++) expect(await registerResult('18-24', `BGD-X${String(i).padStart(3, '0')}`)).toBe(false);
    // Now unknown BGD codes are refused for a while (fourth migration: valid codes still pass).
    await expect(checkCohort('BGD-9999')).rejects.toThrow(/too many class code attempts/);
    await expect(registerResult('18-24', 'BGD-AAAA')).rejects.toThrow(/too many class code attempts/);
    // Other governorates and sessions without a code still work.
    expect(await checkCohort('BSR-0001')).toBe(true);
    await register('15-17', null, 'NJF-0001', 1);
    await register('18-24');
    // The attempt log keeps no code, only the prefix.
    const cols = await db.query<{ column_name: string }>(
      `select column_name from information_schema.columns where table_name = 'cohort_attempts' order by column_name`,
    );
    expect(cols.rows.map((r) => r.column_name)).toEqual(['created_at', 'id', 'prefix']);
  });

  it('the limit window passes: old attempts no longer count', async () => {
    await db.query(`insert into cohort_attempts (prefix, created_at) select 'BGD', now() - interval '11 minutes' from generate_series(1, 40)`);
    expect((await asAnon<{ check_cohort: boolean }>('select check_cohort($1)', ['BGD-24A7']))[0]!.check_cohort).toBe(true);
  });
});

describe('delete_session (right to erasure)', () => {
  it('also deletes the lab quiz scores and items', async () => {
    const id = await register('18-24', 'female');
    await scenario(id, 's4', true);
    await quiz(id, 'pre', 1, 8);
    await item(id, 'pv');
    await asAnon('select delete_session($1)', [id]);
    const left = await db.query<{ n: number }>(
      `select (select count(*) from quiz_results)::int + (select count(*) from items_understood)::int
            + (select count(*) from scenario_results)::int as n`,
    );
    expect(left.rows[0]!.n).toBe(0);
    expect((await stats()).trainees).toBe(0);
  });
});

describe('class-code limit cannot block real classes (fourth migration)', () => {
  const checkCohort = async (code: string) =>
    (await asAnon<{ check_cohort: boolean }>('select check_cohort($1)', [code]))[0]!.check_cohort;
  const flood = (prefix: string, n = 40) =>
    db.query(`insert into cohort_attempts (prefix) select $1 from generate_series(1, $2::int)`, [prefix, n]);

  it('a valid, active class code is always accepted, even during a flood of wrong codes', async () => {
    await flood('BGD');
    await expect(checkCohort('BGD-ZZZZ')).rejects.toThrow(/too many class code attempts/);
    expect(await checkCohort('BGD-24A7')).toBe(true);
    expect(await checkCohort(' bgd-24a7 ')).toBe(true);
    expect(await registerResult('15-17', 'BGD-24A7', 3)).toBe(true);
    expect(await registerResult('25+', 'BGD-24A7')).toBe(true);
    expect((await stats()).verifiedTrainees).toBe(2);
  });

  it('valid lookups are not counted as attempts', async () => {
    for (let i = 0; i < 50; i++) expect(await checkCohort('BGD-24A7')).toBe(true);
    const n = await db.query<{ n: number }>(`select count(*)::int as n from cohort_attempts`);
    expect(n.rows[0]!.n).toBe(0);
  });

  it('a closed class code is treated as unknown and counts toward the limit', async () => {
    expect(await checkCohort('ERB-OLD1')).toBe(false);
    await flood('ERB', 30);
    await expect(checkCohort('ERB-OLD1')).rejects.toThrow(/too many class code attempts/);
  });

  it('under-18 without a code is still refused during a flood', async () => {
    await flood('BGD');
    await expect(register('15-17', null, null, 1)).rejects.toThrow(/valid cohort code is required/);
  });
});

describe('withdraw_learner (withdrawal by class code and card number)', () => {
  const withdraw = (code: string, n: number) =>
    db.query<{ withdraw_learner: number }>('select withdraw_learner($1, $2)', [code, n]).then((r) => r.rows[0]!.withdraw_learner);

  it('deletes every session and result of that (class, learner number) and returns the count', async () => {
    const a = await register('15-17', null, 'BGD-24A7', 7);
    await quiz(a, 'pre', 3, 8);
    await scenario(a, 's1', true);
    await item(a, 'pv');
    const b = await register('15-17', null, 'BGD-24A7', 7); // a later day, same card
    await quiz(b, 'post', 6, 8);
    const keepSameClass = await register('15-17', null, 'BGD-24A7', 8);
    await quiz(keepSameClass, 'pre', 2, 8);
    const keepOtherClass = await register('15-17', null, 'BSR-0001', 7);
    await quiz(keepOtherClass, 'pre', 2, 8);

    // 2 sessions + 2 quiz rows + 1 scenario + 1 item = 6
    expect(await withdraw(' bgd-24a7 ', 7)).toBe(6);

    const left = await db.query<{ id: string }>('select id from trainee_sessions order by id');
    expect(left.rows.map((r) => r.id).sort()).toEqual([keepSameClass, keepOtherClass].sort());
    const orphans = await db.query<{ n: number }>(
      `select (select count(*) from quiz_results where session_id in ($1, $2))::int
            + (select count(*) from scenario_results where session_id in ($1, $2))::int
            + (select count(*) from items_understood where session_id in ($1, $2))::int as n`,
      [a, b],
    );
    expect(orphans.rows[0]!.n).toBe(0);
    expect((await db.query<{ n: number }>('select count(*)::int as n from quiz_results')).rows[0]!.n).toBe(2);
  });

  it('returns 0 when nothing matches, and logs the withdrawal without the learner number', async () => {
    expect(await withdraw('BGD-24A7', 42)).toBe(0);
    const cols = await db.query<{ column_name: string }>(
      `select column_name from information_schema.columns where table_name = 'withdrawal_log' order by column_name`,
    );
    expect(cols.rows.map((r) => r.column_name)).toEqual(['cohort_code', 'created_at', 'id', 'rows_deleted']);
    const log = await db.query<{ cohort_code: string; rows_deleted: number }>('select cohort_code, rows_deleted from withdrawal_log');
    expect(log.rows).toEqual([{ cohort_code: 'BGD-24A7', rows_deleted: 0 }]);
  });

  it('validates its input', async () => {
    await expect(withdraw('', 1)).rejects.toThrow(/class code is required/);
    await expect(withdraw('BGD-24A7', 0)).rejects.toThrow(/between 1 and 60/);
    await expect(withdraw('BGD-24A7', 61)).rejects.toThrow(/between 1 and 60/);
  });

  it('is not callable by website visitors (anon) or signed-in users (authenticated)', async () => {
    const id = await register('15-17', null, 'BGD-24A7', 5);
    for (const role of ['anon', 'authenticated'] as const) {
      await expect(asRole(role, 'select withdraw_learner($1, $2)', ['BGD-24A7', 5])).rejects.toThrow(/permission denied/);
      await expect(asRole(role, 'select * from withdrawal_log')).rejects.toThrow(/permission denied/);
    }
    const still = await db.query('select 1 from trainee_sessions where id = $1', [id]);
    expect(still.rows).toHaveLength(1);
  });

  it('can be granted to the Supabase service role (and only to it)', async () => {
    db = new PGlite();
    await db.exec(SUPABASE_DEFAULTS + ' create role service_role nologin;');
    for (const m of MIGRATIONS) await db.exec(m);
    const grantees = await db.query<{ grantee: string }>(
      `select grantee from information_schema.routine_privileges
       where routine_name = 'withdraw_learner' and privilege_type = 'EXECUTE' order by grantee`,
    );
    const names = grantees.rows.map((r) => r.grantee);
    expect(names).toContain('service_role');
    expect(names).not.toContain('anon');
    expect(names).not.toContain('authenticated');
    expect(names).not.toContain('PUBLIC');
  });
});

describe('cohort label guard (migration 5, 15/12/2026)', () => {
  it('accepts short code-like labels', async () => {
    for (const [code, name] of [['KRK-0001', 'KRK class B 1/2027'], ['KRK-0002', 'Pilot 1'], ['KRK-0003', 'NJF-2027-B'], ['KRK-0004', 'A'], ['KRK-0005', 'x'.repeat(40)]]) {
      await db.query('insert into cohorts (code, name) values ($1, $2)', [code, name]);
    }
    const rows = await db.query<{ n: number }>(`select count(*)::int as n from cohorts where code like 'KRK-%'`);
    expect(rows.rows[0]!.n).toBe(5);
  });

  it('refuses free text: too long, punctuation, non-Latin letters, empty or padded labels', async () => {
    const bad = [
      'x'.repeat(41),
      'Baghdad, school X, class A',
      'Mr. Ahmed\'s class',
      'مدرسة النور',
      'teacher@example.org',
      '',
      ' padded',
      'padded ',
    ];
    for (const [i, name] of bad.entries()) {
      await expect(db.query('insert into cohorts (code, name) values ($1, $2)', [`BAD-000${i}`, name])).rejects.toThrow(/cohorts_name_code_label/);
    }
    // Editing an existing label is checked too.
    await expect(db.query(`update cohorts set name = 'Ahmed, Sara and Ali' where code = 'BGD-24A7'`)).rejects.toThrow(/cohorts_name_code_label/);
  });

  it('documents the rule on the column', async () => {
    const rows = await db.query<{ c: string }>(`select col_description('public.cohorts'::regclass, 2) as c`);
    expect(rows.rows[0]!.c).toMatch(/NEVER contain a personal name/);
  });

  it('on a database with old free-text labels, adds the check NOT VALID and still guards new rows', async () => {
    const old = new PGlite();
    await old.exec(SUPABASE_DEFAULTS);
    for (const m of MIGRATIONS.slice(0, -1)) await old.exec(m);
    await old.exec(`insert into cohorts (code, name) values ('BGD-0001', 'Baghdad, school X, class A, 1/2027')`);
    await old.exec(MIGRATIONS.at(-1)!);
    const con = await old.query<{ convalidated: boolean }>(`select convalidated from pg_constraint where conname = 'cohorts_name_code_label'`);
    expect(con.rows[0]!.convalidated).toBe(false);
    await expect(old.query(`insert into cohorts (code, name) values ('BGD-0002', 'Teacher Ahmed, room 4')`)).rejects.toThrow(/cohorts_name_code_label/);
    // After renaming, the data lead can validate it.
    await old.exec(`update cohorts set name = 'BGD class A 1/2027' where code = 'BGD-0001'`);
    await old.exec(`alter table public.cohorts validate constraint cohorts_name_code_label`);
    const after = await old.query<{ convalidated: boolean }>(`select convalidated from pg_constraint where conname = 'cohorts_name_code_label'`);
    expect(after.rows[0]!.convalidated).toBe(true);
    await old.close();
  });
});

describe('test classes are never counted (migration 5, 15/12/2026)', () => {
  it('cohorts.is_test defaults to false', async () => {
    const rows = await db.query<{ is_test: boolean }>(`select is_test from cohorts where code = 'BGD-24A7'`);
    expect(rows.rows[0]!.is_test).toBe(false);
  });

  it('get_public_stats_v2 leaves out sessions of a test class and everything they recorded', async () => {
    for (let i = 0; i < 5; i++) {
      const id = await register('18-24', 'female', 'BGD-24A7', i + 1);
      await scenario(id, 's1', true);
      await quiz(id, 'pre', 4, 8);
      await item(id, 'lfp');
    }
    const before = await stats();
    expect(before.trainees).toBe(5);
    await db.exec(`insert into cohorts (code, name, is_test) values ('TST-0001', 'College usability test 1', true)`);
    for (let i = 0; i < 6; i++) {
      const id = await register('25+', 'male', 'TST-0001', i + 1);
      await scenario(id, 's2', false);
      await quiz(id, 'pre', 8, 8);
      await item(id, 'pv');
    }
    const after = await stats();
    expect(after).toMatchObject({
      trainees: before.trainees,
      verifiedTrainees: before.verifiedTrainees,
      genderReported: before.genderReported,
      femalePct: before.femalePct,
      byAgeBand: before.byAgeBand,
      scenariosSolved: before.scenariosSolved,
      firstTryPct: before.firstTryPct,
      quiz: before.quiz,
      itemsUnderstood: before.itemsUnderstood,
      byGovernorate: before.byGovernorate,
    });
    expect(after.byGovernorate.some((g) => g.code === 'TST')).toBe(false);
    // Marking it as a real class again (is_test = false) counts it.
    await db.exec(`update cohorts set is_test = false where code = 'TST-0001'`);
    expect((await stats()).trainees).toBe(11);
  });

  it('the older get_public_stats leaves them out too', async () => {
    await db.exec(`insert into cohorts (code, name, is_test) values ('TST-0002', 'Dry run', true)`);
    const id = randomUUID();
    await db.query('select register_session($1, $2, $3, $4)', [id, 'ar', null, 'TST-0002']);
    await db.query('select register_session($1, $2)', [randomUUID(), 'ar']);
    const rows = await asAnon<{ get_public_stats: { trainees: number } }>('select get_public_stats()');
    expect(rows[0]!.get_public_stats.trainees).toBe(1);
  });

  it('keeps the public functions callable by visitors and their security settings', async () => {
    const rows = await db.query<{ proname: string; prosecdef: boolean; proconfig: string[] | null; anon: boolean }>(
      `select proname, prosecdef, proconfig, has_function_privilege('anon', oid, 'execute') as anon
       from pg_proc where proname in ('get_public_stats', 'get_public_stats_v2') order by proname`,
    );
    expect(rows.rows).toEqual([
      { proname: 'get_public_stats', prosecdef: true, proconfig: ['search_path=public'], anon: true },
      { proname: 'get_public_stats_v2', prosecdef: true, proconfig: ['search_path=public'], anon: true },
    ]);
  });
});
