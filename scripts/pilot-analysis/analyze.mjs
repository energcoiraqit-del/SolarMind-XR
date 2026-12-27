#!/usr/bin/env node
// SolarMind-XR pilot analysis (RQ1, RQ2, RQ4, RQ6 from the export; RQ3, RQ5
// and the sample counts from the trainer checklist).
//
// Implements section 10 of docs/proposal/10-pilot-protocol.md on the anonymous
// export produced by scripts/pilot-analysis/export.sql (see README.md). Node
// built-ins only, no network, deterministic (fixed bootstrap seed, stable sort
// keys, no clock).
//
//   node scripts/pilot-analysis/analyze.mjs <export.json|export.csv> [--checklist checklist.json]
//        [--outdir DIR] [--out report.md] [--json result.json] [--cohorts A,B]
//
// FREEZE: this file must be frozen (git commit id recorded in the report)
// before the first pilot day, 3/1/2027, like the protocol itself.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename, resolve, dirname, join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

export const SCRIPT_VERSION = '1.1.0';
const HERE = dirname(fileURLToPath(import.meta.url));
export const EOI_ANSWERS_PATH = resolve(HERE, '..', '..', 'docs', 'proposal', '12-eoi-form-answers.md');
export const SCENARIO_IDS = ['s1', 's2', 's3', 's4', 's5'];
export const FORM_TOTAL = 8; // protocol section 8: fixed 8-question form
export const MASTERY_MIN_SCORE = 7; // protocol: post >= 80%, i.e. at least 7 of 8
export const MIN_CELL = 5; // protocol: groups smaller than 5 are not shown
export const BOOTSTRAP_B = 10000;
export const BOOTSTRAP_SEED = 20270103; // first pilot day, fixed for reproducibility
export const PROMISING_G = 0.3; // protocol section 10.8

// ---------------------------------------------------------------------------
// Input parsing
// ---------------------------------------------------------------------------

/** Minimal RFC 4180 CSV parser (quotes, doubled quotes, CRLF). Returns objects keyed by the header. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  let i = 0;
  if (text.charCodeAt(0) === 0xfeff) i = 1; // BOM
  for (; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false;
      } else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else field += ch;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  if (!rows.length) return [];
  const header = rows[0].map((h) => h.trim());
  return rows.slice(1).map((r) => Object.fromEntries(header.map((h, k) => [h, r[k] ?? ''])));
}

/** Reads a .json (array, or { rows: [...] }) or .csv export into raw row objects. */
export function loadExport(path) {
  const text = readFileSync(path, 'utf8');
  if (/\.json$/i.test(path)) {
    const data = JSON.parse(text);
    const rows = Array.isArray(data) ? data : data.rows;
    if (!Array.isArray(rows)) throw new Error('JSON export must be an array of rows or an object with a "rows" array');
    return { rows, sha256: createHash('sha256').update(text).digest('hex'), fake: Boolean(!Array.isArray(data) && data.FAKE_DATA) };
  }
  return { rows: parseCsv(text), sha256: createHash('sha256').update(text).digest('hex'), fake: /FAKE|SYNTHETIC/.test(text.slice(0, 200)) };
}

const toBool = (v) => v === true || ['t', 'true', '1', 'yes'].includes(String(v ?? '').trim().toLowerCase());
const blank = (v) => v === null || v === undefined || String(v).trim() === '' || String(v).trim().toUpperCase() === 'NULL';
const toInt = (v) => (blank(v) ? null : Number.parseInt(String(v), 10));
/** true / false / null (null = not answered). Accepts psql t/f. */
const toTri = (v) => (blank(v) ? null : toBool(v));

/** Kind of an export row: 'quiz' (default, also for older quiz-only exports), 'scenario' or 'item'. */
export const recordOf = (r) => (blank(r.record) ? 'quiz' : String(r.record).trim());

/** Splits a long-format export (export.sql) into its three record kinds. */
export function splitRecords(rows) {
  const out = { quiz: [], scenario: [], item: [], unknown: 0 };
  for (const r of rows) {
    const k = recordOf(r);
    if (k === 'quiz' || k === 'scenario' || k === 'item') out[k].push(r);
    else out.unknown++;
  }
  return out;
}

/**
 * Sortable UTC time key with microseconds: "YYYY-MM-DDTHH:MM:SS.ffffffZ".
 * Accepts the README export format, psql text output ("2027-01-03 09:00:00.123456+00")
 * and any string Date.parse understands (then the microseconds are 000).
 */
export function timeKey(v) {
  const s = String(v ?? '').trim();
  const m = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})(?:\.(\d{1,6}))?(Z|[+-]00(?::?00)?)$/.exec(s);
  if (m) return `${m[1]}T${m[2]}.${(m[3] ?? '').padEnd(6, '0')}Z`;
  const ms = Date.parse(s);
  if (Number.isNaN(ms)) throw new Error(`unreadable created_at: "${s}"`);
  return new Date(ms).toISOString().replace(/\.(\d{3})Z$/, '.$1000Z');
}

/** Normalises one export row. Returns null fields where the export had NULL. */
export function normaliseRow(r) {
  return {
    quizId: toInt(blank(r.quiz_id) ? r.row_id : r.quiz_id),
    sessionId: blank(r.session_id) ? null : String(r.session_id),
    cohort: blank(r.cohort_code) ? null : String(r.cohort_code).trim(),
    isTest: toBool(r.is_test),
    learnerNo: toInt(r.learner_no),
    ageBand: blank(r.age_band) ? null : String(r.age_band).trim(),
    gender: blank(r.gender) ? null : String(r.gender).trim(),
    phase: String(r.phase ?? '').trim(),
    score: toInt(r.score),
    total: toInt(r.total),
    t: timeKey(r.created_at),
  };
}

// ---------------------------------------------------------------------------
// Pairing (protocol section 8 "First pre-test and first post-test", 10.7)
// ---------------------------------------------------------------------------

const byTime = (a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : (a.quizId ?? 0) - (b.quizId ?? 0));

/**
 * Applies the exclusion and pairing rules.
 *  - rows of is_test cohorts are dropped (cohorts.is_test, migration 20261215000000);
 *  - optional cohort allow-list;
 *  - rows without cohort or learner number cannot be paired (explore / adult opt-in);
 *  - rows whose total is not 8, or score outside 0..8, or unknown phase, are dropped;
 *  - learner = (cohort, learner number);
 *  - pre = the learner's FIRST pre-test (created_at, then quiz id);
 *  - post = the FIRST post-test taken at or after that pre-test;
 *  - more than one pre or post for a learner is flagged and counted.
 */
export function pairLearners(rawRows, { cohorts = null } = {}) {
  const excluded = { testCohort: 0, notInCohortList: 0, noLearnerNumber: 0, badTotalOrScore: 0, badPhase: 0 };
  const testCohorts = new Set();
  const byLearner = new Map();
  for (const raw of rawRows) {
    const r = normaliseRow(raw);
    if (r.isTest) { excluded.testCohort++; if (r.cohort) testCohorts.add(r.cohort); continue; }
    if (cohorts && !cohorts.includes(r.cohort)) { excluded.notInCohortList++; continue; }
    if (!r.cohort || r.learnerNo === null || !(r.learnerNo >= 1 && r.learnerNo <= 60)) { excluded.noLearnerNumber++; continue; }
    if (r.phase !== 'pre' && r.phase !== 'post') { excluded.badPhase++; continue; }
    if (r.total !== FORM_TOTAL || r.score === null || r.score < 0 || r.score > FORM_TOTAL) { excluded.badTotalOrScore++; continue; }
    const key = `${r.cohort}#${r.learnerNo}`;
    if (!byLearner.has(key)) byLearner.set(key, []);
    byLearner.get(key).push(r);
  }

  const learners = [];
  const flags = { multiplePre: 0, multiplePost: 0, postWithoutPre: 0, postOnlyBeforePre: 0, preWithoutPost: 0, ageBandConflict: 0 };
  for (const key of [...byLearner.keys()].sort()) {
    const rows = byLearner.get(key).slice().sort(byTime);
    const pres = rows.filter((r) => r.phase === 'pre');
    const posts = rows.filter((r) => r.phase === 'post');
    if (pres.length > 1) flags.multiplePre++;
    if (posts.length > 1) flags.multiplePost++;
    const bands = new Set(rows.map((r) => r.ageBand).filter(Boolean));
    if (bands.size > 1) flags.ageBandConflict++;
    const pre = pres[0] ?? null;
    if (!pre) { flags.postWithoutPre++; learners.push({ key, status: 'post-without-pre' }); continue; }
    const post = posts.find((p) => p.t >= pre.t) ?? null;
    if (!post) {
      if (posts.length) flags.postOnlyBeforePre++;
      flags.preWithoutPost++;
      learners.push({ key, status: 'dropout', ageBand: pre.ageBand });
      continue;
    }
    // Age band and gender: from the pre-test session (protocol: gender only for 18+).
    const adult = pre.ageBand === '18-24' || pre.ageBand === '25+';
    learners.push({
      key,
      status: 'paired',
      cohort: pre.cohort,
      ageBand: pre.ageBand,
      gender: adult ? pre.gender : null,
      preScore: pre.score,
      postScore: post.score,
      prePct: (100 * pre.score) / FORM_TOTAL,
      postPct: (100 * post.score) / FORM_TOTAL,
    });
  }
  return { learners, paired: learners.filter((l) => l.status === 'paired'), excluded, flags, testCohorts: [...testCohorts].sort() };
}

