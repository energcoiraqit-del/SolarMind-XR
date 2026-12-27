#!/usr/bin/env node
/**
 * Go-live build guard for the hosted lab (14/12/2026). Used by `npm run build:deploy`:
 *
 *   node scripts/deploy-env.mjs check      before the build: the two public Supabase values must be set
 *                                          and well formed, else stop with a clear message (exit 1)
 *   node scripts/deploy-env.mjs finalize   after the build: fill dist/_headers (CSP connect-src) from the
 *                                          same values and check dist/stats/config.js and the lab bundle
 *
 * Values are read exactly as Vite reads them (loadEnv: .env files plus the process environment, the process
 * environment winning), so the guard, the lab and the stats page always agree:
 *   VITE_SUPABASE_URL       https://<project-ref>.supabase.co         (required)
 *   VITE_SUPABASE_ANON_KEY  the anon / publishable key, public by design (required)
 *   VITE_TUTOR_URL          optional; its origin is added to connect-src
 *   CSP_ENFORCE             optional; "1" sends Content-Security-Policy instead of the default
 *                           Content-Security-Policy-Report-Only (the lead decides when)
 *
 * Demo build for the EOI / reviewers link (16/12/2026). Used by `npm run build:demo`:
 *
 *   node scripts/deploy-env.mjs demo-check     before the build: the Supabase values must NOT be set (a demo
 *                                              records nothing), and VITE_TELEMETRY must not be "mock"
 *   node scripts/deploy-env.mjs demo-finalize  after the build: remove the Supabase placeholder from the CSP and
 *                                              ENFORCE it (16/12/2026: checked with 0 violations on the lab, the
 *                                              tutor, the on-device AI and the stats page; CSP_REPORT_ONLY=1 keeps
 *                                              it report-only), check no database address is in the bundle or
 *                                              stats config, check the on-device model files, write dist/DEMO.txt
 *
 * Nothing secret ever passes through here: a service_role / secret key is REJECTED, never written.
 * The plain `npm run build` (CI, local demos) is unchanged and still builds without these values.
 * No file in the repository is edited: only dist/.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';

const LAB = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(LAB, 'dist');
const PLACEHOLDER = 'https://<project-ref>.supabase.co';

/** Short, bilingual failure: the build log is read by the lead. */
function fail(en, ar) {
  console.error('\n[deploy-env] STOP: ' + en);
  console.error('[deploy-env] توقّف: ' + ar);
  console.error('[deploy-env] Guide / الدليل: docs/deploy/03-go-live-checklist.ar.md\n');
  process.exit(1);
}

function readEnv() {
  const env = loadEnv(process.env.MODE || 'production', LAB, '');
  const pick = (k) => String(env[k] ?? process.env[k] ?? '').trim();
  return {
    url: pick('VITE_SUPABASE_URL').replace(/\/+$/, ''),
    key: pick('VITE_SUPABASE_ANON_KEY'),
    tutor: pick('VITE_TUTOR_URL'),
    enforce: pick('CSP_ENFORCE') === '1',
    reportOnly: pick('CSP_REPORT_ONLY') === '1',
  };
}

