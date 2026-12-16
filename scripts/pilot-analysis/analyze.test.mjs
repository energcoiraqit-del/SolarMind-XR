// Tests for the pilot analysis script. Run: node --test scripts/pilot-analysis/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  pairLearners, wilcoxonSignedRank, cohenDz, normalisedGain, summarise, breakdown, analyse,
  renderMarkdown, parseCsv, loadExport, timeKey, midRanks, median, bootstrapCi, promising, MIN_CELL,
} from './analyze.mjs';

const here = dirname(fileURLToPath(import.meta.url));
let qid = 0;
const row = (o) => ({
  quiz_id: ++qid, session_id: `s${qid}`, cohort_code: 'FAKE-A1', is_test: false, learner_no: 1,
  age_band: '15-17', gender: null, phase: 'pre', score: 3, total: 8, created_at: '2027-01-03T09:00:00.000000Z', ...o,
});
const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

// --- pairing rules ---------------------------------------------------------

test('first pre-test and first post-test at or after it are paired; retakes ignored', () => {
  const r = pairLearners([
    row({ phase: 'pre', score: 2, created_at: '2027-01-03T09:00:00Z' }),
    row({ phase: 'pre', score: 8, created_at: '2027-01-05T09:00:00Z' }), // device change: second pre
    row({ phase: 'post', score: 6, created_at: '2027-01-13T09:00:00Z' }),
    row({ phase: 'post', score: 8, created_at: '2027-01-13T10:00:00Z' }), // retake
  ]);
  assert.equal(r.paired.length, 1);
  assert.equal(r.paired[0].preScore, 2);
  assert.equal(r.paired[0].postScore, 6);
  assert.equal(r.flags.multiplePre, 1);
  assert.equal(r.flags.multiplePost, 1);
});

test('a post-test before the first pre-test is skipped; the next one at or after it is used', () => {
  const r = pairLearners([
    row({ phase: 'post', score: 8, created_at: '2027-01-02T09:00:00Z' }),
    row({ phase: 'pre', score: 1, created_at: '2027-01-03T09:00:00Z' }),
    row({ phase: 'post', score: 5, created_at: '2027-01-03T09:00:00Z' }), // same instant counts ("at or after")
  ]);
  assert.equal(r.paired.length, 1);
  assert.equal(r.paired[0].postScore, 5);
});

test('equal timestamps are ordered by quiz id', () => {
  const r = pairLearners([
    row({ quiz_id: 20, phase: 'pre', score: 4 }),
    row({ quiz_id: 10, phase: 'pre', score: 1 }),
    row({ quiz_id: 30, phase: 'post', score: 7 }),
  ]);
  assert.equal(r.paired[0].preScore, 1);
});

test('pairing is by (cohort, learner number) across sessions; same number in another class is another learner', () => {
  const r = pairLearners([
    row({ cohort_code: 'FAKE-A1', learner_no: 4, phase: 'pre', session_id: 'x1' }),
    row({ cohort_code: 'FAKE-A1', learner_no: 4, phase: 'post', session_id: 'x2', created_at: '2027-01-12T09:00:00Z' }),
    row({ cohort_code: 'FAKE-B2', learner_no: 4, phase: 'post', created_at: '2027-01-12T09:00:00Z' }),
  ]);
  assert.equal(r.paired.length, 1);
  assert.equal(r.flags.postWithoutPre, 1);
});

test('dropouts, only-earlier post, test classes, missing learner number and bad totals', () => {
  const r = pairLearners([
    row({ learner_no: 1, phase: 'pre' }), // dropout
    row({ learner_no: 2, phase: 'post', created_at: '2027-01-02T09:00:00Z' }),
    row({ learner_no: 2, phase: 'pre' }), // only post is earlier -> dropout
    row({ cohort_code: 'FAKE-TEST', is_test: 't', phase: 'pre' }),
    row({ cohort_code: 'FAKE-TEST', is_test: 'true', phase: 'post', created_at: '2027-01-12T09:00:00Z' }),
    row({ cohort_code: null, learner_no: null, phase: 'post' }),
    row({ learner_no: 3, phase: 'pre', total: 10, score: 3 }),
    row({ learner_no: 3, phase: 'mid' }),
  ]);
  assert.equal(r.paired.length, 0);
  assert.equal(r.flags.preWithoutPost, 2);
  assert.equal(r.flags.postOnlyBeforePre, 1);
  assert.deepEqual(r.excluded, { testCohort: 2, notInCohortList: 0, noLearnerNumber: 1, badTotalOrScore: 1, badPhase: 1 });
  assert.deepEqual(r.testCohorts, ['FAKE-TEST']);
});