// ---------------------------------------------------------------------------
// Statistics (plain JS)
// ---------------------------------------------------------------------------

export const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
export function median(xs) {
  if (!xs.length) return null;
  const s = xs.slice().sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
export function sd(xs) {
  if (xs.length < 2) return null;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1));
}

/** Seeded PRNG (mulberry32): same seed, same bootstrap, same report. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Percentile bootstrap 95% CI of stat(xs). */
export function bootstrapCi(xs, stat, { B = BOOTSTRAP_B, seed = BOOTSTRAP_SEED } = {}) {
  if (xs.length < 2) return null;
  const rnd = mulberry32(seed);
  const n = xs.length;
  const out = new Float64Array(B);
  const buf = new Array(n);
  for (let b = 0; b < B; b++) {
    for (let i = 0; i < n; i++) buf[i] = xs[Math.floor(rnd() * n)];
    out[b] = stat(buf);
  }
  out.sort();
  return [out[Math.floor(0.025 * B)], out[Math.ceil(0.975 * B) - 1]];
}

/** Ranks of |values| with average ranks for ties (1-based). */
export function midRanks(values) {
  const idx = values.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
  const ranks = new Array(values.length);
  for (let i = 0; i < idx.length;) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++;
    const r = (i + j + 2) / 2;
    for (let k = i; k <= j; k++) ranks[idx[k][1]] = r;
    i = j + 1;
  }
  return ranks;
}

/**
 * Wilcoxon signed-rank test, two-sided, on paired differences.
 * Zero differences are dropped (Wilcoxon's method); ties get mid-ranks.
 * The p-value is EXACT: the full sign-flip permutation distribution of W+
 * given the observed mid-ranks (counted by dynamic programming on 2*rank,
 * which is always an integer), so it stays exact with ties and small n.
 * Effect size: matched-pairs rank-biserial r = (W+ - W-) / (W+ + W-).
 */
export function wilcoxonSignedRank(diffs) {
  const nz = diffs.filter((d) => d !== 0);
  const n = nz.length;
  const zeros = diffs.length - n;
  if (n === 0) return { n, zeros, wPlus: 0, wMinus: 0, p: null, r: null };
  const ranks = midRanks(nz.map(Math.abs));
  let wPlus = 0;
  let wMinus = 0;
  nz.forEach((d, i) => { if (d > 0) wPlus += ranks[i]; else wMinus += ranks[i]; });
  const r2 = ranks.map((r) => Math.round(2 * r));
  const total2 = r2.reduce((a, b) => a + b, 0);
  // counts[s] = number of sign assignments with sum of 2*rank over positives = s.
  // Use probabilities (divide by 2 each step) to avoid overflow for larger n.
  let dist = new Float64Array(total2 + 1);
  dist[0] = 1;
  for (const w of r2) {
    const next = new Float64Array(total2 + 1);
    for (let s = 0; s <= total2; s++) {
      if (!dist[s]) continue;
      next[s] += dist[s] / 2;
      next[s + w] += dist[s] / 2;
    }
    dist = next;
  }
  const obs2 = Math.round(2 * wPlus);
  let upper = 0;
  let lower = 0;
  for (let s = 0; s <= total2; s++) {
    if (s >= obs2) upper += dist[s];
    if (s <= obs2) lower += dist[s];
  }
  const p = Math.min(1, 2 * Math.min(upper, lower));
  const approx = wilcoxonNormalApprox(ranks, wPlus);
  return { n, zeros, wPlus, wMinus, statistic: Math.min(wPlus, wMinus), p, r: (wPlus - wMinus) / (wPlus + wMinus), zApprox: approx.z, pApprox: approx.p };
}

/**
 * erfc(x), Numerical Recipes Chebyshev fit (fractional error < 1.2e-7 everywhere).
 * Enough for a reference p-value printed to 3 decimals.
 */
export function erfc(x) {
  const z = Math.abs(x);
  const t = 1 / (1 + 0.5 * z);
  const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806
    + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return x >= 0 ? r : 2 - r;
}

/**
 * Normal approximation of the signed-rank test (reference only; the exact p is
 * the one reported). Tie-corrected variance, no continuity correction (as in
 * SciPy's method="approx"). Two-sided.
 */
export function wilcoxonNormalApprox(ranks, wPlus) {
  const n = ranks.length;
  if (n === 0) return { z: null, p: null };
  const counts = new Map();
  for (const r of ranks) counts.set(r, (counts.get(r) ?? 0) + 1);
  let tie = 0;
  for (const t of counts.values()) tie += t * t * t - t;
  const variance = (n * (n + 1) * (2 * n + 1)) / 24 - tie / 48;
  if (!(variance > 0)) return { z: null, p: null };
  const z = (wPlus - (n * (n + 1)) / 4) / Math.sqrt(variance);
  return { z, p: Math.min(1, erfc(Math.abs(z) / Math.SQRT2)) };
}

/** Cohen's d_z = mean difference / SD of differences. */
export function cohenDz(diffs) {
  const s = sd(diffs);
  return s ? mean(diffs) / s : null;
}

/** Hake normalised gain per learner, g = (post - pre) / (100 - pre); undefined when pre = 100. */
export const normalisedGain = (prePct, postPct) => (prePct >= 100 ? null : (postPct - prePct) / (100 - prePct));

/** All RQ1 numbers for one group of paired learners. */
export function summarise(paired, { bootstrap = true } = {}) {
  const pre = paired.map((l) => l.prePct);
  const post = paired.map((l) => l.postPct);
  const gain = paired.map((l) => l.postPct - l.prePct);
  const gs = paired.map((l) => normalisedGain(l.prePct, l.postPct));
  const gDefined = gs.filter((g) => g !== null);
  const mPre = mean(pre);
  const mPost = mean(post);
  const mastery = paired.filter((l) => l.postScore >= MASTERY_MIN_SCORE).length;
  return {
    n: paired.length,
    preMean: mPre,
    postMean: mPost,
    preCi: bootstrap ? bootstrapCi(pre, mean) : null,
    postCi: bootstrap ? bootstrapCi(post, mean) : null,
    meanGain: mean(gain),
    meanGainCi: bootstrap ? bootstrapCi(gain, mean) : null,
    medianGain: median(gain),
    medianGainCi: bootstrap ? bootstrapCi(gain, median) : null,
    wilcoxon: wilcoxonSignedRank(gain),
    dz: cohenDz(gain),
    meanG: mean(gDefined),
    gUndefined: gs.length - gDefined.length,
    classG: mPre === null || mPre >= 100 ? null : (mPost - mPre) / (100 - mPre),
    masteryN: mastery,
    masteryPct: paired.length ? (100 * mastery) / paired.length : null,
  };
}

/**
 * Small-cell suppression for groups that split one published total.
 *  - primary: a group with 1 to MIN_CELL-1 members keeps only its label (n: null);
 *    an empty group shows n: 0;
 *  - secondary (complementary): when exactly ONE group is suppressed by the
 *    primary rule, its size and results could be worked out from the published
 *    total minus the other groups. Then the smallest visible non-empty group is
 *    hidden too (secondary: true). Protocol section 10.10.
 * Input: [{ label, n, ...results }]. Output keeps the order.
 */
