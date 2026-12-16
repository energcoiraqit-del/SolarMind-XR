#!/usr/bin/env node
/**
 * Export the lab's reviewed passages and safety patterns to kb.json, so the
 * gateway only accepts real lesson passages and screens questions with the
 * same patterns as the lab, in BOTH languages (the lab's src/tutor/guard.ts checks the Arabic and the
 * English lists on every question). Needs Node >= 22.18 (built-in TypeScript type stripping).
 *
 *   npm run kb            → writes ./kb.json
 *   node scripts/export-kb.mjs out.json
 *
 * kb.json format (version 2, 14/12/2026):
 *   patterns: { <category>: [[source, flags, lang], ...] }  categories in the lab's order, Arabic entries first
 *   langs:    ['ar', 'en']                                    languages whose patterns are included
 * A version-1 file had [source, flags] pairs from the Arabic list only; the gateway still reads it (and then adds
 * its built-in fallback rules, see FALLBACK_UNSAFE in src/guard.mjs).
 */
import * as mod from 'node:module';
import { writeFileSync } from 'node:fs';
import { resolveSync } from './ts-resolve.mjs';

if (mod.registerHooks) mod.registerHooks({ resolve: resolveSync });
else mod.register('./ts-resolve.mjs', import.meta.url);

const { passages } = await import('../../lab/src/tutor/kb.ts');
const { tutor: ar } = await import('../../lab/src/content/ar/tutor.ts');
const { tutor: en } = await import('../../lab/src/content/en/tutor.ts');
const { C } = await import('../../lab/src/content/index.ts');

const re = (r) => [r.source, r.flags];
const LANGS = [['ar', ar], ['en', en]];

/** Per category (first language's order, then any category only the other has), each pattern tagged with its language. */
const patterns = {};
for (const [lang, t] of LANGS) {
  for (const [k, list] of Object.entries(t.patterns)) {
    (patterns[k] ??= []).push(...list.map((r) => [...re(r), lang]));
  }
}

const out = {
  version: 2,
  generated: new Date().toISOString(),
  langs: LANGS.map(([l]) => l),
  passages: passages().map((p) => ({ id: p.id, text: p.text })),
  patterns,
  off: re(C.ui.guard.off),
  // The lab's refusal text for dangerous requests: the gateway's safe fallback when a model reply is blocked.
  safe: ar.unsafe,
};
const file = process.argv[2] || 'kb.json';
writeFileSync(file, JSON.stringify(out, null, 1));
const count = (l) => Object.values(patterns).flat().filter((p) => p[2] === l).length;
console.log(`wrote ${file}: ${out.passages.length} passages, ${LANGS.map(([l]) => `${count(l)} ${l}`).join(' + ')} safety patterns`);
