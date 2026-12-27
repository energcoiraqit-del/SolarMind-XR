import { describe, expect, it } from 'vitest';
import { checks, form } from '../src/content/ar/checks';
import { items, quiz } from '../src/content/ar/items';

type Row = [string, string, string];
const ITEMS = items as Record<string, { rows: Row[] }>;
const rowText = (item: string, row: number) => ITEMS[item]!.rows[row]!.join(' ');

/** Strip Arabic diacritics (tanween, shadda, harakat) so «أربعاً» and «أربعا» compare equal. */
const norm = (s: string) => s.replace(/[ً-ْٰ]/g, '');
const STOP = new Set(['في', 'من', 'على', 'عن', 'مع', 'أو', 'ثم', 'لا', 'نعم', 'إلى', 'بعد', 'أن', 'قبل', 'فوق', 'تحت', 'هو', 'هي', 'كل']);
const words = (s: string) => norm(s).split(/[^\p{L}\p{N}.%]+/u).filter((w) => w.length >= 2 && !STOP.has(w));
const numbers = (s: string) => s.match(/\d+(?:\.\d+)?/g) ?? [];

describe('per-item check questions', () => {
  it('every item has at least one check, and ids are unique', () => {
    for (const id of Object.keys(items)) expect(checks.some((c) => c.item === id), id).toBe(true);
    expect(new Set(checks.map((c) => c.id)).size).toBe(checks.length);
  });

  it('every check is complete, points at a real item and an existing row', () => {
    for (const c of checks) {
      expect(ITEMS[c.item], c.id).toBeDefined();
      expect(Number.isInteger(c.row) && c.row >= 0 && c.row < ITEMS[c.item]!.rows.length, c.id).toBe(true);
      expect(c.q.length).toBeGreaterThan(5);
      expect(c.o.length).toBe(3);
      expect(new Set(c.o).size).toBe(3);
      expect(Number.isInteger(c.a) && c.a >= 0 && c.a < c.o.length).toBe(true);
      expect(c.why.length).toBeGreaterThan(10);
    }
  });

  it('the correct answer is supported by the text of its row', () => {
    for (const c of checks) {
      const text = norm(rowText(c.item, c.row));
      const right = c.o[c.a]!;
      const hits = words(right).filter((w) => text.includes(w));
      expect(hits.length, `${c.id}: «${right}» not found in row ${c.row}`).toBeGreaterThan(0);
      for (const n of numbers(right)) expect(text, `${c.id}: number ${n}`).toContain(n);
    }
  });

  it('spreads the correct answer evenly over 0, 1 and 2', () => {
    const count = [0, 0, 0];
    for (const c of checks) count[c.a]!++;
    expect(Math.max(...count) - Math.min(...count)).toBeLessThanOrEqual(1);
  });

  it('no option equals the "why" text, and the right option carries no reasoning', () => {
    for (const c of checks) {
      for (const o of c.o) {
        expect(o).not.toBe(c.why);
        expect(c.why.includes(o) && o.length > 20).toBe(false);
      }
      expect(c.o[c.a]).not.toMatch(/لأن|بسبب/);
    }
  });

  it('the right option is not given away by its length', () => {
    for (const c of checks) {
      const right = c.o[c.a]!.length;
      const longestOther = Math.max(...c.o.filter((_, i) => i !== c.a).map((o) => o.length));
      expect(right, c.id).toBeLessThanOrEqual(Math.ceil(longestOther * 1.3));
    }
  });
});

describe('audit 12/12/2026', () => {
  it('arguable questions are gone and the battery check uses the decided numbers', () => {
    for (const id of ['clampMeter-2', 'tools-2']) expect(checks.some((c) => c.id === id), id).toBe(false);
    const lfp = checks.find((c) => c.id === 'lfp-1')!;
    expect(lfp.q).toContain('100A');
    expect(lfp.q).toContain('135A');
    expect(checks.find((c) => c.id === 'hybrid-2')!.q).toContain('والشبكة مقطوعة');
  });
});

describe('fixed pre/post form', () => {
  it('has 8 existing checks, one per main item, in a stable order', () => {
    expect(form).toEqual(['hybrid-2', 'lfp-1', 'pv-1', 'dcBreaker-1', 'spd-1', 'dcCable-1', 'clampMeter-1', 'megger-1']);
    const qs = form.map((id) => checks.find((c) => c.id === id));
    expect(qs.every(Boolean)).toBe(true);
    expect(new Set(qs.map((c) => c!.item)).size).toBe(8);
  });
});

describe('legacy quiz export', () => {
  it('is built from the checks and keeps the old shape', () => {
    expect(quiz.length).toBe(checks.length);
    quiz.forEach((q, i) => {
      expect(q.q).toBe(checks[i]!.q);
      expect(q.a).toBe(checks[i]!.a);
      expect(q.reteach.length).toBeGreaterThan(10);
    });
  });
});