export function suppressGroups(groups) {
  const out = groups.map((g) => {
    if (g.n === 0) return { label: g.label, suppressed: true, n: 0 };
    if (g.n < MIN_CELL) return { label: g.label, suppressed: true, n: null };
    return { ...g, suppressed: false };
  });
  const primary = groups.filter((g) => g.n > 0 && g.n < MIN_CELL).length;
  if (primary === 1) {
    let k = -1;
    out.forEach((g, i) => { if (!g.suppressed && (k < 0 || g.n < out[k].n)) k = i; });
    if (k >= 0) out[k] = { label: out[k].label, suppressed: true, secondary: true, n: null };
  }
  return out;
}

/** Breakdown with small-cell suppression (primary and complementary): suppressed groups keep only the label. */
export function breakdown(paired, keyOf, labels) {
  return suppressGroups(labels.map((label) => {
    const group = paired.filter((l) => keyOf(l) === label);
    return group.length >= MIN_CELL ? { label, ...summarise(group, { bootstrap: false }) } : { label, n: group.length };
  }));
}

// ---------------------------------------------------------------------------
// RQ2: scenarios s1-s5, first attempt versus last attempt (descriptive)
// ---------------------------------------------------------------------------

/** Rows of class learners only (cohort + learner number), test classes and the cohort filter applied. */
function classRows(rows, cohorts) {
  const excluded = { testCohort: 0, notInCohortList: 0, noLearnerNumber: 0, invalid: 0 };
  const kept = [];
  for (const raw of rows) {
    const cohort = blank(raw.cohort_code) ? null : String(raw.cohort_code).trim();
    const learnerNo = toInt(raw.learner_no);
    if (toBool(raw.is_test)) { excluded.testCohort++; continue; }
    if (cohorts && !cohorts.includes(cohort)) { excluded.notInCohortList++; continue; }
    if (!cohort || learnerNo === null || !(learnerNo >= 1 && learnerNo <= 60)) { excluded.noLearnerNumber++; continue; }
    kept.push({ raw, key: `${cohort}#${learnerNo}`, t: timeKey(raw.created_at), id: toInt(raw.row_id) ?? 0, ageBand: blank(raw.age_band) ? null : String(raw.age_band).trim() });
  }
  kept.sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : a.id - b.id));
  return { kept, excluded };
}

/**
 * Per scenario: each learner's FIRST and LAST recorded attempt (by time, then row id).
 * firstTryPct = share of learners whose attempt was solved on the first try;
 * hints = median hints. A scenario with fewer than MIN_CELL learners is suppressed.
 */
export function analyseScenarios(rows, { cohorts = null } = {}) {
  const { kept, excluded } = classRows(rows, cohorts);
  const per = new Map(SCENARIO_IDS.map((s) => [s, new Map()]));
  for (const k of kept) {
    const sid = String(k.raw.scenario_id ?? '').trim();
    if (!per.has(sid)) { excluded.invalid++; continue; }
    const att = { firstTry: toTri(k.raw.solved_first_try), hints: toInt(k.raw.hints), seconds: toInt(k.raw.seconds), ageBand: k.ageBand };
    const m = per.get(sid);
    if (!m.has(k.key)) m.set(k.key, []);
    m.get(k.key).push(att);
  }
  const pct = (xs) => (xs.length ? (100 * xs.filter(Boolean).length) / xs.length : null);
  const scenarios = SCENARIO_IDS.map((id) => {
    const learners = [...per.get(id).values()];
    const n = learners.length;
    if (n === 0) return { id, suppressed: true, n: 0 };
    if (n < MIN_CELL) return { id, suppressed: true, n: null };
    const first = learners.map((a) => a[0]);
    const last = learners.map((a) => a[a.length - 1]);
    const known = (xs, f) => xs.map(f).filter((v) => v !== null && v !== undefined);
    return {
      id,
      suppressed: false,
      n,
      repeated: learners.filter((a) => a.length > 1).length,
      firstAttemptFirstTryPct: pct(known(first, (a) => a.firstTry)),
      lastAttemptFirstTryPct: pct(known(last, (a) => a.firstTry)),
      firstAttemptMedianHints: median(known(first, (a) => a.hints)),
      lastAttemptMedianHints: median(known(last, (a) => a.hints)),
      firstAttemptMedianSeconds: median(known(first, (a) => a.seconds)),
    };
  });
  // RQ4 part of RQ2: pooled first attempts per learner (all scenarios), by age band.
  const byLearner = new Map();
  for (const [, m] of per) {
    for (const [key, a] of m) {
      if (!byLearner.has(key)) byLearner.set(key, { ageBand: a[0].ageBand, attempts: [] });
      byLearner.get(key).attempts.push(a[0].firstTry);
    }
  }
  const byAge = suppressGroups(['15-17', '18-24', '25+', 'not given'].map((label) => {
    const ls = [...byLearner.values()].filter((l) => (l.ageBand ?? 'not given') === label);
    const atts = ls.flatMap((l) => l.attempts).filter((v) => v !== null);
    return { label, n: ls.length, firstAttempts: atts.length, firstTryPct: pct(atts) };
  }));
  return { scenarios, byAge, learners: byLearner.size, excluded };
}

// ---------------------------------------------------------------------------
// RQ6: per-item check, correct on the first try (descriptive)
// ---------------------------------------------------------------------------

/**
 * Per item: each learner's FIRST answered check (a learner may meet an item in
 * several sessions; the first answer counts, as on the device). Items with
 * fewer than MIN_CELL answering learners are suppressed.
 */
export function analyseItems(rows, { cohorts = null } = {}) {
  const { kept, excluded } = classRows(rows, cohorts);
  const per = new Map();
  const understood = new Map();
  for (const k of kept) {
    const item = String(k.raw.item_id ?? '').trim();
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(item)) { excluded.invalid++; continue; }
    if (!understood.has(item)) understood.set(item, new Set());
    understood.get(item).add(k.key);
    const c = toTri(k.raw.check_correct);
    if (c === null) continue;
    if (!per.has(item)) per.set(item, new Map());
    const m = per.get(item);
    if (!m.has(k.key)) m.set(k.key, c);
  }
  const items = [...understood.keys()].sort().map((id) => {
    const answers = [...(per.get(id)?.values() ?? [])];
    const n = answers.length;
    const nUnderstood = understood.get(id).size;
    const base = { id, understood: nUnderstood >= MIN_CELL ? nUnderstood : null };
    if (n === 0) return { ...base, suppressed: true, n: 0 };
    if (n < MIN_CELL) return { ...base, suppressed: true, n: null };
    return { ...base, suppressed: false, n, correctFirstTryPct: (100 * answers.filter(Boolean).length) / n };
  });
  return { items, excluded };
}

// ---------------------------------------------------------------------------
// Trainer checklist (paper counts, no names): sample, RQ3, RQ5
// ---------------------------------------------------------------------------

/**
 * Optional JSON typed in from the paper trainer checklist, session log and
 * feedback forms. Every field is optional; see fixtures/synthetic-checklist.json.
 * Counts only; never names.
 */
export function readChecklist(c) {
  if (!c) return null;
  const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v));
  const out = {
    school: c.school ?? null,
    datesDelivered: c.datesDelivered ?? null,
    invited: num(c.invited),
    consented: num(c.consented),
    participants: num(c.participants),
    age15to17: num(c.age15to17),
    age18to24: num(c.age18to24),
    girls: num(c.girls),
    boys: num(c.boys),
    under18Postponed: c.under18Postponed === true,
    sessionsPlanned: num(c.sessionsPlanned),
    sessionsDelivered: num(c.sessionsDelivered),
    minutesLost: num(c.minutesLost),
    feedbackResponses: num(c.feedback?.responses),
    feedbackUsefulAgree: num(c.feedback?.usefulAgree),
    feedbackSafeAgree: num(c.feedback?.safeAgree),
    safeguardingIncidents: num(c.safeguardingIncidents),
  };
  const fb = out.feedbackResponses;
  const fbPct = (k) => (fb !== null && fb >= MIN_CELL && k !== null ? (100 * k) / fb : null);
  out.feedbackUsefulPct = fbPct(out.feedbackUsefulAgree);
  out.feedbackSafePct = fbPct(out.feedbackSafeAgree);
  const gb = out.girls !== null && out.boys !== null ? out.girls + out.boys : null;
  // k = 5: a share that would reveal 1 to 4 girls (or boys) is not published.
  out.femaleSuppressed = gb !== null && ((out.girls > 0 && out.girls < MIN_CELL) || (out.boys > 0 && out.boys < MIN_CELL));
  out.femalePct = gb && !out.femaleSuppressed ? (100 * out.girls) / gb : null;
  out.sessionsDeliveredPct = out.sessionsPlanned ? (100 * (out.sessionsDelivered ?? 0)) / out.sessionsPlanned : null;
  return out;
}

