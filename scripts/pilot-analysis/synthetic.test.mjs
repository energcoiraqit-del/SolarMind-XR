// Known-answer tests on the SYNTHETIC fixture (fixtures/make-synthetic.mjs).
// Every expected number below is worked out by hand from the fixture design.
// Run: node --test scripts/pilot-analysis/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import {
  loadExport, analyse, fillQ22, readQ22Template, countWords, renderMarkdown, renderMarkdownAr, renderQ22,
  resultsJson, wilcoxonSignedRank, suppressGroups, readChecklist, main, EOI_ANSWERS_PATH,
} from './analyze.mjs';

// The Q22 template lives with the funding proposal, which is not part of this repository.
const noTemplate = !existsSync(EOI_ANSWERS_PATH) && 'the Q22 template file is not in this repository';

const here = dirname(fileURLToPath(import.meta.url));
const fx = (f) => join(here, 'fixtures', f);
const checklist = JSON.parse(readFileSync(fx('synthetic-checklist.json'), 'utf8'));
const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

const fromJson = loadExport(fx('synthetic-pilot.json'));
const fromCsv = loadExport(fx('synthetic-pilot.csv'));
const R = analyse(fromJson.rows, { checklist });

test('fixtures are labelled synthetic and live outside data/', () => {
  assert.equal(fromJson.fake, true);
  assert.equal(fromCsv.fake, true);
  assert.ok(checklist.SYNTHETIC);
  assert.ok(!fx('x').includes(`${join('pilot-analysis', 'data')}`));
});

test('pairing on the fixture: 13 with a pre-test, 12 paired, 1 dropout, 1 post-only, flags, test class excluded', () => {
  assert.equal(R.learnersWithPre, 13);
  assert.equal(R.overall.n, 12);
  assert.equal(R.pairing.flags.preWithoutPost, 1);
  assert.equal(R.pairing.flags.postWithoutPre, 1);
  assert.equal(R.pairing.flags.multiplePre, 1);
  assert.equal(R.pairing.flags.multiplePost, 1);
  assert.equal(R.pairing.excluded.testCohort, 2);
  // Learner 1: first pre (2) and first post at/after it (6), not the retakes (7, 8).
  const l1 = R.pairing.paired.find((l) => l.key === 'SYNTHETIC-A1#1');
  assert.equal(l1.preScore, 2);
  assert.equal(l1.postScore, 6);
});

test('RQ1 on the fixture matches the hand calculation', () => {
  const s = R.overall;
  // pre scores sum 40, post scores sum 71, over 12 learners, 8 questions.
  close(s.preMean, (100 * 40) / (12 * 8));
  close(s.postMean, (100 * 71) / (12 * 8));
  close(s.meanGain, (100 * 31) / (12 * 8));
  // gains (points): -12.5, 0, 0, 12.5, 25, 37.5, 50 x5, 75 -> median (37.5 + 50) / 2
  close(s.medianGain, 43.75);
  // mastery: post >= 7 for learners 2, 6, 8, 10, 11
  assert.equal(s.masteryN, 5);
  // g per learner (score units: (post - pre) / (8 - pre)); learner 11 has pre = 8 -> undefined
  const g = [4 / 6, 4 / 5, 2 / 4, 4 / 7, 0, 6 / 6, -1 / 5, 4 / 4, 4 / 8, 1 / 2, 3 / 6];
  close(s.meanG, g.reduce((a, b) => a + b, 0) / g.length);
  assert.equal(s.gUndefined, 1);
  close(s.classG, 31 / 56); // (71 - 40) / (96 - 40)
  // d_z: differences 4,4,2,4,0,6,-1,4,4,1,0,3 (scale-free)
  close(s.dz, (31 / 12) / Math.sqrt((131 - 961 / 12) / 11));
});

test('Wilcoxon on the fixture, by hand: |d| ranks 1.5,1.5,3,4,7x5,10; W- = 1.5; exact p = 2*3/1024', () => {
  const w = R.overall.wilcoxon;
  assert.equal(w.n, 10);
  assert.equal(w.zeros, 2);
  assert.equal(w.wMinus, 1.5);
  assert.equal(w.wPlus, 53.5);
  // Sign patterns with W- <= 1.5: none negative, or only one of the two rank-1.5 values -> 3 of 2^10.
  close(w.p, 6 / 1024, 1e-12);
  close(w.r, 52 / 55);
  // Normal approximation, tie-corrected: var = 10*11*21/24 - (6 + 120)/48
  const z = (53.5 - 27.5) / Math.sqrt(96.25 - 126 / 48);
  close(w.zApprox, z);
  close(w.pApprox, 0.0072, 2e-4);
});

