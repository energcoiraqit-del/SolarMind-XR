import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
// @ts-ignore plain ESM build script without type declarations
import { buildHtml, parseCredits, shortCredit } from '../scripts/credits.mjs';
import { GALLERY } from '../src/content/ar/gallery';

/**
 * Media provenance (UNICEF / DPG): every file served from public/items and
 * public/textures must have its own row in ASSET-CREDITS.md, and no JPEG may
 * carry EXIF GPS data (location of the photographer).
 */
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = join(ROOT, 'public');
const DIRS = ['items', 'textures'];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

/** Media only: a README or other note in these folders needs no credit row. */
const files = DIRS.flatMap((d) => walk(join(PUBLIC, d)))
  .map((p) => relative(PUBLIC, p).split(sep).join('/'))
  .filter((f) => !/\.(md|txt)$/i.test(f));
const credits = readFileSync(join(ROOT, 'ASSET-CREDITS.md'), 'utf8');
const rows = credits.split('\n').filter((l) => l.trim().startsWith('|'));

/** True if the JPEG has an EXIF block whose IFD0 points to a GPS IFD (tag 0x8825). */
function hasExifGps(buf: Buffer): boolean {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return false;
  let i = 2;
  while (i + 4 <= buf.length && buf[i] === 0xff) {
    const marker = buf[i + 1];
    if (marker === 0xda || marker === 0xd9) break; // start of scan / end of image
    const len = buf.readUInt16BE(i + 2);
    if (marker === 0xe1 && buf.toString('latin1', i + 4, i + 10) === 'Exif\0\0') {
      const t = i + 10; // TIFF header
      const le = buf.toString('latin1', t, t + 2) === 'II';
      const u16 = (o: number) => (le ? buf.readUInt16LE(o) : buf.readUInt16BE(o));
      const u32 = (o: number) => (le ? buf.readUInt32LE(o) : buf.readUInt32BE(o));
      const ifd0 = t + u32(t + 4);
      const n = u16(ifd0);
      for (let k = 0; k < n; k++) if (u16(ifd0 + 2 + k * 12) === 0x8825) return true;
    }
    i += 2 + len;
  }
  return false;
}

describe('public media credits', () => {
  it('finds the media files', () => {
    expect(files.length).toBeGreaterThan(30);
  });

  it.each(files)('%s has a row in ASSET-CREDITS.md', (f) => {
    expect(rows.some((r) => r.includes(`\`${f}\``)), `add a row for \`${f}\` to ASSET-CREDITS.md`).toBe(true);
  });

  it.each(files.filter((f) => /\.jpe?g$/i.test(f)))('%s has no EXIF GPS data', (f) => {
    expect(hasExifGps(readFileSync(join(PUBLIC, f)))).toBe(false);
  });
});

describe('credits reach users (CC BY attribution)', () => {
  type Row = { path: string; licence: string; link: string; kind: string };
  const parsed: Row[] = parseCredits(credits);
  const byPath = new Map(parsed.map((r) => [r.path, r]));

  it('public/credits.html is in sync with ASSET-CREDITS.md (run `node scripts/credits.mjs`)', () => {
    expect(readFileSync(join(PUBLIC, 'credits.html'), 'utf8').replace(/\r\n/g, '\n')).toBe(buildHtml(credits));
  });

  it('every media file appears on the credits page with a known licence', () => {
    for (const f of files) {
      const r = byPath.get(f);
      expect(r, f).toBeDefined();
      expect(r!.licence, f).toMatch(/^(CC BY [234]\.0|CC0|Public domain)$/);
      if (r!.kind === 'third') expect(r!.link, f).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
    }
  });

  it('every gallery credit line matches ASSET-CREDITS.md', () => {
    for (const [id, list] of Object.entries(GALLERY)) {
      for (const e of list ?? []) {
        const r = byPath.get(`items/${e.file}`);
        expect(r, `${id}: items/${e.file}`).toBeDefined();
        expect(e.credit, `${id}: ${e.file}`).toBe(shortCredit(r));
      }
    }
  });
});