/** Protocol 10.8: positive median gain with a 95% CI above 0, and normalised gain >= 0.3. */
export function promising(s) {
  const medianOk = s.medianGain !== null && s.medianGain > 0 && s.medianGainCi !== null && s.medianGainCi[0] > 0;
  const gOk = s.meanG !== null && s.meanG >= PROMISING_G;
  return { medianOk, gOk, met: medianOk && gOk };
}

export function analyse(rawRows, opts = {}) {
  const parts = splitRecords(rawRows);
  const pairing = pairLearners(parts.quiz, opts);
  const overall = summarise(pairing.paired);
  const withPre = pairing.learners.filter((l) => l.status !== 'post-without-pre');
  const learnersWithPre = withPre.length;
  // Learners with a pre-test aged 15-17 (for Q22 [n] when the checklist does not give it).
  const learnersWithPre1517 = withPre.filter((l) => l.ageBand === '15-17').length;
  return {
    pairing,
    overall,
    learnersWithPre,
    learnersWithPre1517,
    byAge: breakdown(pairing.paired, (l) => l.ageBand ?? 'not given', ['15-17', '18-24', '25+', 'not given']),
    bySex: breakdown(pairing.paired.filter((l) => l.ageBand === '18-24' || l.ageBand === '25+'), (l) => l.gender ?? 'not given', ['female', 'male', 'not given']),
    verdict: promising(overall),
    rq2: analyseScenarios(parts.scenario, opts),
    rq6: analyseItems(parts.item, opts),
    unknownRecords: parts.unknown,
    checklist: readChecklist(opts.checklist ?? null),
  };
}

// ---------------------------------------------------------------------------
// EOI Q22 ("after Pilot 0" version): fill the placeholders, check 50-150 words
// ---------------------------------------------------------------------------

/** Same rule as scripts/check-eoi-limits.py: words = runs of non-space characters. */
export const countWords = (text) => (text.trim().match(/\S+/g) ?? []).length;

/** Reads the Q22-after answer block from docs/proposal/12-eoi-form-answers.md. */
export function readQ22Template(path = EOI_ANSWERS_PATH) {
  const doc = readFileSync(path, 'utf8');
  const m = /<!-- answer id="Q22-after" min="(\d+)" max="(\d+)" unit="words" -->\s*```text\r?\n([\s\S]*?)\r?\n```/.exec(doc);
  if (!m) throw new Error(`Q22-after answer block not found in ${path}`);
  return { min: Number(m[1]), max: Number(m[2]), text: m[3].trim() };
}

const QUALITATIVE = /\[QUALITATIVE[^\]]*\]/;

/**
 * Fills Q22 from the results. Returns { text, values, words, wordsWithoutQualitative,
 * roomForQualitative, ok, warnings, blocked }. Respects k = 5: counts of 1-4 are
 * written as "fewer than 5", and nothing is filled if fewer than 5 are paired.
 */
export function fillQ22(result, template) {
  const s = result.overall;
  const c = result.checklist ?? readChecklist({});
  const warnings = [];
  if (s.n < MIN_CELL) {
    return { blocked: true, text: null, values: null, warnings: [`fewer than ${MIN_CELL} paired learners: no pre/post numbers may be published`] };
  }
  let t = template.text;
  const rep = (from, to, label) => {
    if (t.includes(from)) t = t.split(from).join(to);
    else warnings.push(`template text not found for ${label}: "${from}" (fill by hand)`);
  };
  const N = c.participants ?? result.learnersWithPre;
  if (c.participants === null) warnings.push('[N] taken from the export (learners with a pre-test); give "participants" in the checklist to use the trainer count');
  const n1517 = c.age15to17 ?? result.learnersWithPre1517;
  const values = {
    SCHOOL: c.school,
    N,
    n: n1517 === 0 ? 'none (postponed)' : n1517 < MIN_CELL ? `fewer than ${MIN_CELL}` : n1517,
    x: c.femaleSuppressed ? `suppressed (1-${MIN_CELL - 1} girls or boys)` : c.femalePct === null ? null : c.femalePct.toFixed(1),
    PRE: s.preMean.toFixed(1),
    POST: s.postMean.toFixed(1),
    g: s.meanG === null ? null : s.meanG.toFixed(2),
    p: s.wilcoxon.p === null ? null : s.wilcoxon.p < 0.001 ? '< 0.001' : s.wilcoxon.p.toFixed(3),
    paired: s.n,
  };
  // Host: the Q22 template (16/12/2026) names the host university or college; older templates said [SCHOOL].
  const hostTag = t.includes('[UNIVERSITY OR COLLEGE]') ? '[UNIVERSITY OR COLLEGE]' : '[SCHOOL]';
  if (c.school) rep(hostTag, c.school, hostTag);
  else warnings.push(`${hostTag} not in the checklist: left as a placeholder`);
  rep('[N]', String(N), '[N]');
  if (t.includes('[n]')) {
    // Older template with a 15-17 count: postponed under-18 part, fewer than 5, or the count.
    if (n1517 === 0 || c.under18Postponed) {
      rep('aged 15 to 24 ([n] aged 15 to 17; ', 'aged 18 to 24 (', 'age band (postponed under-18 part)');
      rep('runs in the browser on phones and laptops.', 'runs in the browser on phones and laptops. The part with trainees under 18 was postponed until the ethics committee\'s written decision.', 'postponed sentence');
    } else if (n1517 < MIN_CELL) {
      rep('[n] aged 15 to 17', `fewer than ${MIN_CELL} aged 15 to 17`, '[n]');
    } else {
      rep('[n]', String(n1517), '[n]');
    }
  } else if (n1517 > 0) {
    // Pilot 1/2027 is for adults 18-24 only (Dr. Bilal, 15/12/2026): any under-18 record is a protocol deviation.
    warnings.push(`the checklist or export shows ${n1517 < MIN_CELL ? `fewer than ${MIN_CELL}` : n1517} trainees aged 15-17, but this pilot is for ages 18-24 only: report it as a protocol deviation, do not publish it in Q22`);
  }
  const femaleFrom = t.includes("[x]% female, from the host's count") ? "[x]% female, from the host's count" : "[x]% female, from the school's count";
  if (c.femaleSuppressed) rep(femaleFrom, 'female share not shown because a group is under 5', '[x]');
  else if (c.femalePct !== null) rep('[x]', c.femalePct.toFixed(1), '[x]');
  else warnings.push('[x] needs the girls/boys counts from the trainer checklist: left as a placeholder');
  // Paired n: say how many had both tests when that differs from [N].
  if (s.n !== N) rep('(no names)', `(no names; ${s.n} trainees had both tests)`, 'paired n');
  if (s.postMean > s.preMean) {
    rep('[PRE]', values.PRE, '[PRE]');
    rep('[POST]', values.POST, '[POST]');
  } else {
    rep('rose from [PRE]% to [POST]%', `did not rise (${values.PRE}% before, ${values.POST}% after)`, 'did-not-rise wording');
  }
  if (values.g !== null) rep('[g]', values.g, '[g]');
  if (values.p === '< 0.001') rep('p = [p]', 'p < 0.001', '[p]');
  else if (values.p !== null) rep('[p]', values.p, '[p]');
  else warnings.push('Wilcoxon p undefined (no non-zero differences): rewrite that clause by hand');
  if (!result.verdict.met && /promising/i.test(t)) warnings.push('the pre-registered threshold is NOT met: do not use the word "promising"');
  const words = countWords(t);
  const qual = (t.match(QUALITATIVE) ?? [''])[0];
  const wordsWithoutQualitative = words - countWords(qual);
  const leftover = (t.replace(QUALITATIVE, '').match(/\[[^\]]+\]/g) ?? []);
  if (leftover.length) warnings.push(`placeholders still to fill: ${leftover.join(', ')}`);
  return {
    blocked: false,
    text: t,
    values,
    words,
    wordsWithoutQualitative,
    roomForQualitative: template.max - wordsWithoutQualitative,
    min: template.min,
    max: template.max,
    ok: words >= template.min && words <= template.max,
    warnings,
  };
}

