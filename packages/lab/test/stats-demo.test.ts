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
    expect(s.verifiedTrainees).toBeGreaterThan(100);
  });

  it('hides every group under 5 (k = 5) and shows a hidden group', () => {
    const s = load().build();
    const bands = [s.byAgeBand, s.verified.byAgeBand].flatMap((b) => Object.values(b) as (number | null)[]);
    for (const n of bands) if (n !== null) expect(n === 0 || n >= 5).toBe(true);
    expect(s.verified.byAgeBand['25+']).toBeNull(); // 3 adults in classes: hidden
    for (const g of s.byGovernorate) expect(g.trainees).toBeGreaterThanOrEqual(5);
    expect(s.otherGovernorates === null || s.otherGovernorates >= 5).toBe(true);
    for (const q of [s.quiz, s.verified.quiz]) for (const v of Object.values(q)) expect(v).not.toBeNull();
  });

  it('shows Erbil, Baghdad and Anbar only (never Nineveh)', () => {
    const s = load().build();
    const codes = s.byGovernorate.map((g: { code: string }) => g.code).sort();
    expect(codes).toEqual(['ANB', 'BGD', 'ERB']);
    expect(JSON.stringify(s)).not.toMatch(/NIN|Nineveh|نينوى|Mosul|الموصل/);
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
