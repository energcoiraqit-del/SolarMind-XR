#!/usr/bin/env node
/**
 * Offline check for the built lab (14/12/2026). Run `npm run build` first, then `npm run check:offline`.
 *
 * 1. Starts `vite preview` on a free port (127.0.0.1) serving dist/.
 * 2. Launches headless Edge or Chrome with a throwaway profile and drives it over the DevTools protocol
 *    (Node 22+ global WebSocket; no extra packages).
 * 3. Opens /?lang=ar and waits until the service worker controls the page.
 * 4. Stops the server, reloads, and asserts: the start screen shows, the About panel opens (logo loaded),
 *    an explainer page loads in an iframe, and stats.html is NOT in the cache and cannot be fetched.
 * 5. Prints the cache name and its file count (and compares it with the list in dist/sw.js). Before going
 *    offline it fetches one file that is kept only on first use (an English drawing) and checks it then
 *    loads with no server.
 * The GitHub runner's headless Chrome has no WebGL, so there the 3D scene fails to start: the About check then also
 * proves the HTML parts of the lab survive a device with no WebGL (src/ui/SceneBoundary.tsx, 22/12/2026).
 * Every process it started is stopped by PID (with its children) and the temp profile is deleted.
 *
 * Browser: set CHROME_PATH to choose one; otherwise the usual Edge/Chrome install paths are tried. When no
 * browser is found the check prints SKIP and exits 0. Exit code 1 means a check failed.
 */
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const LAB = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(LAB, 'dist');
const isWin = process.platform === 'win32';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log('[offline-check]', ...a);

if (typeof WebSocket === 'undefined') {
  console.error('[offline-check] Needs Node 22 or newer (global WebSocket).');
  process.exit(1);
}
if (!existsSync(join(DIST, 'index.html')) || !existsSync(join(DIST, 'sw.js'))) {
  console.error('[offline-check] dist/ has no build (index.html, sw.js). Run `npm run build` first.');
  process.exit(1);
}

function findBrowser() {
  const env = process.env.CHROME_PATH;
  if (env) return existsSync(env) ? env : null;
  const pf = process.env.ProgramFiles ?? 'C:\\Program Files';
  const pf86 = process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)';
  const local = process.env.LOCALAPPDATA ?? '';
  const list = isWin
    ? [
        join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
        join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
        join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'),
        join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
        local && join(local, 'Google', 'Chrome', 'Application', 'chrome.exe'),
        local && join(local, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      ]
    : process.platform === 'darwin'
      ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge']
      : ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge'];
  return list.find((p) => p && existsSync(p)) ?? null;
}

const freePort = () =>
  new Promise((res, rej) => {
    const s = createServer();
    s.once('error', rej);
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => res(port));
    });
  });

/** Stops a process and all its children, by PID. */
function killTree(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  try {
    if (isWin) execFileSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    // Linux/macOS: children are spawned with detached: true, so each leads its own process group;
    // a negative PID kills the whole group (Chrome's zygote, GPU and renderer processes included).
    else process.kill(-child.pid, 'SIGKILL');
  } catch {
    try { child.kill('SIGKILL'); } catch { /* already gone */ }
  }
}

async function waitFor(fn, ms, what) {
  const end = Date.now() + ms;
  let last;
  while (Date.now() < end) {
    try { last = await fn(); if (last) return last; } catch (e) { last = e; }
    await sleep(250);
  }
  throw new Error(`timed out (${ms / 1000}s) waiting for ${what}${last instanceof Error ? `: ${last.message}` : ''}`);
}

const up = async (url) => { try { await fetch(url, { cache: 'no-store' }); return true; } catch { return false; } };

// ---------------------------------------------------------------------------------------------------------

const browserPath = findBrowser();
if (!browserPath) {
  log('SKIP: no Edge or Chrome found (set CHROME_PATH to a Chromium-based browser to run this check).');
  process.exit(0);
}

const procs = [];
let profile = null;
let ws = null;
let failed = 0;
const check = (ok, label, detail = '') => {
  if (!ok) failed++;
  log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  (${detail})` : ''}`);
};

