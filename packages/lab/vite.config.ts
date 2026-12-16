import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Production builds do not ship the WebXR emulator (a desktop stand-in for a headset, about 1.5 MB plus
 * sample rooms). App.tsx already turns it off outside development (`emulate: false`); this replaces the
 * module that @react-three/xr would import lazily with a tiny stub, so the files are not published at all.
 * It also blanks @pmndrs/xr's built-in CDN address (DefaultAssetBasePath, cdn.jsdelivr.net): the lab always
 * passes its own baseAssetPath (src/scene/xrStore.ts, public/xr-profiles/), so the build carries no CDN URL.
 */
function noXrEmulatorInBuild(): Plugin {
  const STUB = '\0solarmind:xr-emulate-stub';
  return {
    name: 'solarmind:no-xr-emulator',
    apply: 'build',
    enforce: 'pre',
    resolveId(source, importer) {
      if (source === './emulate.js' && importer && /@pmndrs[\\/]xr[\\/]dist[\\/]store\.js$/.test(importer)) return STUB;
      return null;
    },
    load(id) {
      return id === STUB ? 'export function emulate() { return undefined; }\n' : null;
    },
    transform(code, id) {
      if (!/@pmndrs[\\/]xr[\\/]dist[\\/]index\.js$/.test(id)) return null;
      const out = code.replace(/'https:\/\/cdn\.jsdelivr\.net\/[^']*'/, "'./xr-profiles/'");
      if (out === code) this.error('@pmndrs/xr DefaultAssetBasePath not found: check the self-hosted xr-profiles setup');
      return { code: out, map: null };
    },
  };
}

/**
 * The public statistics page (public/stats.html) is static and cannot read VITE_ variables itself.
 * When VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set at build time, the build writes
 * dist/stats/config.js from the SAME two values, so the lab and the page can never point at different
 * databases. When they are not set, the empty public/stats/config.js ships unchanged (demo numbers,
 * clearly labelled). The dev server serves the same generated file.
 */
function statsConfigFromEnv(url: string, key: string): Plugin {
  const body = () =>
    `/* Generated at build time from VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (packages/lab/vite.config.ts). */\n` +
    `window.SOLARMIND_STATS_CONFIG = {\n  supabaseUrl: ${JSON.stringify(url)},\n  anonKey: ${JSON.stringify(key)},\n};\n`;
  let outDir = 'dist';
  let root = process.cwd();
  return {
    name: 'solarmind:stats-config',
    configResolved(c) {
      outDir = c.build.outDir;
      root = c.root;
    },
    configureServer(server) {
      if (!url || !key) return;
      server.middlewares.use((req, res, next) => {
        if (!req.url || !/\/stats\/config\.js(\?|$)/.test(req.url)) return next();
        res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.end(body());
      });
    },
    writeBundle() {
      if (!url || !key) return;
      const dir = resolve(root, outDir, 'stats');
      mkdirSync(dir, { recursive: true });
      writeFileSync(resolve(dir, 'config.js'), body());
    },
  };
}

/**
 * Version sent with each session (trainee_sessions.app_version, max 20 characters): "lab-" + package.json
 * version, plus the short git commit when the build runs inside a git checkout, e.g. "lab-0.1.0+6ba26b5".
 * When the checkout has uncommitted or untracked files (`git status --porcelain` not empty) the build is not
 * exactly that commit, so "-dirty" is appended, or "-d" when "-dirty" would pass 20 characters
 * (e.g. "lab-0.1.0+6ba26b5-d"). Without git: "lab-" + version only.
 * It lets the pilot run sheet match every recorded session to the exact build (also shown in About).
 */
function appVersion(): string {
  const pkg = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf8')) as { version: string };
  const git = (args: string) => execSync(`git ${args}`, { cwd: __dirname, stdio: ['ignore', 'pipe', 'ignore'] }).toString();
  let commit = '';
  let dirty = false;
  try { commit = git('rev-parse --short=7 HEAD').trim(); } catch { /* no git: version only */ }
  if (/^[0-9a-f]{7}$/.test(commit)) {
    try { dirty = git('status --porcelain').trim() !== ''; } catch { dirty = true; /* cannot prove it is clean */ }
  }
  const base = `lab-${pkg.version}${/^[0-9a-f]{7}$/.test(commit) ? `+${commit}` : ''}`;
  if (base.length > 20) return `lab-${pkg.version}`.slice(0, 20);
  if (!dirty) return base;
  for (const mark of ['-dirty', '-d']) if (base.length + mark.length <= 20) return base + mark;
  return base;
}