test('cohort filter and gender only kept for 18+', () => {
  const r = pairLearners([
    row({ learner_no: 1, age_band: '15-17', gender: 'female', phase: 'pre' }),
    row({ learner_no: 1, age_band: '15-17', gender: 'female', phase: 'post', created_at: '2027-01-12T09:00:00Z' }),
    row({ learner_no: 2, age_band: '18-24', gender: 'female', phase: 'pre' }),
    row({ learner_no: 2, age_band: '18-24', gender: 'female', phase: 'post', created_at: '2027-01-12T09:00:00Z' }),
    row({ cohort_code: 'FAKE-C3', phase: 'pre' }),
  ], { cohorts: ['FAKE-A1'] });
  assert.equal(r.paired.length, 2);
  assert.equal(r.paired[0].gender, null);
  assert.equal(r.paired[1].gender, 'female');
  assert.equal(r.excluded.notInCohortList, 1);
});

// --- suppression -------------------------------------------------------------

const learner = (ageBand, pre, post, gender = null) => ({ ageBand, gender, preScore: pre, postScore: post, prePct: 12.5 * pre, postPct: 12.5 * post });

test(`breakdown suppresses groups below ${MIN_CELL}, shows groups of exactly ${MIN_CELL}, and hides a second group when one is small`, () => {
  // Two small groups: the total cannot reveal either one, so no second group is hidden.
  const two = breakdown([
    ...Array.from({ length: 5 }, () => learner('15-17', 2, 6)),
    ...Array.from({ length: 4 }, () => learner('18-24', 2, 6)),
    ...Array.from({ length: 2 }, () => learner('25+', 2, 6)),
  ], (l) => l.ageBand, ['15-17', '18-24', '25+', 'not given']);
  assert.equal(two[0].suppressed, false);
  assert.equal(two[0].n, 5);
  assert.equal(two[1].suppressed, true);
  assert.equal(two[1].n, null); // the small n itself is not kept
  assert.equal(two[1].preMean, undefined);
  assert.equal(two[2].n, null);
  assert.deepEqual(two[3], { label: 'not given', suppressed: true, n: 0 });

  // One small group (4): total - others would reveal it, so the smallest visible group (5) is hidden too.
  const one = breakdown([
    ...Array.from({ length: 6 }, () => learner('15-17', 2, 6)),
    ...Array.from({ length: 4 }, () => learner('18-24', 2, 6)),
    ...Array.from({ length: 5 }, () => learner('25+', 2, 6)),
  ], (l) => l.ageBand, ['15-17', '18-24', '25+']);
  assert.equal(one[0].suppressed, false);
  assert.equal(one[1].suppressed, true);
  assert.deepEqual(one[2], { label: '25+', suppressed: true, secondary: true, n: null });
  const md = renderMarkdown({ ...analyse([]), byAge: one });
  assert.match(md, /\| 18-24 \| <5 \(suppressed\) \|/);
  assert.match(md, /\| 25\+ \| suppressed \(protects a group under 5\) \|/);
  assert.match(md, /\| 15-17 \| 6 \| 25\.0 \| 75\.0 \|/);
});

test('overall results are suppressed when fewer than 5 learners are paired', () => {
  const rows = [];
  for (let n = 1; n <= 4; n++) {
    rows.push(row({ learner_no: n, phase: 'pre', score: 1 }));
    rows.push(row({ learner_no: n, phase: 'post', score: 7, created_at: '2027-01-12T09:00:00Z' }));
  }
  const md = renderMarkdown(analyse(rows));
  assert.match(md, /Fewer than 5 paired learners: results are suppressed/);
  assert.doesNotMatch(md, /Pre-test mean %/);
});

// --- statistics on known values -----------------------------------------------

test('Wilcoxon: all 5 differences positive gives exact p = 2/32', () => {
  const w = wilcoxonSignedRank([1, 2, 3, 4, 5]);
  assert.equal(w.wPlus, 15);
  assert.equal(w.wMinus, 0);
  close(w.p, 0.0625);
  assert.equal(w.r, 1);
});