async function cleanup() {
  try { ws?.close(); } catch { /* ignore */ }
  for (const p of procs.reverse()) killTree(p);
  if (profile) {
    for (let i = 0; i < 10 && existsSync(profile); i++) {
      try { rmSync(profile, { recursive: true, force: true }); } catch { await sleep(500); }
    }
    if (existsSync(profile)) log(`warning: could not delete temp profile ${profile}`);
  }
}
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { void cleanup().then(() => process.exit(130)); });

try {
  // 1. Server. The free port is picked by the OS; if another process grabs it before vite binds it
  // (--strictPort makes vite exit instead of moving to another port), try again on a new port (3 tries).
  const req = createRequire(join(LAB, 'package.json'));
  const vitePkgPath = req.resolve('vite/package.json');
  const vitePkg = JSON.parse(readFileSync(vitePkgPath, 'utf8'));
  const viteBin = join(dirname(vitePkgPath), typeof vitePkg.bin === 'string' ? vitePkg.bin : vitePkg.bin.vite);
  let server = null;
  let origin = '';
  for (let attempt = 1; !server; attempt++) {
    const port = await freePort();
    origin = `http://127.0.0.1:${port}`;
    const s = spawn(process.execPath, [viteBin, 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
      cwd: LAB, stdio: 'ignore', detached: !isWin, windowsHide: true,
    });
    procs.push(s);
    log(`vite preview pid ${s.pid} on ${origin}`);
    const exited = () => s.exitCode !== null || s.signalCode !== null;
    const ok = await waitFor(async () => (exited() ? 'exited' : (await up(`${origin}/`)) && 'up'), 30000, 'vite preview');
    if (ok === 'up') server = s;
    else if (attempt >= 3) throw new Error(`vite preview exited (exit code ${s.exitCode}) on 3 ports`);
    else log(`vite preview exited (port ${port} taken?); trying another port`);
  }

  // 2. Browser
  profile = mkdtempSync(join(tmpdir(), 'solarmind-offline-'));
  // Linux CI runners (containers, Ubuntu 24.04 AppArmor rules, small /dev/shm) can stop Chrome's sandbox
  // from starting; the page here is our own local build, so the sandbox is dropped only there.
  const ciLinux = process.platform === 'linux' && !!process.env.CI ? ['--no-sandbox', '--disable-dev-shm-usage'] : [];
  const browser = spawn(browserPath, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run',
    '--no-default-browser-check', '--disable-extensions', '--disable-sync', '--mute-audio', ...ciLinux, 'about:blank',
  ], { stdio: 'ignore', detached: !isWin, windowsHide: true });
  procs.push(browser);
  log(`browser pid ${browser.pid}: ${browserPath}`);
  const portFile = join(profile, 'DevToolsActivePort');
  const devPort = await waitFor(() => existsSync(portFile) && readFileSync(portFile, 'utf8').split('\n')[0].trim(), 30000, 'DevTools port');
  const targets = await waitFor(async () => {
    const l = await (await fetch(`http://127.0.0.1:${devPort}/json/list`)).json();
    return l.find((t) => t.type === 'page');
  }, 15000, 'a page target');

  ws = new WebSocket(targets.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.addEventListener('open', r, { once: true }); ws.addEventListener('error', j, { once: true }); });
  let seq = 0;
  const pending = new Map();
  const listeners = [];
  ws.addEventListener('message', (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } else if (d.method) for (const l of listeners) l(d);
  });
  const send = (method, params = {}) => new Promise((r) => { const i = ++seq; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? 'page error');
    return r.result?.result?.value;
  };
  const failures = [];
  listeners.push((d) => {
    if (d.method === 'Network.loadingFailed') failures.push(d.params);
  });
  const reqUrls = new Map();
  listeners.push((d) => { if (d.method === 'Network.requestWillBeSent') reqUrls.set(d.params.requestId, d.params.request.url); });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');

  const page = `${origin}/?lang=ar`;

  // 3. First visit online: wait for the service worker
  await send('Page.navigate', { url: page });
  await waitFor(() => ev('!!navigator.serviceWorker.controller'), 60000, 'the service worker to control the page');
  log('service worker controls the page');

  // Files kept on first use (dist/sw.js RUNTIME, e.g. English drawings): fetch one online now, expect it offline later.
  const swText = readFileSync(join(DIST, 'sw.js'), 'utf8');
  const runtimeList = JSON.parse(swText.match(/const RUNTIME = (\[.*?\]);/s)?.[1] ?? '[]');
  const lateFile = runtimeList.find((f) => /\.(jpe?g|png|webp)$/.test(f)) ?? null;
  if (lateFile) {
    const st = await ev(`fetch('./${lateFile}').then((r) => r.status).catch(() => 0)`);
    log(`first-use file ${lateFile}: HTTP ${st} online`);
    await sleep(500); // the worker stores its copy just after answering
  }

  // The tutor's model files (dist/sw.js MODELS): kept in their own cache on first use. Fetch the small ones online
  // (manifest, WebAssembly runtime, tokenizer config), expect them offline later. Skipped when the build has no model.
  const modelList = JSON.parse(swText.match(/const MODELS = (\[.*?\]);/s)?.[1] ?? '[]');
  const modelProbe = modelList.filter((f) => /manifest\.json$|tokenizer_config\.json$|\.wasm$/.test(f));
  for (const f of modelProbe) {
    const st = await ev(`fetch('./${f}').then((r) => r.arrayBuffer().then(() => r.status)).catch(() => 0)`);
    log(`model file ${f}: HTTP ${st} online`);
  }
  if (modelProbe.length) await sleep(1500);

  // 4. Stop the server, reload offline
  killTree(server);
  await waitFor(async () => !(await up(`${origin}/`)), 15000, 'the server to stop');
  log('server stopped; reloading with no server');
  failures.length = 0;
  await send('Page.navigate', { url: page });

  const start = await waitFor(() => ev(`(() => { const h = document.querySelector('.gate-card h1, .gate-card h2'); return h && h.textContent.trim(); })()`), 30000, 'the start screen').catch(() => null);
  check(!!start, 'start screen renders offline', start ? `"${start}"` : 'no .gate-card heading');
  check(await ev('!!navigator.serviceWorker.controller'), 'page is served by the service worker');
  check(await ev(`document.documentElement.lang === 'ar' && document.documentElement.dir === 'rtl'`), 'Arabic, right-to-left');

  const about = await ev(`(async () => {
    const btn = document.querySelector('.linkish');
    if (!btn) return { err: 'no About button (.linkish)' };
    btn.click();
    const t = Date.now();
    let card;
    while (!(card = document.querySelector('.about-card')) && Date.now() - t < 5000) await new Promise((r) => setTimeout(r, 100));
    if (!card) return { err: 'About panel did not open' };
    const imgs = [...card.querySelectorAll('img')];
    await Promise.all(imgs.map((i) => i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; })));
    const broken = imgs.filter((i) => !(i.naturalWidth > 0)).map((i) => i.getAttribute('src'));
    const text = card.textContent.trim().length;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    return { text, imgs: imgs.length, broken };
  })()`);
  check(!about.err && about.text > 0 && about.broken.length === 0, 'About panel opens offline',
    about.err ?? `${about.text} chars, ${about.imgs} image(s)${about.broken.length ? `, broken: ${about.broken.join(', ')}` : ''}`);

  const explainer = await ev(`(async () => {
    const f = document.createElement('iframe');
    f.src = './explainers/hybrid-flow.html';
    f.style.cssText = 'position:fixed;width:800px;height:600px;left:0;top:0';
    const loaded = new Promise((r) => { f.onload = r; });
    document.body.appendChild(f);
    await Promise.race([loaded, new Promise((r) => setTimeout(r, 10000))]);
    await new Promise((r) => setTimeout(r, 500));
    const d = f.contentDocument;
    const out = { title: d && d.title, len: d && d.body ? d.body.innerText.trim().length : 0, url: d && d.URL };
    f.remove();
    return out;
  })()`);
  check(explainer.len > 0, 'explainer page loads in an iframe offline', `"${explainer.title}", ${explainer.len} chars`);

  const stats = await ev(`(async () => {
    const keys = (await caches.keys()).filter((k) => k.startsWith('solarmind-lab-'));
    let cached = false;
    for (const k of keys) {
      const c = await caches.open(k);
      if ((await c.match('./stats.html')) || (await c.match('./stats/stats.js'))) cached = true;
    }
    const net = await fetch('./stats.html', { cache: 'no-store' }).then((r) => 'HTTP ' + r.status).catch(() => 'network error');
    return { cached, net };
  })()`);
  check(!stats.cached && stats.net === 'network error', 'stats.html is NOT served from the cache', `in cache: ${stats.cached}, fetch offline: ${stats.net}`);

  if (lateFile) {
    const late = await ev(`fetch('./${lateFile}').then((r) => r.ok ? r.blob().then((b) => 'HTTP ' + r.status + ', ' + b.size + ' bytes') : 'HTTP ' + r.status).catch(() => 'network error')`);
    check(late.startsWith('HTTP 200'), 'a file kept on first use loads offline', `${lateFile}: ${late}`);
  }

  if (modelProbe.length) {
    const m = await ev(`(async () => {
      const out = [];
      for (const f of ${JSON.stringify(modelProbe)}) out.push(await fetch('./' + f).then((r) => r.ok ? r.arrayBuffer().then((b) => b.byteLength) : -r.status).catch(() => 0));
      const names = (await caches.keys()).filter((k) => k.startsWith('solarmind-model-'));
      return { sizes: out, names };
    })()`);
    const want = JSON.parse(swText.match(/const MODEL_CACHE = (".*?");/)?.[1] ?? '""');
    check(m.sizes.every((n) => n > 0) && m.names.length === 1 && m.names[0] === want, 'tutor model files kept on first use load offline (own cache)',
      `${modelProbe.length} file(s): ${m.sizes.join(', ')} bytes; caches: ${m.names.join(', ') || 'none'}`);
  } else log('no tutor model in this build (run npm run fetch-model before the build): semantic search not checked');

  const cache = await ev(`(async () => {
    const keys = (await caches.keys()).filter((k) => k.startsWith('solarmind-lab-'));
    const out = [];
    for (const k of keys) out.push({ name: k, files: (await (await caches.open(k)).keys()).length });
    return out;
  })()`);
  const swSrc = readFileSync(join(DIST, 'sw.js'), 'utf8');
  const expectedName = JSON.parse(swSrc.match(/const CACHE = (".*?");/)[1]);
  const expectedFiles = JSON.parse(swSrc.match(/const FILES = (\[.*?\]);/s)[1]).length;
  for (const c of cache) log(`cache ${c.name}: ${c.files} files`);
  const mine = cache.find((c) => c.name === expectedName);
  const expectedCount = expectedFiles + (lateFile ? 1 : 0);
  check(cache.length === 1 && !!mine && mine.files === expectedCount, 'one cache, matching dist/sw.js',
    `expected ${expectedName} with ${expectedFiles} precached${lateFile ? ' + 1 kept on first use' : ''} files`);

  const sameOrigin = failures
    .map((f) => ({ url: reqUrls.get(f.requestId) ?? '?', err: f.errorText }))
    .filter((f) => f.url.startsWith(origin) && !/\/stats(\.html|\/)/.test(f.url) && !/\/sw\.js(\?|$)/.test(f.url));
  check(sameOrigin.length === 0, 'no lab file failed to load offline', sameOrigin.slice(0, 5).map((f) => `${f.url.slice(origin.length)} ${f.err}`).join('; '));
} catch (e) {
  failed++;
  log(`FAIL  ${e instanceof Error ? e.message : e}`);
} finally {
  await cleanup();
  log('cleaned up: server, browser and temp profile');
}

log(failed ? `${failed} check(s) failed` : 'all offline checks passed');
process.exit(failed ? 1 : 0);