/**
 * Offline support (14/12/2026, tech review), no dependencies: after the build has written every file, this
 * writes dist/sw.js from sw/sw.template.js with the list of files to download at install, the list of files
 * kept only once they are first used (see below), and a cache name made of
 * APP_VERSION plus a hash of the files' contents (a rebuilt "-dirty" build still gets a fresh cache).
 * Kept out of the list: the worker itself, host config (_headers), source maps, and the public statistics
 * page (stats.html, stats/), which needs the network and whose config must never be served stale.
 */
function serviceWorker(version: string): Plugin {
  let outDir = 'dist';
  let root = process.cwd();
  const skip = (f: string) => f === 'sw.js' || f === '_headers' || f === '_redirects' || f.endsWith('.map') || f === 'stats.html' || f.startsWith('stats/');
  const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(resolve(dir, d.name)) : [resolve(dir, d.name)]));
  return {
    name: 'solarmind:service-worker',
    apply: 'build',
    configResolved(c) {
      outDir = c.build.outDir;
      root = c.root;
    },
    closeBundle() {
      const dist = resolve(root, outDir);
      const all = walk(dist).map((f) => relative(dist, f).split(sep).join('/')).filter((f) => !skip(f)).sort();
      // 15/12/2026, on-device semantic tutor: the embedding model (models/, ~135 MB, fetched at deploy time by
      // scripts/fetch-model.mjs) and the WebAssembly runtime that runs it (assets/ort-wasm-*.wasm, ~15 MB) are
      // kept in their OWN cache the first time the tutor loads them, named after their contents: a new lab
      // build does not download them again, and nothing is downloaded until the learner presses «Download now» or
      // the trainer opens the lab with ?ai=1 (opt-in, src/tutor/semantic.ts).
      const isModel = (f: string) => f.startsWith('models/') || /^assets\/ort-wasm[^/]*\.wasm$/.test(f);
      const models = all.filter(isModel);
      const files = all.filter((f) => !isModel(f));
      const mhash = createHash('sha256');
      for (const f of models) mhash.update(f).update('\0').update(f.endsWith('manifest.json') || f.endsWith('.wasm') ? readFileSync(resolve(dist, f)) : '');
      const modelCache = `solarmind-model-${mhash.digest('hex').slice(0, 10)}`;
      const hash = createHash('sha256');
      for (const f of files) hash.update(f).update('\0').update(readFileSync(resolve(dist, f)));
      const cache = `solarmind-lab-${version}-${hash.digest('hex').slice(0, 10)}`;
      // 14/12/2026, smaller first load: two kinds of file are left out of the install download and kept
      // instead the first time the browser asks for them (same cache, same build name):
      // - a .woff font, when every @font-face that names it lists a .woff2 first (all supported browsers
      //   take woff2, so the .woff is never requested); the .woff stays in dist/ for older browsers;
      // - English-only item drawings (items/en/), which the Arabic pilot never shows;
      // - VR controller and hand models (xr-profiles/, ~15 MB): only a headset asks for them, and only for its own.
      const css = files.filter((f) => f.endsWith('.css')).map((f) => readFileSync(resolve(dist, f), 'utf8')).join('\n');
      const woffFallback = new Set<string>();
      const woffNeeded = new Set<string>();
      for (const face of css.match(/@font-face\s*\{[^}]*\}/g) ?? []) {
        const urls = [...face.matchAll(/url\(\s*["']?([^"')]+?)["']?\s*\)/g)].map((m) => m[1]!.split(/[?#]/)[0]!.split('/').pop()!);
        const woff2First = urls[0]?.endsWith('.woff2') ?? false;
        for (const u of urls.slice(woff2First ? 1 : 0)) if (u.endsWith('.woff')) (woff2First ? woffFallback : woffNeeded).add(u);
      }
      const onDemand = (f: string) =>
        f.startsWith('items/en/') || f.startsWith('xr-profiles/') || (f.endsWith('.woff') && woffFallback.has(f.split('/').pop()!) && !woffNeeded.has(f.split('/').pop()!));
      // The page is kept under its folder address ("./"), the address a school device opens.
      const list = files.filter((f) => !onDemand(f)).map((f) => (f === 'index.html' ? './' : f));
      const later = files.filter(onDemand);
      const tpl = readFileSync(resolve(__dirname, 'sw/sw.template.js'), 'utf8');
      writeFileSync(
        resolve(dist, 'sw.js'),
        tpl
          .replace('__CACHE__', JSON.stringify(cache))
          .replace('__FILES__', JSON.stringify(list, null, 0))
          .replace('__RUNTIME__', JSON.stringify(later, null, 0))
          .replace('__MODEL_CACHE__', JSON.stringify(modelCache))
          .replace('__MODELS__', JSON.stringify(models, null, 0)),
      );
    },
  };
}

/**
 * `vite preview` behaves like the static host (16/12/2026): it sends the headers of dist/_headers (Cloudflare Pages /
 * Netlify format: a path line, then indented "Name: value" lines; "/*" matches every path). Without this, a local
 * preview never applies the Content-Security-Policy, so a policy that breaks the lab would only show up once published.
 * Preview only; the dev server and the build are unchanged.
 */
export function parseHostHeaders(text: string): { path: string; headers: [string, string][] }[] {
  const rules: { path: string; headers: [string, string][] }[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue;
    if (!/^\s/.test(line)) rules.push({ path: line.trim(), headers: [] });
    else {
      const i = line.indexOf(':');
      if (i > 0 && rules.length) rules[rules.length - 1]!.headers.push([line.slice(0, i).trim(), line.slice(i + 1).trim()]);
    }
  }
  return rules;
}

function hostHeadersInPreview(): Plugin {
  return {
    name: 'solarmind:host-headers-preview',
    configurePreviewServer(server) {
      const file = resolve(server.config.root, server.config.build.outDir, '_headers');
      server.middlewares.use((req, res, next) => {
        let rules: ReturnType<typeof parseHostHeaders> = [];
        try { rules = parseHostHeaders(readFileSync(file, 'utf8')); } catch { /* no _headers: nothing to add */ }
        const path = (req.url ?? '/').split(/[?#]/)[0]!;
        for (const r of rules) {
          const hit = r.path.endsWith('/*') ? path.startsWith(r.path.slice(0, -1)) : path === r.path;
          if (hit) for (const [k, v] of r.headers) res.setHeader(k, v);
        }
        next();
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Same values the lab reads (import.meta.env): loadEnv merges .env files and the process environment
  // (CI, Cloudflare), the process environment winning, exactly as Vite does for the app.
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const url = (env.VITE_SUPABASE_URL ?? '').trim();
  const key = (env.VITE_SUPABASE_ANON_KEY ?? '').trim();
  const version = appVersion();
  return {
    base: process.env.BASE_PATH ?? './',
    define: { __APP_VERSION__: JSON.stringify(version) },
    plugins: [react(), noXrEmulatorInBuild(), statsConfigFromEnv(url && key ? url : '', url && key ? key : ''), serviceWorker(version), hostHeadersInPreview()],
    build: {
      // three.js itself is one ~790 kB module (loaded lazily with the 3D scene); the page's own chunk stays far below.
      chunkSizeWarningLimit: 820,
      rolldownOptions: {
        output: {
          // The 3D libraries get their own chunks (loaded with the lazy 3D scene, cached apart from app code).
          codeSplitting: {
            groups: [
              // React and Vite's lazy-load helper are needed by the start screen: their own chunk, loaded with the page,
              // so they are never pulled into a 3D chunk (which would make the start screen wait for three.js).
              { name: 'react', test: /vite[\\/]preload-helper|[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 40 },
              { name: 'three', test: /[\\/]node_modules[\\/]three[\\/]/, priority: 30 },
              { name: 'xr', test: /[\\/]node_modules[\\/](@react-three[\\/]xr|@pmndrs[\\/]xr|@iwer)[\\/]/, priority: 20 },
              { name: 'r3f', test: /[\\/]node_modules[\\/](@react-three[\\/](fiber|drei)|three-stdlib|troika-[^\\/]+|three-mesh-bvh|maath|camera-controls)[\\/]/, priority: 10 },
            ],
          },
        },
      },
    },
  };
});
