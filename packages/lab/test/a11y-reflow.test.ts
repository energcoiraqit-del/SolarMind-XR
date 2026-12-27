/**
 * Accessibility, third round (14/12/2026, docs/ACCESSIBILITY.md A-18 and A-24).
 * Found in a live browser check of the lab at 320 x 256 and 640 x 400 CSS px (= 200 % zoom) with text-spacing overrides.
 * Node only: CSS checks.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const CSS = readFileSync(join(SRC, 'styles.css'), 'utf8');
const zOf = (sel: string) => Number(CSS.match(new RegExp(`(?:^|\\n)\\${sel}\\{[^}]*z-index:(\\d+)`))![1]);

describe('A-18 caption follows the browser font-size setting', () => {
  it('every caption font size is in rem, never px', () => {
    const sizes = [...CSS.matchAll(/\.caption\{[^}]*font-size:([^;}]+)/g)].map((m) => m[1]!);
    expect(sizes.length).toBeGreaterThanOrEqual(2); // desktop and phone rules
    for (const s of sizes) expect(s).toMatch(/rem$/);
  });
});

describe('A-24 focused controls are never hidden by the question card (2.4.11)', () => {
  const raise = CSS.match(/\n([^\n{]*\.go:has\(:focus-visible\)[^{]*)\{z-index:(\d+)\}/);
  it('menu, round buttons, walking pad and station rise above the card while they hold keyboard focus', () => {
    expect(raise).not.toBeNull();
    const sels = raise![1]!;
    for (const g of ['.go', '.fabs', '.move', '.station']) expect(sels).toContain(`${g}:has(:focus-visible)`);
    expect(Number(raise![2])).toBeGreaterThan(zOf('.qcard'));
  });
  it('stays below modal layers (About, explainer, photo viewer)', () => {
    const z = Number(raise![2]);
    for (const m of ['.about', '.explain', '.pv']) expect(z).toBeLessThan(zOf(m));
  });
});

describe('A-24 chat fits short screens (200 % zoom, 320 px)', () => {
  it('the chat scrolls instead of cutting its head or input row', () => {
    const last = [...CSS.matchAll(/\n\.chat\{([^}]*)\}/g)].map((m) => m[1]!).filter((b) => /overflow/.test(b)).pop()!;
    expect(last).toMatch(/overflow-y:auto/);
  });
  it('the message list may shrink on short screens', () => {
    expect(CSS).toMatch(/@media \(max-height:480px\)\{\.msgs\{min-height:64px\}\}/);
  });
});
