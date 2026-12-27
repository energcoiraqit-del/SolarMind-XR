/**
 * Public statistics page, demo mode (stats.html?demo=1): synthetic numbers from public/stats/demo.js.
 * Node only: demo.js runs in a bare VM context (no DOM, no fetch), and the page files are checked as text.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

const LAB = join(dirname(fileURLToPath(import.meta.url)), '..');
const PUB = join(LAB, 'public');
const DEMO_JS = readFileSync(join(PUB, 'stats', 'demo.js'), 'utf8');
const STATS_JS = readFileSync(join(PUB, 'stats', 'stats.js'), 'utf8');
const HTML = readFileSync(join(PUB, 'stats.html'), 'utf8');
const SQL = readFileSync(
  join(LAB, '..', 'impact-backend', 'supabase', 'migrations', '20261217000000_verified_rates.sql'),
  'utf8',
);

type Lib = {
  build: () => Record<string, any>;
  aggregate: (sessions: unknown[]) => Record<string, any>;
  GOVERNORATES: string[];
  mode: (search: string, cfg?: unknown) => { demo: boolean; forced: boolean; connected: boolean };
};
/** Loads demo.js in a fresh context with no fetch / XMLHttpRequest, as the page would (window = context). */
function load(): Lib {
  const ctx: Record<string, unknown> = { URLSearchParams };
  ctx.window = ctx;
  runInNewContext(DEMO_JS, ctx);
  return ctx.SolarMindStatsDemo as Lib;
}

describe('stats demo data (demo.js)', () => {
  it('is deterministic and needs no network', () => {
    expect(JSON.stringify(load().build())).toBe(JSON.stringify(load().build()));
    expect(DEMO_JS).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|Math\.random|Date\.now|new Date/);
  });

  it('has the same fields as get_public_stats_v2', () => {
    const s = load().build();
    const top = ['source', 'headline', 'trainees', 'verifiedTrainees', 'unverifiedTrainees', 'verified', 'genderReported',
      'femalePct', 'byAgeBand', 'scenariosSolved', 'firstTryPct', 'quiz', 'itemsUnderstood', 'itemChecks', 'byGovernorate',
      'otherGovernorates', 'co2AvoidedKg', 'k', 'updatedAt'];
    const verified = ['trainees', 'byAgeBand', 'scenariosSolved', 'itemsUnderstood', 'genderReported', 'femalePct',
      'firstTryPct', 'quiz', 'itemChecks'];
    const quiz = ['preCount', 'postCount', 'preAvgPct', 'postAvgPct', 'pairedCount', 'gainPct'];
    for (const k of [...top, ...verified, ...quiz, 'answered']) expect(SQL, k).toContain(`'${k}'`);
    expect(Object.keys(s).sort()).toEqual([...top, 'demo'].sort());
    expect(Object.keys(s.verified).sort()).toEqual([...verified].sort());
    expect(Object.keys(s.quiz).sort()).toEqual([...quiz].sort());
    expect(Object.keys(s.verified.quiz).sort()).toEqual([...quiz].sort());
    expect(Object.keys(s.itemChecks).sort()).toEqual(['answered', 'firstTryPct']);
    expect(s.demo).toBe(true);
    expect(s.source).toBe('demo');
    expect(s.co2AvoidedKg).toBeNull();
  });

  it('keeps the verified-trainee headline', () => {
    const s = load().build();
    expect(s.headline).toBe('verifiedTrainees');
    expect(s.verified.trainees).toBe(s.verifiedTrainees);
    expect(s.verifiedTrainees + s.unverifiedTrainees).toBe(s.trainees);
    expect(s.unverifiedTrainees).toBeGreaterThan(0);
    // Pilot-sized: 5 university classes of 14 to 22 students, plus a few self-registrations.
    expect(s.verifiedTrainees).toBeGreaterThanOrEqual(70);
    expect(s.verifiedTrainees).toBeLessThanOrEqual(110);
    expect(s.unverifiedTrainees).toBeLessThan(20);
  });

  it('keeps the female share (k = 5 passed)', () => {
    const s = load().build();
    for (const b of [s, s.verified]) {
      expect(b.genderReported).toBeGreaterThanOrEqual(5);
      expect(b.femalePct).toBeGreaterThan(0);
      expect(b.femalePct).toBeLessThan(100);
    }
  });

  it('hides every group under 5 (k = 5)', () => {
    const s = load().build();
    const bands = [s.byAgeBand, s.verified.byAgeBand].flatMap((b) => Object.values(b) as (number | null)[]);
    for (const n of bands) if (n !== null) expect(n === 0 || n >= 5).toBe(true);
    for (const g of s.byGovernorate) expect(g.trainees).toBeGreaterThanOrEqual(5);
    expect(s.otherGovernorates === null || s.otherGovernorates >= 5).toBe(true);
    for (const q of [s.quiz, s.verified.quiz]) for (const v of Object.values(q)) expect(v).not.toBeNull();
  });

  it('still hides a small group with the same k = 5 rules', () => {
    const { aggregate } = load();
    const person = (age: string, gov: string | null, gender: string | null) => ({
      verified: gov !== null, governorate: gov, learnerNo: gov ? 1 : null, ageBand: age, gender,
      scenarios: [], items: [], pre: null, post: null,
    });
    const list = [
      ...Array.from({ length: 6 }, () => person('18-24', 'ERB', 'female')),
      ...Array.from({ length: 3 }, () => person('25+', 'XYZ', null)),
    ];
    const s = aggregate(list);
    expect(s.byAgeBand).toEqual({ '15-17': 0, '18-24': 6, '25+': null }); // 3 people: hidden
    expect(s.byGovernorate).toEqual([{ code: 'ERB', trainees: 6 }]);
    expect(s.otherGovernorates).toBeNull(); // 3 people elsewhere: hidden
    expect(s.genderReported).toBe(6);
    expect(s.femalePct).toBe(100);
    expect(s.quiz.preCount).toBeNull();
  });

  it('follows Pilot 0: Erbil only, ages 18-24 only, no 15-17 counts', () => {
    const s = load().build();
    expect(s.byGovernorate.map((g: { code: string }) => g.code)).toEqual(['ERB']);
    expect(s.byGovernorate[0].trainees).toBe(s.verifiedTrainees);
    expect(s.otherGovernorates).toBeNull();
    for (const b of [s.byAgeBand, s.verified.byAgeBand]) {
      expect(b['15-17']).toBe(0);
      expect(b['25+']).toBe(0);
    }
    expect(s.byAgeBand['18-24']).toBe(s.trainees);
    expect(s.verified.byAgeBand['18-24']).toBe(s.verifiedTrainees);
    expect(load().GOVERNORATES).toEqual(['ERB']);
    expect(JSON.stringify(s)).not.toMatch(/BGD|ANB|Baghdad|Anbar|بغداد|الأنبار/);
    expect(DEMO_JS).not.toMatch(/'BGD'|'ANB'|'15-17' :|ageBand: '15-17'/);
  });

  it('never shows Nineveh or Mosul', () => {
    const s = load().build();
    expect(JSON.stringify(s)).not.toMatch(/NIN|Nineveh|نينوى|Mosul|الموصل/);
    expect(DEMO_JS).not.toMatch(/Nineveh|نينوى|Mosul|الموصل|'NIN'/);
  });

  it('chooses demo mode for ?demo=1 even with a real config, and when no config exists', () => {
    const { mode } = load();
    const real = { supabaseUrl: 'https://example.supabase.co', anonKey: 'anon' };
    expect(mode('?demo=1', real)).toEqual({ demo: true, forced: true, connected: true });
    expect(mode('?lang=en&demo=1', real).demo).toBe(true);
    expect(mode('', real)).toEqual({ demo: false, forced: false, connected: true });
    expect(mode('?demo=0', real).demo).toBe(false);
    expect(mode('', { supabaseUrl: '', anonKey: '' })).toEqual({ demo: true, forced: false, connected: false });
  });
});