/** Decodes a JWT payload without verifying it (only to read the "role" claim). */
function jwtRole(key) {
  const parts = key.split('.');
  if (parts.length !== 3) return null;
  try {
    return JSON.parse(Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')).role ?? '';
  } catch {
    return null;
  }
}

/** Returns the origin to allow in connect-src, after checking both values. Exits on any problem. */
export function validate({ url, key }) {
  if (!url && !key)
    fail(
      'VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are not set. Add them as build variables in the hosting settings (Cloudflare Pages: Settings > Variables; GitHub Pages: repository Variables), then build again.',
      'القيمتان VITE_SUPABASE_URL وVITE_SUPABASE_ANON_KEY غير موجودتين. أضفهما في متغيرات البناء في الاستضافة، ثم أعد البناء.',
    );
  if (!url) fail('VITE_SUPABASE_URL is not set (the key is).', 'القيمة VITE_SUPABASE_URL غير موجودة (المفتاح موجود).');
  if (!key) fail('VITE_SUPABASE_ANON_KEY is not set (the URL is).', 'القيمة VITE_SUPABASE_ANON_KEY غير موجودة (العنوان موجود).');

  // ---- the key: public anon / publishable only ----
  if (/^sb_secret_/i.test(key) || /service_role/i.test(key))
    fail(
      'VITE_SUPABASE_ANON_KEY holds a SECRET key. Remove it from the hosting settings now and rotate it in Supabase. Use the anon / publishable key only.',
      'في VITE_SUPABASE_ANON_KEY مفتاح سري. احذفه من إعدادات الاستضافة فوراً وغيّره في Supabase. استعمل المفتاح العام فقط.',
    );
  const role = jwtRole(key);
  if (role !== null) {
    if (role === 'service_role')
      fail(
        'VITE_SUPABASE_ANON_KEY is the service_role key. Remove it from the hosting settings now and rotate it in Supabase. Use the anon key only.',
        'في VITE_SUPABASE_ANON_KEY مفتاح service_role السري. احذفه من إعدادات الاستضافة فوراً وغيّره في Supabase. استعمل مفتاح anon فقط.',
      );
    if (role !== 'anon')
      fail(`VITE_SUPABASE_ANON_KEY has role "${role}", expected "anon".`, `دور المفتاح "${role}" وليس "anon".`);
  } else if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) {
    fail(
      'VITE_SUPABASE_ANON_KEY does not look like an anon key (eyJ...) or a publishable key (sb_publishable_...). Check for a copy mistake or extra spaces.',
      'المفتاح لا يشبه مفتاح anon (يبدأ بـ eyJ) ولا مفتاح publishable (يبدأ بـ sb_publishable_). تحقّق من النسخ ومن المسافات.',
    );
  }

  // ---- the URL: the project address only ----
  let u;
  try {
    u = new URL(url);
  } catch {
    fail(`VITE_SUPABASE_URL is not a web address: "${url}".`, `القيمة VITE_SUPABASE_URL ليست عنواناً صحيحاً: "${url}".`);
  }
  const local = u.hostname === '127.0.0.1' || u.hostname === 'localhost';
  if (u.protocol !== 'https:' && !(local && u.protocol === 'http:'))
    fail('VITE_SUPABASE_URL must start with https://', 'يجب أن يبدأ VITE_SUPABASE_URL بـ https://');
  if (u.pathname !== '/' || u.search || u.hash)
    fail(
      `VITE_SUPABASE_URL must be the Project URL only, like https://abcdefgh.supabase.co (no /rest/v1 or other path). Got "${url}".`,
      `ضع عنوان المشروع وحده، مثل https://abcdefgh.supabase.co دون /rest/v1 أو أي مسار. القيمة الحالية "${url}".`,
    );
  if (!local && !/^[a-z0-9]{20}\.supabase\.co$/.test(u.hostname))
    console.warn(`[deploy-env] note: ${u.hostname} is not a standard <20-letter-ref>.supabase.co address (custom domain?). Continuing.`);
  if (role === null) console.warn('[deploy-env] note: publishable key in use; confirm rows arrive (docs/deploy/02, section 8).');
  return u.origin;
}

function check() {
  const env = readEnv();
  const origin = validate(env);
  console.log(`[deploy-env] OK: Supabase project ${origin} (key: ${jwtRole(env.key) === 'anon' ? 'anon' : 'publishable'}, public).`);
  console.log(`[deploy-env] CSP mode after build: ${env.enforce ? 'ENFORCED (CSP_ENFORCE=1)' : 'report-only (default)'}.`);
}

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)]));
}

