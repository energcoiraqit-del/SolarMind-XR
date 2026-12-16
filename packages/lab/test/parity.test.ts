/**
 * Arabic ↔ English parity. Every Arabic change must be mirrored in English (and the reverse):
 * same items and rows in the same order, the same numbers in every card value, the same checks
 * (item, answer, row, form), the same scenarios (options, correct answers, faults), the same gallery
 * files, and the same keys and {placeholders} in the UI and tutor text. See CONTRIBUTING.md.
 */
import { describe, expect, it } from 'vitest';
import { CONTENT, EN_DRAWINGS, localFile, pickLang } from '../src/content';
import { EXPLAINERS, explainerFile } from '../src/data/explainers';
// Plain .mjs build script (tests are not type-checked).
import { buildEnglish, EXPLAINER_IDS } from '../scripts/explainers-en.mjs';
import { GALLERY as AR_GALLERY } from '../src/content/ar/gallery';
import { GALLERY as EN_GALLERY } from '../src/content/en/gallery';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const AR = CONTENT.ar;
const EN = CONTENT.en;
const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');

type Row = readonly [string, string, string];
type ItemT = { name: string; note?: string; rows: readonly Row[] };
const items = (c: typeof AR) => c.items as unknown as Record<string, ItemT>;

const LETTER = /[\p{L}]/u;
/** Numbers in a text, in order ("2 × 32 A" → ["2", "32"]); Eastern digits folded. */
const nums = (s: string) =>
  (s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/٫/g, '.').match(/\d+(?:[.,]\d+)?/g) ?? []).map((x) => x.replace(',', '.'));
const placeholders = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort();

describe('language choice', () => {
  it('URL first, then the saved choice, then Arabic', () => {
    expect(pickLang('?lang=en', 'ar')).toBe('en');
    expect(pickLang('?lang=ar', 'en')).toBe('ar');
    expect(pickLang('', 'en')).toBe('en');
    expect(pickLang('?lang=fr', null)).toBe('ar');
    expect(pickLang(undefined, undefined)).toBe('ar');
  });
  it('directions', () => {
    expect(AR.dir).toBe('rtl');
    expect(EN.dir).toBe('ltr');
  });
});

describe('items', () => {
  const ar = items(AR), en = items(EN);
  it('same item ids in the same order', () => expect(Object.keys(en)).toEqual(Object.keys(ar)));
  it.each(Object.keys(ar))('%s: same rows, same numbers in each value, same note presence', (id) => {
    const a = ar[id]!, e = en[id]!;
    expect(e.rows.length, id).toBe(a.rows.length);
    expect(!!e.note, `${id} note`).toBe(!!a.note);
    a.rows.forEach((r, i) => {
      const v = e.rows[i]![1];
      if (!LETTER.test(r[1])) expect(v, `${id} row ${i}`).toBe(r[1]);
      expect(nums(v), `${id} row ${i} value «${r[1]}» / “${v}”`).toEqual(nums(r[1]));
    });
  });
  it('same zones and sections', () => {
    expect(Object.keys(EN.zones)).toEqual(Object.keys(AR.zones));
    expect(Object.keys(EN.sections)).toEqual(Object.keys(AR.sections));
  });
});

describe('checks', () => {
  it('same ids, item, answer index, row and option count', () => {
    expect(EN.checks.map((c) => c.id)).toEqual(AR.checks.map((c) => c.id));
    AR.checks.forEach((a, i) => {
      const e = EN.checks[i]!;
      expect([e.item, e.a, e.row, e.o.length], a.id).toEqual([a.item, a.a, a.row, a.o.length]);
    });
  });
  it('same pre/post form', () => expect(EN.form).toEqual(AR.form));
  it('same quiz answers', () => expect(EN.quiz.map((q) => [q.item, q.a])).toEqual(AR.quiz.map((q) => [q.item, q.a])));
});

type Why = { options: readonly string[]; answer: number };
type Scn = { title: string; controls: Record<string, string>; rows: readonly string[]; code: string; limits?: readonly (readonly string[])[]; why: Why; faults?: Record<string, { code: string; why: Why }> };
const scns = (c: typeof AR) => c.scenarios as unknown as Record<string, Scn>;
const codeOf = (s: string) => s.match(/^[A-Z]\d{2}/)?.[0] ?? '';