test('Wilcoxon: matches the SciPy documentation example (statistic 24, exact p 0.041259765625)', () => {
  const d = [6, 8, 14, 16, 23, 24, 28, 29, 41, -48, 49, 56, 60, -67, 75];
  const w = wilcoxonSignedRank(d);
  assert.equal(w.statistic, 24);
  close(w.p, 0.041259765625, 1e-12);
});

test('Wilcoxon: ties get mid-ranks, zeros are dropped, exact p under ties', () => {
  // |d| = 1,1,1,2 -> ranks 2,2,2,4; W+ = 8, W- = 2; P(W+ >= 8) = 4/16 -> two-sided 0.5
  const w = wilcoxonSignedRank([1, 0, 1, -1, 2, 0]);
  assert.equal(w.zeros, 2);
  assert.equal(w.n, 4);
  assert.equal(w.wPlus, 8);
  assert.equal(w.wMinus, 2);
  close(w.p, 0.5);
  close(w.r, 0.6);
  assert.deepEqual(midRanks([3, 1, 3, 2]), [3.5, 1, 3.5, 2]);
});

test('Wilcoxon: no non-zero differences gives no p-value', () => {
  assert.equal(wilcoxonSignedRank([0, 0]).p, null);
});

test("Cohen's d_z, normalised gain, median", () => {
  close(cohenDz([1, 2, 3, 4, 5]), 3 / Math.sqrt(2.5));
  close(normalisedGain(50, 75), 0.5);
  close(normalisedGain(87.5, 75), -1);
  assert.equal(normalisedGain(100, 100), null);
  assert.equal(median([4, 1, 3, 2]), 2.5);
});

test('summary: means, gain, mastery (>= 7 of 8), g with pre = 100% left out', () => {
  const paired = [learner(null, 2, 6), learner(null, 4, 7), learner(null, 8, 8), learner(null, 0, 8), learner(null, 6, 5)];
  const s = summarise(paired);
  close(s.preMean, (25 + 50 + 100 + 0 + 75) / 5);
  close(s.postMean, (75 + 87.5 + 100 + 100 + 62.5) / 5);
  assert.equal(s.masteryN, 3);
  close(s.masteryPct, 60);
  assert.equal(s.gUndefined, 1);
  close(s.meanG, ((50 / 75) + (37.5 / 50) + 1 + (-12.5 / 25)) / 4);
  assert.equal(s.medianGain, 37.5);
});

test('bootstrap is deterministic and the threshold rule follows protocol 10.8', () => {
  const xs = [0, 12.5, 25, 25, 37.5, 50, 12.5, 25];
  assert.deepEqual(bootstrapCi(xs, median), bootstrapCi(xs, median));
  assert.deepEqual(promising({ medianGain: 25, medianGainCi: [12.5, 37.5], meanG: 0.3 }), { medianOk: true, gOk: true, met: true });
  assert.equal(promising({ medianGain: 25, medianGainCi: [0, 37.5], meanG: 0.5 }).met, false);
  assert.equal(promising({ medianGain: 25, medianGainCi: [12.5, 37.5], meanG: 0.29 }).met, false);
});

// --- input formats -------------------------------------------------------------

test('CSV parsing, psql boolean and timestamp formats', () => {
  const rows = parseCsv('﻿quiz_id,cohort_code,is_test,phase,note\r\n1,FAKE-A1,f,pre,"a, ""b"""\r\n2,FAKE-T,t,post,\r\n');
  assert.equal(rows.length, 2);
  assert.equal(rows[0].note, 'a, "b"');
  assert.equal(rows[1].is_test, 't');
  assert.equal(timeKey('2027-01-03 09:00:00.12+00'), '2027-01-03T09:00:00.120000Z');
  assert.equal(timeKey('2027-01-03T09:00:00.123456Z'), '2027-01-03T09:00:00.123456Z');
  assert.equal(timeKey('2027-01-03T12:00:00+03:00'), '2027-01-03T09:00:00.000000Z');
});

test('sample-data.json is marked FAKE and produces a full, deterministic report', () => {
  const { rows, sha256, fake } = loadExport(join(here, 'sample-data.json'));
  assert.equal(fake, true);
  const a = renderMarkdown(analyse(rows), { fake, sha256 });
  const b = renderMarkdown(analyse(rows), { fake, sha256 });
  assert.equal(a, b);
  assert.match(a, /SYNTHETIC \(FAKE\) DATA/);
  assert.doesNotMatch(a, /FAKE-A1#/); // learner keys are never printed
});