function finalize() {
  const env = readEnv();
  const origin = validate(env);
  if (!existsSync(join(DIST, 'index.html'))) fail('dist/ has no build. Run the build first.', 'لا يوجد بناء في dist/. شغّل البناء أولاً.');

  // 1. The lab bundle must carry the URL (Vite writes VITE_ values into the JS at build time).
  const bundled = walk(join(DIST, 'assets')).some((f) => f.endsWith('.js') && readFileSync(f, 'utf8').includes(env.url));
  if (!bundled)
    fail('The built lab does not contain VITE_SUPABASE_URL: recording would stay off.', 'المختبر المبني لا يحتوي عنوان القاعدة، فسيبقى التسجيل مطفأً.');

  // 2. The stats page config: written by vite.config.ts from the same two values; written here if absent.
  const cfgPath = join(DIST, 'stats', 'config.js');
  const cfg = existsSync(cfgPath) ? readFileSync(cfgPath, 'utf8') : '';
  if (!cfg.includes(JSON.stringify(env.url)) || !cfg.includes(JSON.stringify(env.key))) {
    mkdirSync(dirname(cfgPath), { recursive: true });
    writeFileSync(
      cfgPath,
      `/* Generated at build time from VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (packages/lab/scripts/deploy-env.mjs). */\n` +
        `window.SOLARMIND_STATS_CONFIG = {\n  supabaseUrl: ${JSON.stringify(env.url)},\n  anonKey: ${JSON.stringify(env.key)},\n};\n`,
    );
    console.log('[deploy-env] wrote dist/stats/config.js');
  }

  // 3. dist/_headers: fill the project origin (and the tutor origin) in connect-src; report-only unless CSP_ENFORCE=1.
  const hPath = join(DIST, '_headers');
  if (!existsSync(hPath)) fail('dist/_headers is missing (public/_headers was not copied).', 'الملف dist/_headers غير موجود.');
  let h = readFileSync(hPath, 'utf8');
  if (!h.includes(PLACEHOLDER) && !h.includes(origin))
    fail('dist/_headers has no Supabase entry in connect-src to fill.', 'لا يوجد في dist/_headers مكان لعنوان القاعدة.');
  let extra = '';
  if (env.tutor) {
    try {
      const t = new URL(env.tutor).origin;
      if (!h.includes(t)) extra = ' ' + t;
    } catch {
      fail(`VITE_TUTOR_URL is not a web address: "${env.tutor}".`, `القيمة VITE_TUTOR_URL ليست عنواناً صحيحاً.`);
    }
  }
  h = h.split(PLACEHOLDER).join(origin + extra);
  const lines = h.split(/\r?\n/);
  const cspLines = lines.filter((l) => /^\s+Content-Security-Policy(-Report-Only)?:/.test(l));
  if (cspLines.length !== 1) fail('dist/_headers should hold exactly one CSP line.', 'يجب أن يحتوي dist/_headers سطر CSP واحداً.');
  if (env.enforce) h = h.replace(/^(\s+)Content-Security-Policy-Report-Only:/m, '$1Content-Security-Policy:');
  if (h.split(/\r?\n/).some((l) => !l.trimStart().startsWith('#') && l.includes('<project-ref>'))) fail('dist/_headers still contains <project-ref>.', 'ما زال dist/_headers يحتوي <project-ref>.');
  writeFileSync(hPath, h);
  const mode = /^\s+Content-Security-Policy:/m.test(h) ? 'ENFORCED' : 'report-only';
  console.log(`[deploy-env] dist/_headers: connect-src allows ${origin}${extra}; CSP is ${mode}.`);
  console.log('[deploy-env] ready to publish: lab recording ON (after consent), stats page connected.');
}

/**
 * The demo build's dist/_headers, from public/_headers (pure, tested in test/deploy-demo-guard.test.ts): the Supabase
 * placeholder is removed (connect-src becomes exactly 'self' blob: data:) and the policy is ENFORCED, unless
 * reportOnly. Returns { text } or { error }.
 */
export function demoHeaders(src, { reportOnly = false } = {}) {
  let h = src.split(' ' + PLACEHOLDER).join('');
  if (h.split(/\r?\n/).some((l) => !l.trimStart().startsWith('#') && l.includes('<project-ref>'))) return { error: 'dist/_headers still contains <project-ref>.' };
  if (!reportOnly) h = h.replace(/^(\s+)Content-Security-Policy-Report-Only:/m, '$1Content-Security-Policy:');
  const csp = h.split(/\r?\n/).filter((l) => /^\s+Content-Security-Policy(-Report-Only)?:/.test(l));
  if (csp.length !== 1) return { error: 'dist/_headers should hold exactly one CSP line.' };
  const connect = /connect-src ([^;]*)/.exec(csp[0])?.[1].trim();
  if (connect !== "'self' blob: data:") return { error: `The demo CSP connect-src must be exactly 'self' blob: data: (got "${connect}").` };
  return { text: h };
}

/** Demo build: the lab must record nothing, so the two database values must be absent. */
function demoCheck() {
  const env = readEnv();
  if (env.url || env.key)
    fail(
      'This is a DEMO build: VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY must NOT be set (remove them from .env files and the environment). For the real pilot use `npm run build:deploy`.',
      'هذا بناء عرض: يجب ألا تكون VITE_SUPABASE_URL وVITE_SUPABASE_ANON_KEY موجودتين (احذفهما من ملفات .env ومن البيئة). للتجربة الحقيقية استعمل npm run build:deploy.',
    );
  const tele = String(loadEnv(process.env.MODE || 'production', LAB, '').VITE_TELEMETRY ?? process.env.VITE_TELEMETRY ?? '').trim();
  if (tele && tele !== 'off')
    fail(`VITE_TELEMETRY is "${tele}"; a demo build must leave it unset.`, `القيمة VITE_TELEMETRY هي "${tele}"؛ يجب تركها فارغة في بناء العرض.`);
  console.log('[deploy-env] DEMO build: no database, nothing will be recorded.');
}