describe('scenarios', () => {
  const ar = scns(AR), en = scns(EN);
  it('same scenario ids in the same order', () => expect(Object.keys(en)).toEqual(Object.keys(ar)));
  it.each(Object.keys(ar))('%s: same controls, rows, code, options and answers', (id) => {
    const a = ar[id]!, e = en[id]!;
    expect(Object.keys(e.controls)).toEqual(Object.keys(a.controls));
    expect(e.rows.length).toBe(a.rows.length);
    expect(codeOf(e.code)).toBe(codeOf(a.code));
    expect([e.why.options.length, e.why.answer]).toEqual([a.why.options.length, a.why.answer]);
    expect(Object.keys(e.faults ?? {})).toEqual(Object.keys(a.faults ?? {}));
    for (const [k, f] of Object.entries(a.faults ?? {})) {
      const g = e.faults![k]!;
      expect(codeOf(g.code), `${id}.${k}`).toBe(codeOf(f.code));
      expect([g.why.options.length, g.why.answer], `${id}.${k}`).toEqual([f.why.options.length, f.why.answer]);
    }
    expect((e.limits ?? []).length).toBe((a.limits ?? []).length);
    (a.limits ?? []).forEach((l, i) => {
      const m = e.limits![i]!;
      expect(m.length).toBe(l.length);
      l.forEach((cell, j) => expect(nums(m[j]!), `${id} limits ${i}.${j}`).toEqual(nums(cell)));
    });
  });
  it('same scenario words', () => expect(Object.keys(EN.scenarioWords)).toEqual(Object.keys(AR.scenarioWords)));
});

describe('gallery', () => {
  it('same items, same files in the same order, same credit presence', () => {
    expect(Object.keys(EN_GALLERY)).toEqual(Object.keys(AR_GALLERY));
    for (const [id, list] of Object.entries(AR_GALLERY)) {
      const e = EN_GALLERY[id]!;
      expect(e.map((x) => x.file), id).toEqual(list!.map((x) => x.file));
      expect(e.map((x) => !!x.credit), id).toEqual(list!.map((x) => !!x.credit));
    }
  });
  it('every English drawing exists, is an Arabic gallery file, and en/ has no unlisted file', () => {
    const all = new Set(Object.values(AR_GALLERY).flatMap((l) => l!.map((x) => x.file)));
    for (const f of EN_DRAWINGS) {
      expect(existsSync(join(PUBLIC, 'items', 'en', f)), f).toBe(true);
      expect(all.has(f), f).toBe(true);
      expect(localFile(f, 'en')).toBe(`en/${f}`);
      expect(localFile(f, 'ar')).toBe(f);
    }
  });
});

/**
 * Same keys everywhere; same {placeholders} in every string; same array lengths, except the
 * language's own word lists (search words, speech rules, patterns), where only the keys must match.
 */
const OWN_WORDS = new Set([
  'ui.speech', 'ui.guard.topic', 'ui.guard.off',
  'tutor.stopwords', 'tutor.synonyms', 'tutor.phrases', 'tutor.prefixes', 'tutor.letterPrefixes', 'tutor.suffixes',
  'tutor.notItemNames', 'tutor.purposeSpecs', 'tutor.englishOff', 'tutor.topicExtra', 'tutor.compare',
]);
function sameShape(a: unknown, e: unknown, path: string, out: string[]) {
  if (OWN_WORDS.has(path)) return;
  if (path.startsWith('tutor.patterns.')) { if (!Array.isArray(e)) out.push(`${path}: not a list`); return; }
  if (typeof a === 'string') {
    if (typeof e !== 'string') { out.push(`${path}: not a string`); return; }
    const pa = placeholders(a), pe = placeholders(e);
    if (pa.join() !== pe.join()) out.push(`${path}: placeholders ${pa.join(' ')} ≠ ${pe.join(' ')}`);
    return;
  }
  if (a instanceof RegExp) { if (!(e instanceof RegExp)) out.push(`${path}: not a RegExp`); return; }
  if (Array.isArray(a)) {
    if (!Array.isArray(e)) { out.push(`${path}: not a list`); return; }
    if (a.length !== e.length) { out.push(`${path}: ${a.length} ≠ ${e.length} entries`); return; }
    a.forEach((x, i) => sameShape(x, e[i], `${path}.${i}`, out));
    return;
  }
  if (a && typeof a === 'object') {
    if (!e || typeof e !== 'object') { out.push(`${path}: not an object`); return; }
    const ka = Object.keys(a), ke = Object.keys(e);
    for (const k of ka) if (!ke.includes(k)) out.push(`${path}.${k}: missing in English`);
    for (const k of ke) if (!ka.includes(k)) out.push(`${path}.${k}: missing in Arabic`);
    for (const k of ka) if (ke.includes(k)) sameShape((a as Record<string, unknown>)[k], (e as Record<string, unknown>)[k], `${path}.${k}`, out);
    return;
  }
  if (typeof a !== typeof e) out.push(`${path}: ${typeof a} ≠ ${typeof e}`);
  else if (typeof a === 'number' && a !== e) out.push(`${path}: ${String(a)} ≠ ${String(e)}`);
}