// ---------------------------------------------------------------------------
// Markdown report
// ---------------------------------------------------------------------------

const f1 = (x) => (x === null || x === undefined ? 'n/a' : x.toFixed(1));
const f2 = (x) => (x === null || x === undefined ? 'n/a' : x.toFixed(2));
const fp = (p) => (p === null || p === undefined ? 'n/a' : p < 0.001 ? '<0.001' : p.toFixed(3));
const ci = (c) => (c ? `[${f1(c[0])}, ${f1(c[1])}]` : 'n/a');

function groupTable(rows) {
  const out = ['| Group | n | Pre mean % | Post mean % | Mean gain (pts) | Median gain (pts) | Mean g | Mastery (≥7/8) |', '|---|---|---|---|---|---|---|---|'];
  for (const g of rows) {
    if (g.suppressed && g.n === 0) out.push(`| ${g.label} | 0 | – | – | – | – | – | – |`);
    else if (g.secondary) out.push(`| ${g.label} | suppressed (protects a group under ${MIN_CELL}) | – | – | – | – | – | – |`);
    else if (g.suppressed) out.push(`| ${g.label} | <${MIN_CELL} (suppressed) | – | – | – | – | – | – |`);
    else out.push(`| ${g.label} | ${g.n} | ${f1(g.preMean)} | ${f1(g.postMean)} | ${f1(g.meanGain)} | ${f1(g.medianGain)} | ${f2(g.meanG)} | ${f1(g.masteryPct)}% |`);
  }
  return out.join('\n');
}

export function renderMarkdown(result, meta = {}) {
  const { pairing, overall: s, verdict } = result;
  const w = s.wilcoxon;
  const fl = pairing.flags;
  const ex = pairing.excluded;
  const small = s.n < MIN_CELL;
  const L = [];
  L.push('# SolarMind-XR pilot analysis: pre/post test (RQ1), scenarios (RQ2), groups (RQ4), item checks (RQ6)');
  L.push('');
  if (meta.fake) L.push('> **SYNTHETIC (FAKE) DATA.** This report was produced from synthetic sample data. None of these numbers are pilot results.\n');
  L.push(`- Script: \`scripts/pilot-analysis/analyze.mjs\` v${SCRIPT_VERSION} (record the git commit id here: [COMMIT])`);
  if (meta.input) L.push(`- Input: \`${meta.input}\`, SHA-256 \`${meta.sha256}\``);
  if (meta.cohorts) L.push(`- Cohort filter: ${meta.cohorts.join(', ')}`);
  L.push(`- Protocol: docs/proposal/10-pilot-protocol.md, section 10 (analysis plan written before data collection)`);
  L.push(`- Bootstrap: percentile, B = ${BOOTSTRAP_B}, seed = ${BOOTSTRAP_SEED}`);
  L.push('');
  L.push('## 1. Sample and pairing');
  L.push('');
  L.push('| Item | Count |');
  L.push('|---|---|');
  L.push(`| Learners (cohort, learner number) with a pre-test | ${result.learnersWithPre} |`);
  L.push(`| **Paired** (first pre-test and first post-test at or after it) | **${s.n}** |`);
  L.push(`| Dropouts (pre-test, no post-test at or after it) | ${fl.preWithoutPost} |`);
  L.push(`| … of which had only a post-test dated before the pre-test | ${fl.postOnlyBeforePre} |`);
  L.push(`| Post-test with no pre-test (not analysed) | ${fl.postWithoutPre} |`);
  L.push(`| Flagged: more than one pre-test (first used) | ${fl.multiplePre} |`);
  L.push(`| Flagged: more than one post-test (first at/after the pre-test used) | ${fl.multiplePost} |`);
  L.push(`| Flagged: age band differs between a learner's sessions (pre-test session used) | ${fl.ageBandConflict} |`);
  L.push('');
  L.push('Rows excluded before pairing (row counts, not people):');
  L.push('');
  L.push(`- test classes (\`cohorts.is_test\`): ${ex.testCohort} rows, ${pairing.testCohorts.length} class code(s)`);
  if (meta.cohorts) L.push(`- not in the cohort filter: ${ex.notInCohortList}`);
  L.push(`- no class code or learner number (explore / adult opt-in, cannot be paired): ${ex.noLearnerNumber}`);
  L.push(`- total not ${FORM_TOTAL} or score out of range: ${ex.badTotalOrScore}`);
  L.push(`- unknown phase: ${ex.badPhase}`);
  L.push('');
  L.push(`Breakdown groups with 1 to ${MIN_CELL - 1} paired learners are shown as "<${MIN_CELL}" with no results; when only one group is that small, a second group is hidden too, so the total cannot reveal it. N consented, N invited and the girls/boys split come from the trainer checklist, not from this export.`);
  L.push('');
  L.push('## 2. RQ1: pre-test and post-test (paired learners)');
  L.push('');
  if (small) {
    L.push(`Fewer than ${MIN_CELL} paired learners: results are suppressed.`);
  } else {
    L.push('| Measure | Value |');
    L.push('|---|---|');
    L.push(`| n paired | ${s.n} |`);
    L.push(`| Pre-test mean % (95% bootstrap CI) | ${f1(s.preMean)} ${ci(s.preCi)} |`);
    L.push(`| Post-test mean % (95% bootstrap CI) | ${f1(s.postMean)} ${ci(s.postCi)} |`);
    L.push(`| Mean paired gain, points (95% CI) | ${f1(s.meanGain)} ${ci(s.meanGainCi)} |`);
    L.push(`| Median paired gain, points (95% CI) | ${f1(s.medianGain)} ${ci(s.medianGainCi)} |`);
    L.push(`| Wilcoxon signed-rank (exact, two-sided) | W+ = ${w.wPlus}, W− = ${w.wMinus}, n non-zero = ${w.n}, zero differences dropped = ${w.zeros}, p = ${fp(w.p)} |`);
    L.push(`| Wilcoxon normal approximation (reference only) | z = ${f2(w.zApprox)}, p = ${fp(w.pApprox)} |`);
    L.push(`| Effect size: rank-biserial r | ${f2(w.r)} |`);
    L.push(`| Effect size: Cohen's d_z (reference) | ${f2(s.dz)} |`);
    L.push(`| Mean normalised gain g (per learner) | ${f2(s.meanG)}${s.gUndefined ? ` (${s.gUndefined} learner(s) with pre = 100% left out: g undefined)` : ''} |`);
    L.push(`| Class-average normalised gain (from the means, reference) | ${f2(s.classG)} |`);
    L.push(`| Reaching mastery (post ≥ ${MASTERY_MIN_SCORE} of ${FORM_TOTAL}) | ${s.masteryN} of ${s.n} (${f1(s.masteryPct)}%) |`);
    L.push('');
    L.push('### Pre-registered threshold (protocol 10.8)');
    L.push('');
    L.push(`- Positive median gain with a 95% CI above 0: **${verdict.medianOk ? 'yes' : 'no'}**`);
    L.push(`- Mean normalised gain g ≥ ${PROMISING_G}: **${verdict.gOk ? 'yes' : 'no'}**`);
    L.push(`- Results may be described as "promising": **${verdict.met ? 'YES' : 'NO, report the results as they are'}**`);
  }
  L.push('');
  L.push('## 3. RQ4: by age band (descriptive, no tests between groups)');
  L.push('');
  L.push(groupTable(result.byAge));
  L.push('');
  L.push('## 4. RQ4: by gender, trainees aged 18+ who gave it (descriptive)');
  L.push('');
  L.push('Under-18s are never asked their gender. The class share of girls comes from the trainer checklist counts.');
  L.push('');
  L.push(groupTable(result.bySex));
  L.push('');
  if (result.rq2) {
    L.push('## 5. RQ2: scenarios, first attempt versus last attempt (descriptive)');
    L.push('');
    L.push(`Per class learner: the first and the last recorded attempt of each scenario. A scenario with fewer than ${MIN_CELL} learners is suppressed.`);
    L.push('');
    L.push('| Scenario | Learners | With 2+ attempts | First-try success, first attempt | First-try success, last attempt | Median hints, first → last | Median seconds, first attempt |');
    L.push('|---|---|---|---|---|---|---|');
    for (const sc of result.rq2.scenarios) {
      if (sc.suppressed) L.push(`| ${sc.id} | ${sc.n === 0 ? '0' : `<${MIN_CELL} (suppressed)`} | – | – | – | – | – |`);
      else L.push(`| ${sc.id} | ${sc.n} | ${sc.repeated} | ${f1(sc.firstAttemptFirstTryPct)}% | ${f1(sc.lastAttemptFirstTryPct)}% | ${f1(sc.firstAttemptMedianHints)} → ${f1(sc.lastAttemptMedianHints)} | ${f1(sc.firstAttemptMedianSeconds)} |`);
    }
    L.push('');
    L.push('RQ4 part: first attempts of all scenarios, by age band (descriptive).');
    L.push('');
    L.push('| Group | Learners | First attempts | Solved on the first try |');
    L.push('|---|---|---|---|');
    for (const g of result.rq2.byAge) {
      if (g.suppressed && g.n === 0) L.push(`| ${g.label} | 0 | – | – |`);
      else if (g.suppressed) L.push(`| ${g.label} | ${g.secondary ? `suppressed (protects a group under ${MIN_CELL})` : `<${MIN_CELL} (suppressed)`} | – | – |`);
      else L.push(`| ${g.label} | ${g.n} | ${g.firstAttempts} | ${f1(g.firstTryPct)}% |`);
    }
    L.push('');
  }
  if (result.rq6) {
    L.push('## 6. RQ6 (secondary): per-item check, correct on the first try');
    L.push('');
    L.push(`Each learner's first answer per item. Items with fewer than ${MIN_CELL} answering learners are suppressed.`);
    L.push('');
    L.push('| Item | Learners who understood it | Learners who answered the check | Correct on the first try |');
    L.push('|---|---|---|---|');
    if (!result.rq6.items.length) L.push('| (no item rows in the export) | – | – | – |');
    for (const it of result.rq6.items) {
      const u = it.understood === null ? `<${MIN_CELL}` : it.understood;
      if (it.suppressed) L.push(`| ${it.id} | ${u} | ${it.n === 0 ? '0' : `<${MIN_CELL} (suppressed)`} | – |`);
      else L.push(`| ${it.id} | ${u} | ${it.n} | ${f1(it.correctFirstTryPct)}% |`);
    }
    L.push('');
  }
  const c = result.checklist;
  L.push('## 7. From the trainer checklist, session log and feedback forms (RQ3, RQ5)');
  L.push('');
  if (!c) L.push('No checklist file given (`--checklist`). Fill these by hand from the paper forms.');
  else {
    const v = (x) => (x === null || x === undefined ? '[ ]' : x);
    L.push('| Item | Value |');
    L.push('|---|---|');
    L.push(`| Invited / consented / took part | ${v(c.invited)} / ${v(c.consented)} / ${v(c.participants)} |`);
    L.push(`| Age 15–17 / 18–24 (school count) | ${v(c.age15to17)} / ${v(c.age18to24)} |`);
    L.push(`| Female share (school's girls/boys count) | ${c.femaleSuppressed ? `suppressed (a group under ${MIN_CELL})` : c.femalePct === null ? '[ ]' : `${f1(c.femalePct)}%`} |`);
    L.push(`| RQ3: sessions delivered / planned | ${v(c.sessionsDelivered)} / ${v(c.sessionsPlanned)}${c.sessionsDeliveredPct === null ? '' : ` (${f1(c.sessionsDeliveredPct)}%)`} |`);
    L.push(`| RQ3: minutes lost to outages or device problems | ${v(c.minutesLost)} |`);
    L.push(`| RQ5: feedback forms returned | ${v(c.feedbackResponses)} |`);
    L.push(`| RQ5: "useful", agree | ${c.feedbackUsefulPct === null ? `n/a (needs ≥${MIN_CELL} forms)` : `${f1(c.feedbackUsefulPct)}%`} |`);
    L.push(`| RQ5: "felt safe", agree | ${c.feedbackSafePct === null ? `n/a (needs ≥${MIN_CELL} forms)` : `${f1(c.feedbackSafePct)}%`} |`);
    L.push(`| Safeguarding incidents | ${v(c.safeguardingIncidents)} |`);
    if (c.under18Postponed) L.push('| Under-18 part | postponed until the ethics committee\'s written decision |');
  }
  L.push('');
  L.push('## 8. Limitations (from the protocol)');
  L.push('');
  L.push('Single group, no control group; the same 8 items before and after (familiarity effect); coarse 8-item score (12.5 points per item); knowledge only, not hand skills; one school; short duration. This analysis cannot show cause and effect.');
  L.push('');
  return L.join('\n');
}