test('Wilcoxon normal approximation matches the SciPy documentation example (approx p 0.0409)', () => {
  const w = wilcoxonSignedRank([6, 8, 14, 16, 23, 24, 28, 29, 41, -48, 49, 56, 60, -67, 75]);
  // no ties: z = (96 - 60) / sqrt(310); two-sided p = erfc(|z| / sqrt 2)
  close(w.zApprox, 36 / Math.sqrt(310));
  close(w.pApprox, 0.040888, 5e-6);
});

test('threshold verdict on the fixture is deterministic', () => {
  const again = analyse(fromJson.rows, { checklist });
  assert.deepEqual(again.overall.medianGainCi, R.overall.medianGainCi);
  assert.equal(R.verdict.gOk, true);
  assert.equal(R.verdict.met, R.verdict.medianOk && R.verdict.gOk);
});

test('k = 5: age table hides 25+ (1 learner) and also 18-24 (complementary); sex table all hidden', () => {
  const byAge = Object.fromEntries(R.byAge.map((g) => [g.label, g]));
  assert.equal(byAge['15-17'].suppressed, false);
  assert.equal(byAge['15-17'].n, 6);
  assert.equal(byAge['25+'].suppressed, true);
  assert.equal(byAge['25+'].n, null);
  assert.equal(byAge['18-24'].secondary, true);
  assert.equal(byAge['18-24'].preMean, undefined);
  assert.deepEqual(byAge['not given'], { label: 'not given', suppressed: true, n: 0 });
  assert.ok(R.bySex.every((g) => g.suppressed));
  const md = renderMarkdown(R, { fake: true });
  assert.doesNotMatch(md, /\| 18-24 \| 5 \|/);
});

test('suppressGroups: no second group when two groups are small, none when nothing is small', () => {
  const two = suppressGroups([{ label: 'a', n: 2 }, { label: 'b', n: 3 }, { label: 'c', n: 9 }]);
  assert.equal(two[2].suppressed, false);
  const none = suppressGroups([{ label: 'a', n: 5 }, { label: 'b', n: 0 }]);
  assert.equal(none[0].suppressed, false);
  assert.equal(none[1].n, 0);
});

test('RQ2 on the fixture: s1 first-try 2/6 -> 4/6, median hints 1.5 -> 0; s2 (3 learners) suppressed', () => {
  const s1 = R.rq2.scenarios.find((s) => s.id === 's1');
  assert.equal(s1.n, 6);
  assert.equal(s1.repeated, 3);
  close(s1.firstAttemptFirstTryPct, 100 * 2 / 6);
  close(s1.lastAttemptFirstTryPct, 100 * 4 / 6);
  assert.equal(s1.firstAttemptMedianHints, 1.5);
  assert.equal(s1.lastAttemptMedianHints, 0);
  assert.equal(s1.firstAttemptMedianSeconds, 135);
  assert.deepEqual(R.rq2.scenarios.find((s) => s.id === 's2'), { id: 's2', suppressed: true, n: null });
  assert.deepEqual(R.rq2.scenarios.find((s) => s.id === 's3'), { id: 's3', suppressed: true, n: 0 });
});

test('RQ6 on the fixture: spd 4 of 5 correct (first answer kept, null ignored); lfp suppressed', () => {
  const spd = R.rq6.items.find((i) => i.id === 'spd');
  assert.equal(spd.n, 5);
  assert.equal(spd.understood, 6);
  close(spd.correctFirstTryPct, 80);
  const lfp = R.rq6.items.find((i) => i.id === 'lfp');
  assert.equal(lfp.suppressed, true);
  assert.equal(lfp.n, null);
  assert.equal(lfp.understood, null);
});

test('CSV (psql t/f, empty = NULL) and JSON give the same results', () => {
  const C = analyse(fromCsv.rows, { checklist });
  assert.deepEqual(C.overall, R.overall);
  assert.deepEqual(C.rq2, { ...R.rq2, excluded: C.rq2.excluded });
  assert.deepEqual(C.rq6.items, R.rq6.items);
  assert.equal(C.pairing.excluded.testCohort, 0); // export.sql never exports test classes
});

test('checklist: female share, RQ3, RQ5 with k = 5', () => {
  const c = R.checklist;
  close(c.femalePct, 100 * 6 / 14);
  close(c.feedbackUsefulPct, 100 * 10 / 12);
  close(c.sessionsDeliveredPct, 87.5);
  const small = readChecklist({ girls: 3, boys: 20, feedback: { responses: 4, usefulAgree: 4 } });
  assert.equal(small.femaleSuppressed, true);
  assert.equal(small.femalePct, null);
  assert.equal(small.feedbackUsefulPct, null);
});

