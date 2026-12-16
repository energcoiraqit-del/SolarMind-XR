#!/usr/bin/env node
/**
 * Downloads the tutor's on-device sentence-embedding model (multilingual-e5-small, MIT licence) from its
 * official Hugging Face repository, pinned to one commit, checks every file's SHA-256, and writes it to
 * public/models/multilingual-e5-small/ (git-ignored: the files are too big for git).
 *
 * The model file (118 MB) is split into parts of at most 20 MiB, so every file the lab serves stays under
 * the 25 MiB per-file limit of static hosts such as Cloudflare Pages. The browser joins the parts again
 * (src/tutor/semantic.ts) and checks the joined size. The parts are listed in manifest.json, written last:
 * without a complete, checked download there is no manifest, and the lab simply answers with BM25 only.
 *
 * Usage (packages/lab):  node scripts/fetch-model.mjs            download if missing or wrong, then split
 *                        node scripts/fetch-model.mjs --check    verify what is there, download nothing
 *                        node scripts/fetch-model.mjs --dry-run  check model-pins.json against this script, the
 *                                                                tutor (src/tutor/semantic.ts) and ASSET-CREDITS.md;
 *                                                                no network, no files written (used by CI)
 *                        --pins <file>                           read another pins file (tests only)
 * The MIT licence text of the model (scripts/model-LICENSE.txt, kept in this repository, never downloaded) is
 * written next to the files as LICENSE.txt, so every copy of the model carries its licence (15/12/2026).
 * Licence and source: ASSET-CREDITS.md (section "Tutor language model") and NOTICE.md at the repository root.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const argAfter = (flag) => { const i = process.argv.indexOf(flag); return i > 0 ? process.argv[i + 1] : undefined; };
const PINS_FILE = resolve(argAfter('--pins') ?? resolve(HERE, 'model-pins.json'));
const PINS = JSON.parse(readFileSync(PINS_FILE, 'utf8'));
const OUT = resolve(HERE, '..', 'public', 'models', PINS.dir);
const CACHE = resolve(HERE, '..', 'node_modules', '.cache', 'solarmind-model');
const PART = 20 * 1024 * 1024;
const CHECK_ONLY = process.argv.includes('--check');
const DRY_RUN = process.argv.includes('--dry-run');
/** Most a static host serves per file (Cloudflare Pages: 25 MiB). */
const HOST_FILE_LIMIT = 25 * 1024 * 1024;
/** The roles the browser reads from manifest.json (src/tutor/semantic.ts). */
const ROLES = ['model', 'tokenizer', 'tokenizerConfig'];
/** The model's licence text, stored in the repository and copied as LICENSE.txt into the model folder. */
const LICENSE_SRC = resolve(HERE, 'model-LICENSE.txt');
const LICENSE_NAME = 'LICENSE.txt';
const writeLicense = () => writeFileSync(resolve(OUT, LICENSE_NAME), readFileSync(LICENSE_SRC));

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const url = (f) => `https://huggingface.co/${PINS.repo}/resolve/${PINS.commit}/${f.path}`;