// ---------------------------------------------------------------------------
// Arabic report (فصحى)
// ---------------------------------------------------------------------------

const AR_AGE = { '15-17': '15–17', '18-24': '18–24', '25+': '25 فما فوق', 'not given': 'غير مذكور' };
const AR_SEX = { female: 'إناث', male: 'ذكور', 'not given': 'غير مذكور' };

function groupTableAr(rows, names) {
  const out = ['| المجموعة | العدد | متوسط القبلي % | متوسط البعدي % | متوسط الكسب (نقطة) | وسيط الكسب (نقطة) | متوسط الكسب المعياري g | الإتقان (7 من 8 فأكثر) |', '|---|---|---|---|---|---|---|---|'];
  for (const g of rows) {
    const lab = names[g.label] ?? g.label;
    if (g.suppressed && g.n === 0) out.push(`| ${lab} | 0 | – | – | – | – | – | – |`);
    else if (g.secondary) out.push(`| ${lab} | محجوبة (لحماية مجموعة دون ${MIN_CELL}) | – | – | – | – | – | – |`);
    else if (g.suppressed) out.push(`| ${lab} | أقل من ${MIN_CELL} (محجوبة) | – | – | – | – | – | – |`);
    else out.push(`| ${lab} | ${g.n} | ${f1(g.preMean)} | ${f1(g.postMean)} | ${f1(g.meanGain)} | ${f1(g.medianGain)} | ${f2(g.meanG)} | ${f1(g.masteryPct)}% |`);
  }
  return out.join('\n');
}