describe('ui, live, tutor and scene text', () => {
  it.each(['ui', 'live', 'tutor', 'scene'] as const)('%s: same keys and placeholders', (k) => {
    const out: string[] = [];
    sameShape(AR[k], EN[k], k, out);
    expect(out).toEqual([]);
  });
  it('same tutor FAQ ids and items, same safety categories', () => {
    expect(EN.tutor.faq.map((f) => [f.id, f.item])).toEqual(AR.tutor.faq.map((f) => [f.id, f.item]));
    expect(Object.keys(EN.tutor.patterns).sort()).toEqual(Object.keys(AR.tutor.patterns).sort());
  });
});

describe('scene text (3D labels, signs, whiteboard)', () => {
  it('same numbers in every string', () => {
    const flat = (o: unknown, p = 'scene'): [string, string][] =>
      typeof o === 'string' ? [[p, o]] : Object.entries(o as object).flatMap(([k, v]) => flat(v, `${p}.${k}`));
    const en = new Map(flat(EN.scene));
    for (const [k, a] of flat(AR.scene)) expect(nums(en.get(k) ?? ''), k).toEqual(nums(a));
  });
  it('no Arabic letters in the English scene text', () => {
    expect(JSON.stringify(EN.scene)).not.toMatch(/\p{Script=Arabic}/u);
  });
});

/**
 * Every Arabic explainer (public/explainers/<id>.html + its script <id>.js) has an English copy
 * (public/explainers/en/<id>.html + <id>.js, built by scripts/explainers-en.mjs), and that copy is exactly what
 * the script builds from today's Arabic page. No page carries an inline script (the CSP has no 'unsafe-inline').
 */
describe('explainers', () => {
  const dir = join(PUBLIC, 'explainers');
  const arabic = readdirSync(dir).filter((f) => f.endsWith('.html'));
  it('the explainer list matches the files', () => {
    expect(arabic.map((f) => f.replace(/\.html$/, '')).sort()).toEqual([...EXPLAINERS].sort());
    expect([...EXPLAINER_IDS].sort()).toEqual([...EXPLAINERS].sort());
    for (const id of EXPLAINERS) {
      expect(explainerFile(id, 'ar')).toBe(`explainers/${id}.html`);
      expect(explainerFile(id, 'en')).toBe(`explainers/en/${id}.html`);
    }
  });
  it.each(arabic)('%s has an English copy with the same logic', (f) => {
    const enPath = join(dir, 'en', f);
    expect(existsSync(enPath), `missing public/explainers/en/${f}: run node scripts/explainers-en.mjs`).toBe(true);
    const id = f.replace(/\.html$/, '');
    const ar = readFileSync(join(dir, f), 'utf8'), en = readFileSync(enPath, 'utf8');
    const arJs = readFileSync(join(dir, `${id}.js`), 'utf8'), enJs = readFileSync(join(dir, 'en', `${id}.js`), 'utf8');
    for (const page of [ar, en]) {
      const tags = page.match(/<script\b[^>]*>/g) ?? [];
      expect(tags, 'one external module script, no inline script').toEqual([`<script type="module" src="./${id}.js">`]);
      expect(page).toContain(`<script type="module" src="./${id}.js"></script>`);
    }
    expect(en).toContain('<html lang="en" dir="ltr">');
    expect(en, 'Arabic left in the English copy').not.toMatch(/\p{Script=Arabic}/u);
    expect(enJs, 'Arabic left in the English script').not.toMatch(/\p{Script=Arabic}/u);
    const built = buildEnglish(id, ar, arJs);
    expect(built.errors, 'update the table in scripts/explainers-en.mjs').toEqual([]);
    expect(built.html === en, 'stale English copy: run node scripts/explainers-en.mjs').toBe(true);
    expect(built.js === enJs, 'stale English script: run node scripts/explainers-en.mjs').toBe(true);
  }, 30_000);
});
