// export.sql on a real PostgreSQL (PGlite, in-process) with every migration of
// packages/impact-backend applied, then analyze.mjs on what it returns.
// Skipped when @electric-sql/pglite is not installed (npm install at the repo root).
// Run: node --test scripts/pilot-analysis/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { analyse } from './analyze.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const EXPORT_SQL = readFileSync(join(here, 'export.sql'), 'utf8');
const MIGRATIONS = resolve(here, '..', '..', 'packages', 'impact-backend', 'supabase', 'migrations');

let PGlite = null;
try { ({ PGlite } = await import('@electric-sql/pglite')); } catch { /* optional */ }

/** The SQL with comments removed (for the read-only lint). */
const code = EXPORT_SQL.replace(/--[^\n]*/g, '');

test('export.sql is read-only: one read-only transaction, no writing statements', () => {
  assert.match(code, /start transaction isolation level repeatable read read only;/i);
  assert.doesNotMatch(code, /\b(insert|update|delete|drop|alter|create|truncate|grant|revoke|copy|call|do)\b/i);
  // Never exports session ids or other device data.
  assert.doesNotMatch(code, /\bsession_id\b\s+as|\bt\.id\b\s*(,|as)|erase_hash|app_version|governorate|locale|c\.name/i);
});

test('export.sql runs on the migrated schema and analyze.mjs reads its rows', { skip: PGlite ? false : '@electric-sql/pglite not installed' }, async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon nologin; create role authenticated nologin;
      alter default privileges in schema public grant all on tables to anon, authenticated;
      alter default privileges in schema public grant all on functions to anon, authenticated;`);
    for (const f of readdirSync(MIGRATIONS).filter((n) => n.endsWith('.sql')).sort()) {
      await db.exec(readFileSync(join(MIGRATIONS, f), 'utf8'));
    }
    await db.exec(`insert into cohorts (code, name) values ('SYNTHETIC-A1', 'Synthetic class A');
      insert into cohorts (code, name, is_test) values ('SYNTHETIC-T9', 'Synthetic dry run', true);`);
    const sessions = [];
    const session = async (cohort, learnerNo, band, gender) => {
      const id = randomUUID();
      await db.query(`insert into trainee_sessions (id, gender, locale, cohort_code, app_version, app, age_band, learner_no)
        values ($1, $2, 'ar', $3, 'lab-0.1.0', 'lab', $4, $5)`, [id, gender, cohort, band, learnerNo]);
      sessions.push(id);
      return id;
    };
    // 6 class learners: pre 2/8, post 6/8; adults 18-24 give a gender.
    for (let n = 1; n <= 6; n++) {
      const adult = n > 3;
      const s1 = await session('SYNTHETIC-A1', n, adult ? '18-24' : '15-17', adult ? 'female' : null);
      await db.query(`insert into quiz_results (session_id, phase, score, total, created_at) values ($1, 'pre', 2, 8, '2027-01-03 09:00:00+00')`, [s1]);
      await db.query(`insert into items_understood (session_id, item_id, check_correct, created_at) values ($1, 'spd', $2, '2027-01-04 09:00:00+00')`, [s1, n !== 2]);
      const s2 = await session('SYNTHETIC-A1', n, adult ? '18-24' : '15-17', adult ? 'female' : null);
      await db.query(`insert into scenario_results (session_id, scenario_id, mastery, completed, duration_s, co2_avoided_kg, solved_first_try, hints, created_at)
        values ($1, 's1', 100, true, 90, 0, $2, $3, '2027-01-10 09:00:00+00')`, [s2, n <= 3, n <= 3 ? 0 : 2]);
      await db.query(`insert into quiz_results (session_id, phase, score, total, created_at) values ($1, 'post', 6, 8, '2027-01-13 09:00:00+00')`, [s2]);
    }
    // Not exported: a test class, a session without a learner number, an opt-in adult without a class.
    const t = await session('SYNTHETIC-T9', 1, '18-24', 'male');
    await db.query(`insert into quiz_results (session_id, phase, score, total) values ($1, 'pre', 0, 8)`, [t]);
    const noNo = await session('SYNTHETIC-A1', null, '18-24', 'male');
    await db.query(`insert into quiz_results (session_id, phase, score, total) values ($1, 'pre', 0, 8)`, [noNo]);
    const optIn = await session(null, null, '18-24', 'male');
    await db.query(`insert into quiz_results (session_id, phase, score, total) values ($1, 'pre', 0, 8)`, [optIn]);

    const results = await db.exec(EXPORT_SQL);
    const rows = results.find((r) => r.fields.some((f) => f.name === 'record')).rows;
    assert.equal(rows.filter((r) => r.record === 'quiz').length, 12);
    assert.equal(rows.filter((r) => r.record === 'scenario').length, 6);
    assert.equal(rows.filter((r) => r.record === 'item').length, 6);
    assert.ok(rows.every((r) => r.cohort_code === 'SYNTHETIC-A1' && r.learner_no !== null));
    assert.ok(rows.every((r) => r.age_band !== '15-17' || r.gender === null));
    for (const r of rows) {
      assert.match(r.created_at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/);
      for (const id of sessions) assert.ok(!Object.values(r).includes(id), 'no session id in the export');
    }
    // The transaction was read-only and is closed: a write now works again (outside it).
    await db.exec(`insert into cohorts (code, name) values ('SYNTHETIC-B2', 'Synthetic class B')`);

    const a = analyse(rows);
    assert.equal(a.overall.n, 6);
    assert.equal(a.overall.preMean, 25);
    assert.equal(a.overall.postMean, 75);
    const s1 = a.rq2.scenarios.find((s) => s.id === 's1');
    assert.equal(s1.n, 6);
    assert.equal(s1.firstAttemptFirstTryPct, 50);
    const spd = a.rq6.items.find((i) => i.id === 'spd');
    assert.equal(spd.n, 6);
    assert.equal(spd.correctFirstTryPct, (100 * 5) / 6);
  } finally {
    await db.close();
  }
});

test('the export inside its read-only transaction refuses a write', { skip: PGlite ? false : '@electric-sql/pglite not installed' }, async () => {
  const db = new PGlite();
  try {
    await db.exec('create table t (x int)');
    const header = EXPORT_SQL.match(/start transaction[^;]*;/i)[0];
    await assert.rejects(db.exec(`${header} insert into t values (1); commit;`), /read-only transaction/);
  } finally {
    await db.close();
  }
});