export function renderMarkdownAr(result, meta = {}) {
  const { pairing, overall: s, verdict } = result;
  const w = s.wilcoxon;
  const fl = pairing.flags;
  const ex = pairing.excluded;
  const L = [];
  L.push('# تحليل التجربة الأولى لـ SolarMind-XR: الاختبار القبلي والبعدي ونتائج التجربة');
  L.push('');
  if (meta.fake) L.push('> **بيانات اصطناعية.** أُنتج هذا التقرير من بيانات تجريبية مصطنعة، وليس فيه أي رقم من نتائج التجربة.\n');
  L.push(`- السكربت: \`scripts/pilot-analysis/analyze.mjs\` الإصدار ${SCRIPT_VERSION} (يُسجَّل هنا رقم الإيداع في git: [COMMIT])`);
  if (meta.input) L.push(`- ملف الإدخال: \`${meta.input}\`، بصمة SHA-256: \`${meta.sha256}\``);
  if (meta.cohorts) L.push(`- الصفوف المشمولة: ${meta.cohorts.join('، ')}`);
  L.push('- البروتوكول: docs/proposal/10-pilot-protocol.md، القسم 10 (خطة التحليل مكتوبة قبل جمع البيانات)');
  L.push(`- فترات الثقة: إعادة المعاينة (bootstrap) بالمئين، B = ${BOOTSTRAP_B}، البذرة = ${BOOTSTRAP_SEED}`);
  L.push('');
  L.push('## 1. العيّنة والربط');
  L.push('');
  L.push('| البند | العدد |');
  L.push('|---|---|');
  L.push(`| متدرّبون (رمز الصف ورقم المتدرّب) لهم اختبار قبلي | ${result.learnersWithPre} |`);
  L.push(`| **المربوطون** (أول اختبار قبلي وأول اختبار بعدي في وقته أو بعده) | **${s.n}** |`);
  L.push(`| المنسحبون (لهم اختبار قبلي دون بعدي بعده) | ${fl.preWithoutPost} |`);
  L.push(`| اختبار بعدي بلا قبلي (لا يدخل التحليل) | ${fl.postWithoutPre} |`);
  L.push(`| حالات فيها أكثر من اختبار قبلي (استُعمل الأول) | ${fl.multiplePre} |`);
  L.push(`| حالات فيها أكثر من اختبار بعدي (استُعمل الأول بعد القبلي) | ${fl.multiplePost} |`);
  L.push(`| حالات اختلفت فيها الفئة العمرية بين الجلسات (اعتُمدت جلسة القبلي) | ${fl.ageBandConflict} |`);
  L.push('');
  L.push(`صفوف استُبعدت قبل الربط: صفوف الاختبار ${ex.testCohort}، بلا رمز صف أو رقم متدرّب ${ex.noLearnerNumber}، مجموع غير 8 أو درجة خارج المدى ${ex.badTotalOrScore}، مرحلة غير معروفة ${ex.badPhase}.`);
  L.push('');
  L.push(`المجموعات التي فيها من 1 إلى ${MIN_CELL - 1} متدرّبين تُحجب نتائجها، وتُحجب معها مجموعة ثانية إذا كان المجموع يكشف المجموعة المحجوبة. أعداد المدعوّين والموافقين ونسبة الإناث تؤخذ من قائمة المدرّب الورقية لا من هذا الملف.`);
  L.push('');
  L.push('## 2. السؤال البحثي الأول: الاختبار القبلي والبعدي (المتدرّبون المربوطون)');
  L.push('');
  if (s.n < MIN_CELL) {
    L.push(`عدد المربوطين أقل من ${MIN_CELL}: النتائج محجوبة.`);
  } else {
    L.push('| المقياس | القيمة |');
    L.push('|---|---|');
    L.push(`| عدد المربوطين | ${s.n} |`);
    L.push(`| متوسط القبلي % (فترة ثقة 95%) | ${f1(s.preMean)} ${ci(s.preCi)} |`);
    L.push(`| متوسط البعدي % (فترة ثقة 95%) | ${f1(s.postMean)} ${ci(s.postCi)} |`);
    L.push(`| متوسط الكسب الزوجي بالنقاط (فترة ثقة 95%) | ${f1(s.meanGain)} ${ci(s.meanGainCi)} |`);
    L.push(`| وسيط الكسب الزوجي بالنقاط (فترة ثقة 95%) | ${f1(s.medianGain)} ${ci(s.medianGainCi)} |`);
    L.push(`| اختبار ويلكوكسون للرتب ذات الإشارة (دقيق، ثنائي الطرف) | W+ = ${w.wPlus}، W− = ${w.wMinus}، الفروق غير الصفرية = ${w.n}، الفروق الصفرية المحذوفة = ${w.zeros}، p = ${fp(w.p)} |`);
    L.push(`| التقريب الطبيعي لويلكوكسون (للمقارنة فقط) | z = ${f2(w.zApprox)}، p = ${fp(w.pApprox)} |`);
    L.push(`| حجم الأثر: معامل الرتب الثنائي r | ${f2(w.r)} |`);
    L.push(`| حجم الأثر: d_z لكوهين (للمرجع) | ${f2(s.dz)} |`);
    L.push(`| متوسط الكسب المعياري g لكل متدرّب | ${f2(s.meanG)}${s.gUndefined ? ` (استُبعد ${s.gUndefined} ممن كانت درجتهم القبلية 100%: g غير معرَّف)` : ''} |`);
    L.push(`| الكسب المعياري من متوسطَي الصف (للمرجع) | ${f2(s.classG)} |`);
    L.push(`| بلوغ الإتقان (البعدي ${MASTERY_MIN_SCORE} من ${FORM_TOTAL} فأكثر) | ${s.masteryN} من ${s.n} (${f1(s.masteryPct)}%) |`);
    L.push('');
    L.push('### العتبة المسجّلة مسبقًا (البروتوكول 10.8)');
    L.push('');
    L.push(`- وسيط كسب موجب وفترة ثقته 95% فوق الصفر: **${verdict.medianOk ? 'نعم' : 'لا'}**`);
    L.push(`- متوسط الكسب المعياري g لا يقل عن ${PROMISING_G}: **${verdict.gOk ? 'نعم' : 'لا'}**`);
    L.push(`- يجوز وصف النتائج بأنها «واعدة»: **${verdict.met ? 'نعم' : 'لا، تُعرض النتائج كما هي'}**`);
  }
  L.push('');
  L.push('## 3. السؤال الرابع: بحسب الفئة العمرية (وصفي، بلا اختبارات بين المجموعات)');
  L.push('');
  L.push(groupTableAr(result.byAge, AR_AGE));
  L.push('');
  L.push('## 4. السؤال الرابع: بحسب الجنس، للمتدرّبين من 18 سنة فأكثر ممن ذكروه (وصفي)');
  L.push('');
  L.push('لا يُسأل من هم دون 18 سنة عن جنسهم. نسبة الإناث في الصف تؤخذ من إحصاء المدرسة في قائمة المدرّب.');
  L.push('');
  L.push(groupTableAr(result.bySex, AR_SEX));
  L.push('');
  if (result.rq2) {
    L.push('## 5. السؤال الثاني: السيناريوهات، المحاولة الأولى مقابل الأخيرة (وصفي)');
    L.push('');
    L.push('| السيناريو | المتدرّبون | من لهم محاولتان فأكثر | النجاح من أول تجربة، المحاولة الأولى | النجاح من أول تجربة، المحاولة الأخيرة | وسيط التلميحات: الأولى ثم الأخيرة | وسيط الثواني، المحاولة الأولى |');
    L.push('|---|---|---|---|---|---|---|');
    for (const sc of result.rq2.scenarios) {
      if (sc.suppressed) L.push(`| ${sc.id} | ${sc.n === 0 ? '0' : `أقل من ${MIN_CELL} (محجوب)`} | – | – | – | – | – |`);
      else L.push(`| ${sc.id} | ${sc.n} | ${sc.repeated} | ${f1(sc.firstAttemptFirstTryPct)}% | ${f1(sc.lastAttemptFirstTryPct)}% | ${f1(sc.firstAttemptMedianHints)} ثم ${f1(sc.lastAttemptMedianHints)} | ${f1(sc.firstAttemptMedianSeconds)} |`);
    }
    L.push('');
    L.push('| الفئة العمرية | المتدرّبون | المحاولات الأولى | حُلّت من أول تجربة |');
    L.push('|---|---|---|---|');
    for (const g of result.rq2.byAge) {
      const lab = AR_AGE[g.label] ?? g.label;
      if (g.suppressed && g.n === 0) L.push(`| ${lab} | 0 | – | – |`);
      else if (g.suppressed) L.push(`| ${lab} | ${g.secondary ? `محجوبة (لحماية مجموعة دون ${MIN_CELL})` : `أقل من ${MIN_CELL} (محجوبة)`} | – | – |`);
      else L.push(`| ${lab} | ${g.n} | ${g.firstAttempts} | ${f1(g.firstTryPct)}% |`);
    }
    L.push('');
  }
  if (result.rq6) {
    L.push('## 6. السؤال السادس (ثانوي): سؤال التحقق لكل قطعة، الإجابة الصحيحة من أول مرة');
    L.push('');
    L.push('| القطعة | من فهموها | من أجابوا سؤال التحقق | صحيحة من أول مرة |');
    L.push('|---|---|---|---|');
    if (!result.rq6.items.length) L.push('| (لا توجد صفوف للقطع في الملف) | – | – | – |');
    for (const it of result.rq6.items) {
      const u = it.understood === null ? `أقل من ${MIN_CELL}` : it.understood;
      if (it.suppressed) L.push(`| ${it.id} | ${u} | ${it.n === 0 ? '0' : `أقل من ${MIN_CELL} (محجوبة)`} | – |`);
      else L.push(`| ${it.id} | ${u} | ${it.n} | ${f1(it.correctFirstTryPct)}% |`);
    }
    L.push('');
  }
  const c = result.checklist;
  L.push('## 7. من قائمة المدرّب وسجل الجلسات واستمارات الرأي (السؤالان الثالث والخامس)');
  L.push('');
  if (!c) L.push('لم يُعطَ ملف القائمة (`--checklist`). تُملأ هذه البنود يدويًا من الاستمارات الورقية.');
  else {
    const v = (x) => (x === null || x === undefined ? '[ ]' : x);
    L.push('| البند | القيمة |');
    L.push('|---|---|');
    L.push(`| المدعوّون / الموافقون / المشاركون | ${v(c.invited)} / ${v(c.consented)} / ${v(c.participants)} |`);
    L.push(`| من 15 إلى 17 / من 18 إلى 24 (إحصاء المدرسة) | ${v(c.age15to17)} / ${v(c.age18to24)} |`);
    L.push(`| نسبة الإناث (إحصاء المدرسة) | ${c.femaleSuppressed ? `محجوبة (مجموعة دون ${MIN_CELL})` : c.femalePct === null ? '[ ]' : `${f1(c.femalePct)}%`} |`);
    L.push(`| السؤال الثالث: الجلسات المنفّذة / المخطّطة | ${v(c.sessionsDelivered)} / ${v(c.sessionsPlanned)}${c.sessionsDeliveredPct === null ? '' : ` (${f1(c.sessionsDeliveredPct)}%)`} |`);
    L.push(`| السؤال الثالث: الدقائق الضائعة بسبب الانقطاع أو الأجهزة | ${v(c.minutesLost)} |`);
    L.push(`| السؤال الخامس: استمارات الرأي المعادة | ${v(c.feedbackResponses)} |`);
    L.push(`| السؤال الخامس: «مفيد»، موافق | ${c.feedbackUsefulPct === null ? `غير متاح (يلزم ${MIN_CELL} استمارات فأكثر)` : `${f1(c.feedbackUsefulPct)}%`} |`);
    L.push(`| السؤال الخامس: «شعرت بالأمان»، موافق | ${c.feedbackSafePct === null ? `غير متاح (يلزم ${MIN_CELL} استمارات فأكثر)` : `${f1(c.feedbackSafePct)}%`} |`);
    L.push(`| حوادث الحماية | ${v(c.safeguardingIncidents)} |`);
    if (c.under18Postponed) L.push('| جزء من هم دون 18 سنة | مؤجَّل حتى القرار المكتوب للجنة الأخلاقيات |');
  }
  L.push('');
  L.push('## 8. حدود الدراسة (من البروتوكول)');
  L.push('');
  L.push('مجموعة واحدة بلا مجموعة ضابطة؛ الأسئلة الثمانية نفسها قبل التدريب وبعده (أثر الألفة)؛ درجة خشنة من 8 أسئلة (12.5 نقطة لكل سؤال)؛ معرفة فقط لا مهارات يدوية؛ مدرسة واحدة؛ مدة قصيرة. لا يثبت هذا التحليل علاقة سبب ونتيجة.');
  L.push('');
  return L.join('\n');
}

