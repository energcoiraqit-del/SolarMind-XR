/*
 * DEMO data for the public statistics page (stats.html). SYNTHETIC, NOT REAL RESULTS.
 *
 * Used only when the page is opened with ?demo=1, or when config.js is empty (no database yet).
 * The numbers are produced here, in the page, with no network: a fixed-seed random generator makes
 * the same made-up class sessions every time, and they are then aggregated with the SAME rules as the
 * public database function get_public_stats_v2 (packages/impact-backend/supabase/migrations/
 * 20261217000000_verified_rates.sql): the same field names, the verified-trainee headline, and every
 * group under 5 people hidden (null). Governorates: Erbil, Baghdad and Anbar only.
 *
 * stats.js shows these numbers only with a permanent banner «بيانات تجريبية للعرض فقط — ليست نتائج حقيقية»
 * / "Demo data for illustration only — not real results", and never together with database numbers.
 */
(function (root) {
  'use strict';

  var SEED = 20270101;
  var K = 5;
  var DEMO_GOVERNORATES = ['ERB', 'BGD', 'ANB'];
  var SCENARIOS = 5; // s1..s5
  var ITEMS = 26;

  /** mulberry32: small deterministic PRNG (public domain). Same seed, same sequence, in every browser. */
  function prng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var clamp = function (x, lo, hi) { return x < lo ? lo : x > hi ? hi : x; };
  /** Like PostgreSQL round(x, 1) for the positive and negative values used here (half away from zero). */
  var round1 = function (x) { return (x < 0 ? -1 : 1) * Math.round(Math.abs(x) * 10) / 10; };

  /** Made-up sessions: trainer-led classes (verified, with a governorate) plus a few self-registrations. */
  function makeSessions() {
    var rnd = prng(SEED);
    var out = [];

    function learner(verified, gov, no, age) {
      var skill = rnd();
      var s = {
        verified: verified, governorate: gov, learnerNo: no, ageBand: age,
        gender: rnd() < 0.92 ? (rnd() < 0.41 ? 'female' : 'male') : null,
        scenarios: [], items: [], pre: null, post: null
      };
      var solved = Math.floor(clamp(1 + skill * 4 + (rnd() - 0.5) * 1.5, 0, SCENARIOS));
      for (var i = 0; i < solved; i++) s.scenarios.push({ firstTry: rnd() < 0.35 + 0.4 * skill });
      var items = verified ? 12 + Math.floor(rnd() * (ITEMS - 11)) : Math.floor(rnd() * 11);
      for (var j = 0; j < items; j++) {
        s.items.push({ checked: rnd() < 0.9 ? rnd() < 0.55 + 0.35 * skill : null });
      }
      var preP = verified ? 0.95 : 0.5;
      if (rnd() < preP) {
        s.pre = Math.round(clamp(10 * (0.22 + 0.3 * skill) + (rnd() - 0.5) * 2, 0, 10));
        if (rnd() < (verified ? 0.84 : 0.4)) {
          s.post = Math.round(clamp(s.pre + 1 + rnd() * 3.2, 0, 10));
        }
      }
      return s;
    }

    // [governorate, number of classes]. A class is a school class (15-17) or a youth-centre class (18-24).
    [['ERB', 5], ['BGD', 6], ['ANB', 3]].forEach(function (p) {
      for (var c = 0; c < p[1]; c++) {
        var size = 16 + Math.floor(rnd() * 13);
        var age = rnd() < 0.55 ? '15-17' : '18-24';
        for (var n = 1; n <= size; n++) out.push(learner(true, p[0], n, age));
      }
    });
    // Exactly 3 adults (25+) in classes: under 5, so the page shows how a small group is hidden.
    var adults = 0;
    for (var i = out.length - 1; i >= 0 && adults < 3; i -= 17) { out[i].ageBand = '25+'; adults++; }
    // Self-registered opt-in sessions without a class code: not verified, no governorate.
    for (var u = 0; u < 38; u++) out.push(learner(false, null, null, rnd() < 0.55 ? '18-24' : '25+'));
    return out;
  }

  /** Aggregate like get_public_stats_v2: counts, rates, and k = 5 suppression (null = hidden). */
  function aggregate(sessions) {
    var ok = function (n) { return n >= K; };
    function part(list) {
      var g = { reported: 0, female: 0 }, sc = { solved: 0, solvers: 0, firstTry: 0 };
      var it = { items: 0, learners: 0, checks: 0, right: 0, checkers: 0 };
      var pre = [], post = [];
      list.forEach(function (s) {
        if (s.gender) { g.reported++; if (s.gender === 'female') g.female++; }
        if (s.scenarios.length) sc.solvers++;
        s.scenarios.forEach(function (r) { sc.solved++; if (r.firstTry) sc.firstTry++; });
        if (s.items.length) it.learners++;
        var checked = false;
        s.items.forEach(function (x) {
          it.items++;
          if (x.checked !== null) { it.checks++; checked = true; if (x.checked) it.right++; }
        });
        if (checked) it.checkers++;
        if (s.pre !== null) pre.push(10 * s.pre);
        if (s.post !== null) post.push(10 * s.post);
      });
      var avg = function (a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; };
      return {
        trainees: list.length,
        genderReported: g.reported,
        femalePct: ok(g.reported) ? round1((100 * g.female) / g.reported) : null,
        byAgeBand: ['15-17', '18-24', '25+'].reduce(function (o, b) {
          var n = list.filter(function (s) { return s.ageBand === b; }).length;
          o[b] = n === 0 || ok(n) ? n : null;
          return o;
        }, {}),
        scenariosSolved: sc.solved,
        firstTryPct: ok(sc.solvers) && sc.solved > 0 ? round1((100 * sc.firstTry) / sc.solved) : null,
        itemsUnderstood: ok(it.learners) || it.items === 0 ? it.items : null,
        itemChecks: {
          answered: ok(it.checkers) || it.checks === 0 ? it.checks : null,
          firstTryPct: ok(it.checkers) && it.checks > 0 ? round1((100 * it.right) / it.checks) : null
        },
        quiz: {
          preCount: ok(pre.length) ? pre.length : null,
          postCount: ok(post.length) ? post.length : null,
          preAvgPct: ok(pre.length) ? round1(avg(pre)) : null,
          postAvgPct: ok(post.length) ? round1(avg(post)) : null,
          pairedCount: null,
          gainPct: null
        }
      };
    }

    var all = part(sessions);
    var ver = part(sessions.filter(function (s) { return s.verified; }));
    // Gain: numbered learners (class sessions) with both tests, so it is class-only in both blocks.
    var gains = sessions.filter(function (s) { return s.learnerNo !== null && s.pre !== null && s.post !== null; })
      .map(function (s) { return 10 * (s.post - s.pre); });
    var gq = function (q) {
      q.pairedCount = ok(gains.length) ? gains.length : null;
      q.gainPct = ok(gains.length) ? round1(gains.reduce(function (x, y) { return x + y; }, 0) / gains.length) : null;
    };
    gq(all.quiz);
    gq(ver.quiz);

    var gov = {};
    sessions.forEach(function (s) { if (s.governorate) gov[s.governorate] = (gov[s.governorate] || 0) + 1; });
    var codes = Object.keys(gov);
    var shown = codes.filter(function (c) { return ok(gov[c]); })
      .sort(function (a, b) { return gov[b] - gov[a] || (a < b ? -1 : 1); })
      .map(function (c) { return { code: c, trainees: gov[c] }; });
    var small = codes.filter(function (c) { return !ok(gov[c]); }).reduce(function (x, c) { return x + gov[c]; }, 0);

    return {
      source: 'demo',
      demo: true,
      headline: 'verifiedTrainees',
      trainees: all.trainees,
      verifiedTrainees: ver.trainees,
      unverifiedTrainees: all.trainees - ver.trainees,
      verified: {
        trainees: ver.trainees,
        byAgeBand: ver.byAgeBand,
        scenariosSolved: ver.scenariosSolved,
        itemsUnderstood: ver.itemsUnderstood,
        genderReported: ver.genderReported,
        femalePct: ver.femalePct,
        firstTryPct: ver.firstTryPct,
        quiz: ver.quiz,
        itemChecks: ver.itemChecks
      },
      genderReported: all.genderReported,
      femalePct: all.femalePct,
      byAgeBand: all.byAgeBand,
      scenariosSolved: all.scenariosSolved,
      firstTryPct: all.firstTryPct,
      quiz: all.quiz,
      itemsUnderstood: all.itemsUnderstood,
      itemChecks: all.itemChecks,
      byGovernorate: shown,
      otherGovernorates: ok(small) ? small : null,
      co2AvoidedKg: null,
      k: K,
      updatedAt: null
    };
  }

  /** The demo payload: same shape as get_public_stats_v2, plus source 'demo' and demo: true. */
  function build() {
    var s = aggregate(makeSessions());
    // Safety net: never show Nineveh (or any governorate outside the demo list) in demo data.
    s.byGovernorate = s.byGovernorate.filter(function (g) { return DEMO_GOVERNORATES.indexOf(g.code) !== -1; });
    return s;
  }

  /**
   * Which mode the page runs in. Demo when the address has ?demo=1 (even with a real config: then the
   * page fetches nothing and still shows the banner), or when config.js is empty. Never both.
   */
  function mode(search, cfg) {
    var params = new URLSearchParams(search || '');
    var c = cfg || {};
    var connected = !!(String(c.supabaseUrl || '').trim() && String(c.anonKey || '').trim());
    var forced = params.get('demo') === '1';
    return { demo: forced || !connected, forced: forced, connected: connected };
  }

  root.SolarMindStatsDemo = { build: build, mode: mode, SEED: SEED, GOVERNORATES: DEMO_GOVERNORATES.slice() };
})(typeof window !== 'undefined' ? window : globalThis);