test('Q22: every number placeholder is filled, word count within 50-150, threshold-aware', { skip: noTemplate }, () => {
  const tpl = readQ22Template();
  const q = fillQ22(R, tpl);
  assert.equal(q.blocked, false);
  assert.equal(q.values.PRE, '41.7');
  assert.equal(q.values.POST, '74.0');
  assert.equal(q.values.g, '0.53');
  assert.equal(q.values.p, '0.006');
  assert.equal(q.values.N, 14);
  assert.equal(q.values.n, 7);
  assert.equal(q.values.x, '42.9');
  assert.match(q.text, /rose from 41\.7% to 74\.0%/);
  assert.match(q.text, /normalised gain 0\.53; Wilcoxon p = 0\.006/);
  assert.match(q.text, /12 trainees had both tests/);
  // Host name and date are filled by hand ([TO CONFIRM: ...]); every other placeholder must be filled.
  assert.doesNotMatch(q.text.replace(/\[QUALITATIVE[^\]]*\]/, '').replace(/\[TO CONFIRM: (?:name|date)\]/g, ''), /\[[^\]]+\]/);
  assert.equal(q.words, countWords(q.text));
  assert.ok(q.ok);
  assert.equal(q.roomForQualitative, tpl.max - q.wordsWithoutQualitative);
  assert.match(renderQ22(q), /Counted: \d+ words/);
});

test('Q22: under 5 paired is blocked; adults-only template; under-18 records flagged as a deviation; no rise', { skip: noTemplate }, () => {
  const tpl = readQ22Template();
  const few = analyse(fromJson.rows.filter((r) => r.record !== 'quiz' || [1, 2, 3, 4].includes(r.learner_no)));
  assert.equal(fillQ22(few, tpl).blocked, true);
  const c1 = fillQ22(analyse(fromJson.rows, { checklist: { ...checklist, age15to17: 3 } }), tpl);
  assert.doesNotMatch(c1.text, /15 to 17/);
  assert.ok(c1.warnings.some((w) => /protocol deviation/.test(w)));
  const c0 = fillQ22(analyse(fromJson.rows, { checklist: { ...checklist, age15to17: 0, under18Postponed: true } }), tpl);
  assert.match(c0.text, /aged 18 to 24 \(42\.9% female/);
  assert.ok(!c0.warnings.some((w) => /protocol deviation/.test(w)));
  // Swap pre and post: the score falls, so "rose" must not be written.
  const flipped = fromJson.rows.map((r) => (r.record === 'quiz' && r.phase ? { ...r, phase: r.phase === 'pre' ? 'post' : 'pre', created_at: r.phase === 'pre' ? r.created_at.replace('2027-01-0', '2027-01-2') : r.created_at } : r));
  const down = fillQ22(analyse(flipped, { checklist }), tpl);
  assert.doesNotMatch(down.text ?? '', /rose from/);
});

test('Q22 word count agrees with scripts/check-eoi-limits.py (when Python is available)', { skip: noTemplate }, (t) => {
  const py = ['python', 'python3', 'py'].find((p) => spawnSync(p, ['--version']).status === 0);
  if (!py) return t.skip('python not found');
  const q = fillQ22(R, readQ22Template());
  const dir = mkdtempSync(join(tmpdir(), 'q22-'));
  try {
    const f = join(dir, 'answers.md');
    writeFileSync(f, `<!-- answer id="Q22-after" min="50" max="150" unit="words" -->\n\`\`\`text\n${q.text}\n\`\`\`\nCounted: ${q.words} words, ${q.text.length} characters.\n`, 'utf8');
    const r = spawnSync(py, [resolve(here, '..', 'check-eoi-limits.py'), f], { encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /ALL OK/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('outputs never contain learner keys; Arabic report is complete; CLI writes all four files', () => {
  const meta = { fake: true, input: 'synthetic-pilot.json', sha256: fromJson.sha256 };
  const json = JSON.stringify(resultsJson(R, meta));
  const ar = renderMarkdownAr(R, meta);
  for (const out of [json, renderMarkdown(R, meta), ar]) assert.doesNotMatch(out, /SYNTHETIC-A1#\d/);
  assert.match(ar, /بيانات اصطناعية/);
  assert.match(ar, /W\+ = 53\.5/);
  assert.doesNotMatch(ar, /نائبة/);
  assert.equal(JSON.parse(json).synthetic, true);
  const dir = mkdtempSync(join(tmpdir(), 'pilot-out-'));
  try {
    const log = [];
    const orig = process.stdout.write.bind(process.stdout);
    process.stdout.write = (s) => { log.push(String(s)); return true; };
    let code;
    try { code = main([fx('synthetic-pilot.csv'), '--checklist', fx('synthetic-checklist.json'), '--outdir', dir]); } finally { process.stdout.write = orig; }
    assert.equal(code, 0);
    for (const f of ['results.json', 'report.en.md', 'report.ar.md', ...(noTemplate ? [] : ['q22.txt'])]) assert.ok(existsSync(join(dir, f)), f);
    if (!noTemplate) assert.match(log.join(''), /SYNTHETIC DATA: do not paste/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