describe('stats page wiring', () => {
  it('has no inline script and keeps its own CSP', () => {
    const scripts = [...HTML.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
    expect(scripts.map((m) => /src="([^"]+)"/.exec(m[1])?.[1])).toEqual(['stats/config.js', 'stats/demo.js', 'stats/stats.js']);
    for (const m of scripts) expect(m[2].trim()).toBe('');
    expect(HTML).toMatch(/http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self';/);
    expect(HTML).not.toMatch(/\son[a-z]+=/i);
  });

  it('never fetches in demo mode and shows the banner in both languages', () => {
    const load = STATS_JS.slice(STATS_JS.indexOf('function load()'));
    expect(load.indexOf('if (demoMode)')).toBeGreaterThan(-1);
    expect(load.indexOf('if (demoMode)')).toBeLessThan(load.indexOf('fetch('));
    expect(load.slice(0, load.indexOf('fetch('))).toMatch(/if \(demoMode\) \{[\s\S]*?return;\s*\}/);
    expect(STATS_JS).toContain("if (!demoMode) {\n    setInterval(");
    expect(STATS_JS).toContain("demoBannerTitle: 'بيانات تجريبية للعرض فقط — ليست نتائج حقيقية'");
    expect(STATS_JS).toContain("demoBannerTitle: 'Demo data for illustration only — not real results'");
    expect(HTML).toContain('بيانات تجريبية للعرض فقط — ليست نتائج حقيقية');
    expect(HTML).toContain('Demo data for illustration only — not real results');
  });

  it('says the under-18 phase is postponed in demo mode only, in both languages', () => {
    expect(STATS_JS.split('priv4Demo:').length - 1).toBe(2);
    expect(STATS_JS).toContain("priv4Demo: 'مرحلة من هم دون 18 سنة مؤجَّلة");
    expect(STATS_JS).toContain("priv4Demo: 'The under-18 phase is postponed");
    for (const line of STATS_JS.split('\n').filter((l) => l.includes('priv4Demo:'))) {
      expect(line).toContain('3/1/2027–14/1/2027');
      expect(line).not.toMatch(/January|يناير|كانون/);
    }
    expect(STATS_JS).toMatch(/if \(demo\) \{[\s\S]{0,400}t\('priv4Demo'\)/);
    // The real page keeps the guardian-consent rule as it is.
    expect(HTML).toContain('<li data-i18n="priv4">لا يُسجَّل من هم دون 18 سنة إلا داخل صف بإشراف مدرّب وبموافقة وليّ الأمر الورقية لدى المدرسة.</li>');
  });

  it('gives every bar chart a table alternative', () => {
    for (const id of ['ages', 'govs']) {
      expect(HTML).toContain(`<ul class="bars" id="${id}">`);
      expect(HTML).toContain(`<tbody id="${id}-table">`);
    }
    expect((HTML.match(/<details class="as-table">/g) ?? []).length).toBe(2);
    for (const k of ['tableShow', 'colAge', 'colGov', 'colTrainees', 'colShare', 'sourceDemo', 'statusDemo', 'noticeDemo', 'demoBannerAlt']) {
      expect(STATS_JS.split(`${k}:`).length - 1, k).toBe(2); // Arabic and English
    }
  });
});