/** Plain-text block with the exact Q22 numbers to paste (English answer). */
export function renderQ22(q) {
  if (q.blocked) return `EOI Q22 (after Pilot 0): NOT FILLED. ${q.warnings.join('; ')}.\nUse the "today" version of Q22.\n`;
  const L = [];
  L.push('EOI Q22 ("after Pilot 0" version), numbers to paste:');
  for (const [k, v] of Object.entries(q.values)) L.push(`  [${k}] = ${v === null || v === undefined ? '(not available)' : v}`);
  L.push('');
  L.push('Filled answer (paste into docs/proposal/12-eoi-form-answers.md, then write the qualitative findings):');
  L.push('');
  L.push(q.text);
  L.push('');
  L.push(`Counted: ${q.words} words, ${q.text.length} characters (limit ${q.min}-${q.max} words: ${q.ok ? 'OK' : 'OUT OF LIMIT'}).`);
  L.push(`Without the qualitative placeholder: ${q.wordsWithoutQualitative} words, so the qualitative findings may use at most ${q.roomForQualitative} words.`);
  L.push('After pasting, run: python scripts/check-eoi-limits.py');
  for (const wn of q.warnings) L.push(`WARNING: ${wn}`);
  return `${L.join('\n')}\n`;
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const a = { input: null, out: null, json: null, cohorts: null, checklist: null, outdir: null, eoi: EOI_ANSWERS_PATH };
  for (let i = 0; i < argv.length; i++) {
    const v = argv[i];
    if (v === '--out') a.out = argv[++i];
    else if (v === '--json') a.json = argv[++i];
    else if (v === '--outdir') a.outdir = argv[++i];
    else if (v === '--checklist') a.checklist = argv[++i];
    else if (v === '--eoi') a.eoi = argv[++i];
    else if (v === '--cohorts') a.cohorts = argv[++i].split(',').map((c) => c.trim()).filter(Boolean);
    else if (v === '-h' || v === '--help') a.help = true;
    else a.input = v;
  }
  return a;
}

/** The results JSON: counts and statistics only. Learner keys never leave the script. */
export function resultsJson(result, meta = {}) {
  const { pairing, ...rest } = result;
  return {
    scriptVersion: SCRIPT_VERSION,
    synthetic: Boolean(meta.fake),
    input: meta.input ?? null,
    sha256: meta.sha256 ?? null,
    cohorts: meta.cohorts ?? null,
    ...rest,
    excluded: pairing.excluded,
    flags: pairing.flags,
    testCohortCount: pairing.testCohorts.length,
    q22: meta.q22 ?? null,
  };
}

export function main(argv = process.argv.slice(2)) {
  const a = parseArgs(argv);
  if (a.help || !a.input) {
    console.log([
      'usage: node scripts/pilot-analysis/analyze.mjs <export.csv|export.json> [options]',
      '  --checklist FILE   trainer checklist counts (JSON, see fixtures/synthetic-checklist.json)',
      '  --outdir DIR       write results.json, report.en.md, report.ar.md and q22.txt into DIR',
      '  --out FILE         English markdown report only (default: standard output)',
      '  --json FILE        results JSON only',
      '  --cohorts A,B      keep only these class codes',
      '  --eoi FILE         EOI answers file with the Q22 template (default: docs/proposal/12-eoi-form-answers.md)',
    ].join('\n'));
    return a.help ? 0 : 1;
  }
  const { rows, sha256, fake } = loadExport(a.input);
  const checklist = a.checklist ? JSON.parse(readFileSync(a.checklist, 'utf8')) : null;
  const result = analyse(rows, { cohorts: a.cohorts, checklist });
  const isFake = fake || Boolean(checklist?.SYNTHETIC);
  const meta = { input: basename(a.input), sha256, cohorts: a.cohorts, fake: isFake };
  let q22 = null;
  if (existsSync(a.eoi)) q22 = fillQ22(result, readQ22Template(a.eoi));
  const md = renderMarkdown(result, meta);
  const q22Text = q22 ? (isFake ? 'SYNTHETIC DATA: do not paste these numbers anywhere.\n' : '') + renderQ22(q22) : 'Q22 template not found: fill Q22 by hand from the report.\n';
  const json = JSON.stringify(resultsJson(result, { ...meta, q22 }), null, 2);
  if (a.outdir) {
    mkdirSync(a.outdir, { recursive: true });
    writeFileSync(join(a.outdir, 'report.en.md'), md, 'utf8');
    writeFileSync(join(a.outdir, 'report.ar.md'), renderMarkdownAr(result, meta), 'utf8');
    writeFileSync(join(a.outdir, 'results.json'), json, 'utf8');
    writeFileSync(join(a.outdir, 'q22.txt'), q22Text, 'utf8');
    process.stdout.write(`Wrote report.en.md, report.ar.md, results.json and q22.txt to ${a.outdir}\n\n${q22Text}`);
  } else {
    if (a.out) writeFileSync(a.out, md, 'utf8');
    else process.stdout.write(md);
    if (a.json) writeFileSync(a.json, json, 'utf8');
    if (a.out || a.json) process.stdout.write(q22Text);
  }
  return q22 && !q22.blocked && !q22.ok ? 2 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = main();
}
