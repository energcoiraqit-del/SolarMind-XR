/**
 * The demo build (`npm run build:demo`, 16/12/2026) must never carry a database: the guard refuses
 * when either Supabase value or telemetry is set, and accepts a clean environment.
 */
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const LAB = resolve(__dirname, '..');

function runCheck(extra: Record<string, string>) {
  const env: Record<string, string> = { ...(process.env as Record<string, string>) };
  delete env.VITE_SUPABASE_URL;
  delete env.VITE_SUPABASE_ANON_KEY;
  delete env.VITE_TELEMETRY;
  return spawnSync(process.execPath, ['scripts/deploy-env.mjs', 'demo-check'], {
    cwd: LAB,
    env: { ...env, ...extra },
    encoding: 'utf8',
  });
}

describe('build:demo guard', () => {
  it('accepts an environment with no database values', () => {
    const r = runCheck({});
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('nothing will be recorded');
  });

  it('refuses when the database URL is set', () => {
    const r = runCheck({ VITE_SUPABASE_URL: 'https://abcdefghijklmnopqrst.supabase.co' });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('DEMO build');
  });

  it('refuses when the public key is set', () => {
    expect(runCheck({ VITE_SUPABASE_ANON_KEY: 'sb_publishable_x' }).status).toBe(1);
  });

  it('refuses mock telemetry', () => {
    expect(runCheck({ VITE_TELEMETRY: 'mock' }).status).toBe(1);
  });

  it('is wired into package.json', async () => {
    const pkg = (await import('../package.json')).default as { scripts: Record<string, string> };
    expect(pkg.scripts['build:demo']).toMatch(/demo-check.*fetch-model.*npm run build.*demo-finalize/);
  });
});
