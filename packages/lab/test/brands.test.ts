import { describe, expect, it } from 'vitest';

/**
 * UNICEF rule: no manufacturer brands, trademarks or model numbers in what the
 * trainee sees. Scans every string VALUE exported from src/content (object
 * keys such as the internal item id `mc4`, `item` references to those ids,
 * question ids (`id`) and the `form` list of question ids, and input-matching
 * patterns (RegExp) are not shown to the trainee, so they are skipped).
 */
const BANNED: RegExp[] = [
  /\bMC4\b/i, /megger/i, /meccano/i, /auxsol/i, /\bdeye\b/i, /growatt/i, /huawei/i,
  /lithium\s*nova/i, /\bKNQ3\b/i, /\bKNS3\b/i, /\bLN-?10\b/i,
  // Arabic spellings of the same names.
  /ميغر|ميجر|ميكانو|هواوي|غرووات/,
];

const INTERNAL = new Set(['item', 'id', 'form']);

const modules = import.meta.glob('../src/content/**/*.ts', { eager: true }) as Record<string, Record<string, unknown>>;

function strings(v: unknown, path: string, out: [string, string][]) {
  if (typeof v === 'string') out.push([path, v]);
  else if (v instanceof RegExp || typeof v === 'function') return;
  else if (Array.isArray(v)) v.forEach((x, i) => strings(x, `${path}[${i}]`, out));
  else if (v && typeof v === 'object') {
    // `item`, `id` and `form` hold internal ids (references, never shown).
    for (const [k, x] of Object.entries(v)) if (!INTERNAL.has(k)) strings(x, `${path}.${k}`, out);
  }
}

describe('brand scan of src/content', () => {
  it('found the content modules', () => {
    expect(Object.keys(modules).length).toBeGreaterThanOrEqual(4);
  });

  it('has no brand names, trademarks or model numbers in user-facing text', () => {
    const all: [string, string][] = [];
    for (const [file, mod] of Object.entries(modules)) strings(mod, file, all);
    const hits = all.flatMap(([p, s]) => BANNED.filter((re) => re.test(s)).map((re) => `${p}: ${re} in "${s.slice(0, 80)}"`));
    expect(hits).toEqual([]);
  });
});