function demoFinalize() {
  const env = readEnv();
  if (env.url || env.key) fail('Database values appeared during the demo build.', 'ظهرت قيم قاعدة البيانات أثناء بناء العرض.');
  if (!existsSync(join(DIST, 'index.html'))) fail('dist/ has no build. Run the build first.', 'لا يوجد بناء في dist/. شغّل البناء أولاً.');

  // 1. No database address anywhere in the shipped code or the stats config.
  const code = walk(DIST).filter((f) => /\.(js|html)$/.test(f) && !f.includes(join('dist', 'models')));
  const hit = code.find((f) => /[a-z0-9]{20}\.supabase\.co/.test(readFileSync(f, 'utf8')));
  if (hit) fail(`A database address was found in ${hit}.`, `وُجد عنوان قاعدة بيانات في ${hit}.`);
  const cfgPath = join(DIST, 'stats', 'config.js');
  if (existsSync(cfgPath) && /supabaseUrl:\s*['"]https?:/.test(readFileSync(cfgPath, 'utf8')))
    fail('dist/stats/config.js is filled; a demo must ship it empty.', 'الملف dist/stats/config.js معبّأ؛ يجب أن يبقى فارغاً في العرض.');

  // 2. The on-device model: every file listed in its manifest, with the right size.
  const pins = JSON.parse(readFileSync(join(LAB, 'scripts', 'model-pins.json'), 'utf8'));
  const mdir = join(DIST, 'models', pins.dir);
  const manPath = join(mdir, 'manifest.json');
  if (!existsSync(manPath)) fail('The tutor model is missing from dist/models (fetch-model did not run).', 'نموذج المرشد غير موجود في dist/models.');
  const man = JSON.parse(readFileSync(manPath, 'utf8'));
  let total = 0;
  for (const part of man.model.parts) {
    const f = join(mdir, part);
    if (!existsSync(f)) fail(`Model part missing: ${part}`, `جزء من النموذج مفقود: ${part}`);
    total += readFileSync(f).length;
  }
  if (total !== man.model.size) fail('Model parts do not add up to the pinned size.', 'أجزاء النموذج لا تساوي الحجم المثبّت.');
  for (const fl of man.files) {
    const f = join(mdir, fl.name);
    if (!existsSync(f) || readFileSync(f).length !== fl.size) fail(`Model file missing or wrong size: ${fl.name}`, `ملف النموذج مفقود أو حجمه خطأ: ${fl.name}`);
  }

  // 3. CSP: drop the Supabase placeholder (nothing to connect to: connect-src is 'self' blob: data:) and enforce it.
  //    CSP_REPORT_ONLY=1 is the escape hatch (keeps Content-Security-Policy-Report-Only) if a browser ever breaks.
  const hPath = join(DIST, '_headers');
  if (!existsSync(hPath)) fail('dist/_headers is missing.', 'الملف dist/_headers غير موجود.');
  const r = demoHeaders(readFileSync(hPath, 'utf8'), { reportOnly: env.reportOnly });
  if (r.error) fail(r.error, 'ملف dist/_headers غير صالح لنسخة العرض: ' + r.error);
  const h = r.text;
  writeFileSync(hPath, h);

  // 4. Large-file and file-count limits of the free static hosts (25 MiB per file; 1,000 files by drag-and-drop).
  const all = walk(DIST);
  const big = all.find((f) => readFileSync(f).length > 25 * 1024 * 1024);
  if (big) fail(`File over 25 MiB: ${big}`, `ملف أكبر من 25 ميغابايت: ${big}`);
  writeFileSync(
    join(DIST, 'DEMO.txt'),
    'DEMO BUILD - no database, nothing is recorded. Built ' + new Date().toISOString().slice(0, 10) + '.\n' +
      'نسخة عرض فقط - لا قاعدة بيانات، ولا يُسجَّل أي شيء.\n',
  );
  const mode = /^\s+Content-Security-Policy:/m.test(h) ? 'ENFORCED' : 'report-only';
  console.log(`[deploy-env] DEMO ready in dist/: ${all.length + 1} files (drag-and-drop limit 1,000); model ${man.model.parts.length} parts OK; CSP ${mode}.`);
  console.log('[deploy-env] DEMO: no data recorded. / نسخة عرض: لا تُسجَّل أي بيانات.');
}

const cmd = process.argv[2];
const direct = process.argv[1] && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (!direct) { /* imported (tests): run nothing */ }
else if (cmd === 'check') check();
else if (cmd === 'finalize') finalize();
else if (cmd === 'demo-check') demoCheck();
else if (cmd === 'demo-finalize') demoFinalize();
else {
  console.error('usage: node scripts/deploy-env.mjs check|finalize|demo-check|demo-finalize');
  process.exit(2);
}
