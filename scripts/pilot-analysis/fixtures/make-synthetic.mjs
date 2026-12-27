#!/usr/bin/env node
// Writes the SYNTHETIC fixtures in this folder. Hand-designed so that every
// expected number can be worked out on paper (see the "expected" block and the
// tests in ../analyze.test.mjs). No real person, no real class, no real school.
//
//   node scripts/pilot-analysis/fixtures/make-synthetic.mjs
//
// Never put real data in fixtures/. Real exports go to ../data/ (gitignored).

import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const COLS = ['record', 'row_id', 'cohort_code', 'is_test', 'learner_no', 'age_band', 'gender', 'phase', 'score', 'total',
  'scenario_id', 'solved_first_try', 'hints', 'seconds', 'item_id', 'check_correct', 'created_at'];
const C = 'SYNTHETIC-A1'; // synthetic class code (the word also marks a CSV as synthetic)
const T = 'SYNTHETIC-T9'; // synthetic TEST class (must be excluded)

let id = 0;
const rows = [];
const add = (o) => rows.push(Object.fromEntries(COLS.map((k) => [k, k in o ? o[k] : null])));
const ts = (day, hh, mm = 0) => `2027-01-${String(day).padStart(2, '0')}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00.000000Z`;

// learner: [age band, gender (18+ only), pre score, post score]
const L = {
  1: ['15-17', null, 2, 6],
  2: ['15-17', null, 3, 7],
  3: ['15-17', null, 4, 6],
  4: ['15-17', null, 1, 5],
  5: ['15-17', null, 5, 5],
  6: ['15-17', null, 2, 8],
  7: ['18-24', 'female', 3, 2],
  8: ['18-24', 'female', 4, 8],
  9: ['18-24', 'female', 0, 4],
  10: ['18-24', 'male', 6, 7],
  11: ['18-24', 'male', 8, 8],
  12: ['25+', null, 2, 5],
};
const quiz = (n, phase, score, when, extra = {}) => {
  const [age, gender] = L[n] ?? ['15-17', null];
  add({ record: 'quiz', row_id: ++id, cohort_code: C, is_test: false, learner_no: n, age_band: age, gender, phase, score, total: 8, created_at: when, ...extra });
};

// Pre-tests on 3/1/2027, post-tests on 13/1/2027.
for (const n of Object.keys(L).map(Number)) quiz(n, 'pre', L[n][2], ts(3, 9, n));
for (const n of Object.keys(L).map(Number)) quiz(n, 'post', L[n][3], ts(13, 10, n));
// Learner 1: a second pre-test after a device change (flag, ignored) and a post-test retake (flag, ignored).
quiz(1, 'pre', 7, ts(5, 9));
quiz(1, 'post', 8, ts(13, 11));
// Learner 13: pre-test only (dropout). Learner 14: post-test only (not analysed).
add({ record: 'quiz', row_id: ++id, cohort_code: C, is_test: false, learner_no: 13, age_band: '15-17', phase: 'pre', score: 3, total: 8, created_at: ts(3, 9, 30) });
add({ record: 'quiz', row_id: ++id, cohort_code: C, is_test: false, learner_no: 14, age_band: '18-24', gender: 'male', phase: 'post', score: 6, total: 8, created_at: ts(13, 10, 30) });
// Test class rows (excluded and counted). export.sql already filters these; older exports may carry them.
add({ record: 'quiz', row_id: ++id, cohort_code: T, is_test: true, learner_no: 1, age_band: '18-24', phase: 'pre', score: 0, total: 8, created_at: ts(2, 9) });
add({ record: 'quiz', row_id: ++id, cohort_code: T, is_test: true, learner_no: 1, age_band: '18-24', phase: 'post', score: 8, total: 8, created_at: ts(2, 10) });

// RQ2, scenario s1: learners 1-6. First attempts on 10/1, second attempts (learners 3, 4, 5) on 12/1.
const sc = (n, sid, first, hints, secs, when) => add({ record: 'scenario', row_id: ++id, cohort_code: C, is_test: false, learner_no: n, age_band: L[n][0], gender: L[n][1], scenario_id: sid, solved_first_try: first, hints, seconds: secs, created_at: when });
[[1, true, 0, 60], [2, true, 0, 80], [3, false, 2, 200], [4, false, 1, 150], [5, false, 3, 240], [6, false, 2, 120]]
  .forEach(([n, f, h, s]) => sc(n, 's1', f, h, s, ts(10, 9, n)));
[[3, true, 0, 50], [4, true, 0, 70], [5, false, 1, 90]].forEach(([n, f, h, s]) => sc(n, 's1', f, h, s, ts(12, 9, n)));
// s2: only 3 learners, so it is suppressed.
[[7, true, 0, 40], [8, false, 1, 90], [9, true, 0, 30]].forEach(([n, f, h, s]) => sc(n, 's2', f, h, s, ts(10, 11, n)));

// RQ6, item spd: learners 1-6; learner 6 understood it but never answered (null).
const it = (n, item, correct, when) => add({ record: 'item', cohort_code: C, is_test: false, learner_no: n, age_band: L[n][0], gender: L[n][1], item_id: item, check_correct: correct, created_at: when });
[[1, true], [2, true], [3, true], [4, false], [5, true], [6, null]].forEach(([n, c]) => it(n, 'spd', c, ts(4, 9, n)));
it(1, 'spd', false, ts(6, 9)); // later session: the first answer (true) still counts
// item lfp: 4 learners, so it is suppressed.
[[1, true], [2, false], [3, true], [4, true]].forEach(([n, c]) => it(n, 'lfp', c, ts(4, 10, n)));

const NOTE = 'SYNTHETIC DATA for testing scripts/pilot-analysis/analyze.mjs. Hand-designed, no real person, class or school. Never report these numbers.';
writeFileSync(join(here, 'synthetic-pilot.json'), `${JSON.stringify({ SYNTHETIC: NOTE, FAKE_DATA: NOTE, generated_by: 'fixtures/make-synthetic.mjs', rows }, null, 1)}\n`);

const cell = (v) => (v === null || v === undefined ? '' : typeof v === 'boolean' ? (v ? 't' : 'f') : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
// CSV as psql --csv writes it (t/f booleans, empty = NULL). The first header line marks it SYNTHETIC.
const csvRows = rows.filter((r) => !r.is_test); // export.sql never exports test classes
writeFileSync(join(here, 'synthetic-pilot.csv'), `${COLS.join(',')}\n${csvRows.map((r) => COLS.map((k) => cell(r[k])).join(',')).join('\n')}\n`);

writeFileSync(join(here, 'synthetic-checklist.json'), `${JSON.stringify({
  SYNTHETIC: NOTE,
  school: 'SYNTHETIC SCHOOL',
  datesDelivered: '3/1/2027 - 14/1/2027',
  invited: 16,
  consented: 14,
  participants: 14,
  age15to17: 7,
  age18to24: 6,
  girls: 6,
  boys: 8,
  under18Postponed: false,
  sessionsPlanned: 8,
  sessionsDelivered: 7,
  minutesLost: 35,
  feedback: { responses: 12, usefulAgree: 10, safeAgree: 11 },
  safeguardingIncidents: 0,
}, null, 1)}\n`);

console.log(`wrote ${rows.length} rows (${csvRows.length} in the CSV) and the checklist to ${here}`);
