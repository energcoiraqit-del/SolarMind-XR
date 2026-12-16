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

/**
 * 16/12/2026: the demo build ENFORCES its Content-Security-Policy (checked with 0 violations on the lab start, a
 * free-text question, the on-device AI via ?ai=1 and /stats?demo=1). The pure step is tested here on the real
 * public/_headers; the full build is checked by `npm run build:demo` itself.
 */
describe('build:demo headers (enforced CSP)', async () => {
  const { readFileSync } = await import('node:fs');
  // @ts-expect-error plain .mjs script without type declarations
  const { demoHeaders } = (await import('../scripts/deploy-env.mjs')) as { demoHeaders: (s: string, o?: { reportOnly?: boolean }) => { text?: string; error?: string } };
  const src = readFileSync(resolve(LAB, 'public', '_headers'), 'utf8');
  const cspLine = (h: string) => h.split(/\r?\n/).filter((l) => /^\s+Content-Security-Policy(-Report-Only)?:/.test(l));

  it('sends an enforced Content-Security-Policy, not report-only', () => {
    const r = demoHeaders(src);
    expect(r.error).toBeUndefined();
    const lines = cspLine(r.text!);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^\s+Content-Security-Policy: /);
    expect(r.text).not.toMatch(/^\s+Content-Security-Policy-Report-Only:/m);
  });

  it('keeps the demo offline-only and the policy strict', () => {
    const policy = cspLine(demoHeaders(src).text!)[0]!.replace(/^\s+Content-Security-Policy:\s*/, '');
    const dir = Object.fromEntries(policy.split(';').map((d) => d.trim().split(/\s+/)).map(([k, ...v]) => [k, v.join(' ')]));
    expect(dir['connect-src']).toBe("'self' blob: data:");
    expect(dir['default-src']).toBe("'self'");
    expect(dir['script-src']).toBe("'self' 'wasm-unsafe-eval'"); // WebAssembly only: no 'unsafe-eval', no 'unsafe-inline'
    expect(dir['worker-src']).toBe("'self' blob:");
    expect(dir['object-src']).toBe("'none'");
    expect(policy).not.toMatch(/supabase|<project-ref>|https?:/);
  });

  it('CSP_REPORT_ONLY=1 is the only way back to report-only', () => {
    const lines = cspLine(demoHeaders(src, { reportOnly: true }).text!);
    expect(lines[0]).toMatch(/^\s+Content-Security-Policy-Report-Only: /);
  });

  it('refuses a connect-src that would reach a database', () => {
    expect(demoHeaders(src.replace("connect-src 'self'", "connect-src 'self' https://x.example")).error).toMatch(/connect-src/);
  });
});

describe('web app manifest', async () => {
  const { existsSync, readFileSync } = await import('node:fs');
  const pub = resolve(LAB, 'public');
  const man = JSON.parse(readFileSync(resolve(pub, 'manifest.webmanifest'), 'utf8')) as {
    name: string; short_name: string; start_url: string; display: string; lang: string; dir: string;
    theme_color: string; background_color: string; icons: { src: string; sizes: string; type: string; purpose: string }[];
  };

  it('names the lab, in Arabic, right to left, standalone', () => {
    expect(man.name).toBe('مختبر SolarMind-XR');
    expect(man.short_name).toBe('SolarMind');
    expect(man).toMatchObject({ display: 'standalone', lang: 'ar', dir: 'rtl' });
    expect(['./', '/']).toContain(man.start_url);
    expect(man.theme_color).toMatch(/^#[0-9a-f]{6}$/);
    expect(man.background_color).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('has 192 and 512 icons, plus maskable, all present and of the stated size', () => {
    for (const [size, purpose] of [['192x192', 'any'], ['512x512', 'any'], ['512x512', 'maskable']] as const) {
      const icon = man.icons.find((i) => i.sizes === size && i.purpose === purpose);
      expect(icon, `${size} ${purpose}`).toBeTruthy();
      const png = readFileSync(resolve(pub, icon!.src));
      expect(png.subarray(1, 4).toString()).toBe('PNG');
      expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`).toBe(size);
    }
  });

  it('is linked from index.html, with a favicon.ico', () => {
    const html = readFileSync(resolve(LAB, 'index.html'), 'utf8');
    expect(html).toMatch(/<link rel="manifest" href="\/manifest\.webmanifest"/);
    expect(html).toMatch(/<link rel="icon" href="\/favicon\.ico"/);
    expect(existsSync(resolve(pub, 'favicon.ico'))).toBe(true);
    expect(readFileSync(resolve(pub, 'favicon.ico')).readUInt16LE(2)).toBe(1); // ICO type
  });
});
