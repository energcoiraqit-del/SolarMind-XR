#!/usr/bin/env node
/**
 * Build-time step (15/12/2026): embeds every reviewed tutor passage (src/tutor/kb.ts, both languages) with the
 * on-device model and writes public/semantic/passages.<lang>.json. The browser then embeds only the learner's
 * question. The vectors are small (about 100 kB per language) and are committed; the model is not.
 *
 * Needs the model first: node scripts/fetch-model.mjs. Run: npm run embed (packages/lab).
 * Re-run whenever a passage text changes; test/semantic.test.ts reports stale vectors (the lab ignores a stale
 * vector and uses keyword search for that passage).
 */
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';
import * as ort from 'onnxruntime-web';
import { Tokenizer } from '@huggingface/tokenizers';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PINS = JSON.parse(readFileSync(resolve(ROOT, 'scripts/model-pins.json'), 'utf8'));
const MODEL = resolve(ROOT, 'public/models', PINS.dir);

/** Loads the model the way the browser does (joined parts, size checked). Exported for the eval script. */
export async function loadModel() {
  const m = JSON.parse(readFileSync(resolve(MODEL, 'manifest.json'), 'utf8'));
  const buf = Buffer.concat(m.model.parts.map((p) => readFileSync(resolve(MODEL, p))));
  if (buf.length !== m.model.size) throw new Error('model parts do not add up: run node scripts/fetch-model.mjs');
  const file = (role) => JSON.parse(readFileSync(resolve(MODEL, m.files.find((f) => f.role === role).name), 'utf8'));
  const tok = new Tokenizer(file('tokenizer'), file('tokenizerConfig'));
  ort.env.wasm.numThreads = 1;
  const session = await ort.InferenceSession.create(new Uint8Array(buf.buffer, buf.byteOffset, buf.length));
  return { tok, session, ort, commit: m.commit };
}

/** The lab's modules for one language (the language is picked when src/content loads). */
export async function labModules(lang) {
  globalThis.location = { search: `?lang=${lang}` };
  const kb = (await runnerImport(resolve(ROOT, 'src/tutor/kb.ts'))).module;
  const core = (await runnerImport(resolve(ROOT, 'src/tutor/embed-core.ts'))).module;
  delete globalThis.location;
  return { kb, core };
}

async function main() {
  const model = await loadModel();
  const out = resolve(ROOT, 'public/semantic');
  mkdirSync(out, { recursive: true });
  for (const lang of ['ar', 'en']) {
    const { kb, core } = await labModules(lang);
    const ps = kb.passages();
    const ids = [], fp = [], scale = [];
    const bytes = new Int8Array(ps.length * 384);
    let i = 0;
    for (const p of ps) {
      const input = core.passageInput(p);
      const v = await core.embed(input, model.tok, model.session, model.ort);
      const { q, scale: s } = core.quantize(v);
      bytes.set(q, i * v.length);
      ids.push(p.id); fp.push(core.fingerprint(input)); scale.push(Number(s.toPrecision(6)));
      i++;
    }
    const pv = { model: PINS.repo, commit: model.commit, lang, dims: 384, ids, fp, scale, data: core.toBase64(new Uint8Array(bytes.buffer)) };
    writeFileSync(resolve(out, `passages.${lang}.json`), `${JSON.stringify(pv)}\n`);
    console.log(`${lang}: ${ps.length} passages embedded`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