async function download(f) {
  const res = await fetch(url(f), { headers: { 'User-Agent': 'solarmind-lab-fetch-model' }, redirect: 'follow' });
  if (!res.ok) throw new Error(`${f.path}: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length !== f.size) throw new Error(`${f.path}: size ${buf.length}, expected ${f.size}`);
  const h = sha256(buf);
  if (h !== f.sha256) throw new Error(`${f.path}: SHA-256 ${h}, expected ${f.sha256}`);
  return buf;
}

/** The pinned file, from the local cache when it is already there and correct. */
async function get(f) {
  const cached = resolve(CACHE, PINS.commit, f.path);
  if (existsSync(cached)) {
    const buf = readFileSync(cached);
    if (buf.length === f.size && sha256(buf) === f.sha256) return buf;
  }
  if (CHECK_ONLY) throw new Error(`${f.path}: missing (run without --check to download)`);
  console.log(`downloading ${f.path} (${(f.size / 1e6).toFixed(1)} MB) ...`);
  const buf = await download(f);
  mkdirSync(dirname(cached), { recursive: true });
  writeFileSync(cached, buf);
  return buf;
}

/** Is the served copy already complete and matching the pins? */
function servedOk() {
  const mf = resolve(OUT, 'manifest.json');
  if (!existsSync(mf)) return false;
  try {
    const m = JSON.parse(readFileSync(mf, 'utf8'));
    if (m.commit !== PINS.commit) return false;
    const parts = m.model.parts.map((p) => readFileSync(resolve(OUT, p)));
    const joined = Buffer.concat(parts);
    if (joined.length !== m.model.size || sha256(joined) !== m.model.sha256) return false;
    return m.files.every((x) => existsSync(resolve(OUT, x.name)) && sha256(readFileSync(resolve(OUT, x.name))) === x.sha256);
  } catch {
    return false;
  }
}

/**
 * --dry-run: are the pins well formed and in step with the tutor and the licence record? Downloads nothing.
 * Returns the list of problems (empty = consistent).
 */
function pinProblems() {
  const bad = [];
  const hex = (s, n) => typeof s === 'string' && new RegExp(`^[0-9a-f]{${n}}$`).test(s);
  if (typeof PINS.repo !== 'string' || !/^[\w.-]+\/[\w.-]+$/.test(PINS.repo)) bad.push(`repo "${PINS.repo}" is not owner/name`);
  if (!hex(PINS.commit, 40)) bad.push(`commit "${PINS.commit}" is not a full 40-character commit hash`);
  if (typeof PINS.dir !== 'string' || !/^[\w.-]+$/.test(PINS.dir)) bad.push(`dir "${PINS.dir}" is not a plain folder name`);
  if (typeof PINS.licence !== 'string' || !PINS.licence.trim()) bad.push('licence is missing');
  if (!Array.isArray(PINS.files) || !PINS.files.length) { bad.push('files is empty'); return bad; }
  for (const r of ROLES) {
    const n = PINS.files.filter((f) => f.role === r).length;
    if (n !== 1) bad.push(`role "${r}" appears ${n} times (the tutor needs exactly one)`);
  }
  const names = new Set();
  for (const f of PINS.files) {
    const where = `file ${f.path ?? '(no path)'}`;
    if (!ROLES.includes(f.role)) bad.push(`${where}: unknown role "${f.role}"`);
    if (typeof f.path !== 'string' || !f.path || f.path.startsWith('/') || f.path.split('/').includes('..')) bad.push(`${where}: path must be relative inside the repository`);
    if (!Number.isInteger(f.size) || f.size <= 0) bad.push(`${where}: size must be a positive whole number of bytes`);
    if (!hex(f.sha256, 64)) bad.push(`${where}: sha256 must be 64 lower-case hex characters`);
    if (f.role !== 'model' && Number.isInteger(f.size) && f.size > HOST_FILE_LIMIT) bad.push(`${where}: ${f.size} bytes is over the 25 MiB per-file host limit and only the model is split`);
    const name = String(f.path ?? '').split('/').pop();
    if (f.role !== 'model') { if (names.has(name)) bad.push(`${where}: two files would be served as "${name}"`); names.add(name); }
  }
  if (PART > HOST_FILE_LIMIT) bad.push('model part size is over the 25 MiB per-file host limit');
  // The browser loads models/<dir>/ (src/tutor/semantic.ts MODEL_DIR): the folder names must match.
  try {
    const sem = readFileSync(resolve(HERE, '..', 'src', 'tutor', 'semantic.ts'), 'utf8');
    if (!sem.includes(`models/${PINS.dir}/`)) bad.push(`src/tutor/semantic.ts does not load models/${PINS.dir}/`);
  } catch { bad.push('src/tutor/semantic.ts not found'); }
  // The licence text shipped with the model names the same commit and the MIT licence.
  try {
    const lic = readFileSync(LICENSE_SRC, 'utf8');
    if (!lic.includes(PINS.commit)) bad.push('scripts/model-LICENSE.txt does not name the pinned commit');
    if (!/MIT License/.test(lic) || !/Permission is hereby granted, free of charge/.test(lic)) bad.push('scripts/model-LICENSE.txt is not the MIT licence text');
  } catch { bad.push('scripts/model-LICENSE.txt not found'); }
  // The licence record names the pinned commit, so a new pin cannot slip in without updating the credits.
  try {
    const credits = readFileSync(resolve(HERE, '..', 'ASSET-CREDITS.md'), 'utf8');
    if (!credits.includes(PINS.commit)) bad.push('ASSET-CREDITS.md does not name the pinned commit');
  } catch { bad.push('ASSET-CREDITS.md not found'); }
  return bad;
}

async function main() {
  if (DRY_RUN) {
    const bad = pinProblems();
    if (bad.length) throw new Error(`model-pins.json is not consistent:\n- ${bad.join('\n- ')}`);
    const total = PINS.files.reduce((n, f) => n + f.size, 0);
    const model = PINS.files.find((f) => f.role === 'model');
    console.log(`pins OK (dry run, nothing downloaded): ${PINS.repo}@${PINS.commit.slice(0, 7)}, ${PINS.files.length} files, ${(total / 1e6).toFixed(1)} MB, model in ${Math.ceil(model.size / PART)} parts`);
    for (const f of PINS.files) console.log(`  ${url(f)}`);
    return;
  }
  if (servedOk()) {
    if (!CHECK_ONLY) writeLicense();
    else if (!existsSync(resolve(OUT, LICENSE_NAME))) throw new Error(`${LICENSE_NAME} missing in ${OUT} (run: node scripts/fetch-model.mjs)`);
    console.log(`model OK: ${OUT}`);
    return;
  }
  if (CHECK_ONLY) throw new Error(`model missing or does not match the pins: ${OUT} (run: node scripts/fetch-model.mjs)`);
  const bufs = new Map();
  for (const f of PINS.files) bufs.set(f.role, { f, buf: await get(f) });
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const model = bufs.get('model');
  const parts = [];
  for (let i = 0, n = 0; i < model.buf.length; i += PART, n++) {
    const name = `model.onnx.part${String(n).padStart(2, '0')}`;
    writeFileSync(resolve(OUT, name), model.buf.subarray(i, i + PART));
    parts.push(name);
  }
  const files = [];
  for (const [role, { f, buf }] of bufs) {
    if (role === 'model') continue;
    const name = f.path.split('/').pop();
    writeFileSync(resolve(OUT, name), buf);
    files.push({ role, name, size: buf.length, sha256: f.sha256 });
  }
  const manifest = {
    note: 'Generated by scripts/fetch-model.mjs from scripts/model-pins.json. Do not edit.',
    repo: PINS.repo,
    commit: PINS.commit,
    licence: PINS.licence,
    model: { size: model.f.size, sha256: model.f.sha256, parts },
    files,
  };
  writeLicense();
  writeFileSync(resolve(OUT, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`model ready: ${OUT} (${parts.length} parts + ${files.length} files)`);
  for (const old of readdirSync(OUT)) if (!old.startsWith('model.onnx.part') && !files.some((x) => x.name === old) && old !== 'manifest.json' && old !== LICENSE_NAME) rmSync(resolve(OUT, old));
}

main().catch((e) => { console.error(String(e?.message ?? e)); process.exit(1); });
