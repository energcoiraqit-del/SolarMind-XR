/**
 * 14/12/2026: CI checks model-pins.json against scripts/fetch-model.mjs without downloading the model
 * (`--dry-run`: no network, no files written). Unit tests never need the model itself.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';

const LAB = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = join(LAB, 'scripts', 'fetch-model.mjs');
const PINS = JSON.parse(readFileSync(join(LAB, 'scripts', 'model-pins.json'), 'utf8'));
const tmp = mkdtempSync(join(tmpdir(), 'pins-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

function dry(pins?: object): { ok: boolean; out: string } {
  const args = [SCRIPT, '--dry-run'];
  if (pins) { const f = join(tmp, `p${Math.random().toString(36).slice(2)}.json`); writeFileSync(f, JSON.stringify(pins)); args.push('--pins', f); }
  try {
    return { ok: true, out: execFileSync(process.execPath, args, { encoding: 'utf8', stdio: 'pipe' }) };
  } catch (e) {
    const x = e as { stdout?: string; stderr?: string };
    return { ok: false, out: `${x.stdout ?? ''}${x.stderr ?? ''}` };
  }
}

describe('fetch-model --dry-run (no download)', () => {
  it('the committed pins are consistent', () => {
    const r = dry();
    expect(r.ok, r.out).toBe(true);
    expect(r.out).toMatch(/pins OK \(dry run, nothing downloaded\)/);
  });
  it('refuses a short commit, a bad hash, a missing role and a commit the credits do not name', () => {
    const files = PINS.files as { role: string; sha256: string }[];
    expect(dry({ ...PINS, commit: '614241f' }).out).toMatch(/full 40-character commit/);
    expect(dry({ ...PINS, files: files.map((f, i) => (i === 0 ? { ...f, sha256: 'abc' } : f)) }).out).toMatch(/sha256 must be 64/);
    expect(dry({ ...PINS, files: files.filter((f) => f.role !== 'tokenizer') }).out).toMatch(/role "tokenizer" appears 0 times/);
    expect(dry({ ...PINS, commit: 'a'.repeat(40) }).out).toMatch(/ASSET-CREDITS\.md does not name the pinned commit/);
    // 15/12/2026: the MIT text shipped with the model (scripts/model-LICENSE.txt → LICENSE.txt) names the same commit.
    expect(dry({ ...PINS, commit: 'a'.repeat(40) }).out).toMatch(/model-LICENSE\.txt does not name the pinned commit/);
    expect(dry({ ...PINS, dir: 'other-model' }).out).toMatch(/semantic\.ts does not load models\/other-model\//);
  });
});
