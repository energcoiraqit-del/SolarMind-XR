#!/usr/bin/env node
/**
 * Copies the WebXR controller and hand models the lab needs from @webxr-input-profiles/assets (MIT,
 * Copyright (c) 2019 Amazon) into public/xr-profiles/, so a headset loads them from the lab's own server
 * and never from cdn.jsdelivr.net (src/scene/xrStore.ts sets baseAssetPath to this folder). 14/12/2026.
 *
 * Run by `npm run dev` (predev) and `npm run build`. The output is generated (about 16 MB) and gitignored.
 *
 * Only the profiles listed below are copied, and profilesList.json is rewritten to list ONLY them: a headset
 * whose controller is not listed falls back to "generic-trigger" (the @pmndrs/xr default) instead of
 * asking for a file that is not here. The package's LICENSE.md is copied alongside.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const LAB = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(LAB, 'public', 'xr-profiles');
const PKG = dirname(createRequire(import.meta.url).resolve('@webxr-input-profiles/assets/package.json'));
const SRC = join(PKG, 'dist', 'profiles');

/** Profile folders to ship. Order does not matter; the device's own profile list decides which is used. */
export const PROFILES = [
  // hands (hand tracking) and the generic fallbacks
  'generic-hand', // used for every tracked hand
  'generic-trigger', // @pmndrs/xr default when no listed profile matches the device
  'generic-trigger-squeeze-thumbstick', // generic layout of Quest and Pico controllers
  // Meta Quest
  'meta-quest-touch-plus', // Quest 3 / 3S
  'meta-quest-touch-plus-v2', // Quest 3 / 3S (newer runtime)
  'meta-quest-touch-pro', // Quest Pro controllers
  'oculus-touch-v3', // Quest 2
  'oculus-touch-v2', // Quest 1 / Rift S
  // Pico
  'pico-4',
  'pico-4u', // Pico 4 Ultra
  'pico-neo3',
];

const list = JSON.parse(readFileSync(join(SRC, 'profilesList.json'), 'utf8'));
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

let bytes = 0;
let count = 0;
const kept = {};
for (const id of PROFILES) {
  if (!list[id]) throw new Error(`[copy-xr-profiles] profile "${id}" is not in @webxr-input-profiles/assets profilesList.json`);
  kept[id] = list[id];
  const from = join(SRC, id);
  const to = join(OUT, id);
  mkdirSync(to, { recursive: true });
  for (const f of readdirSync(from)) {
    copyFileSync(join(from, f), join(to, f));
    bytes += statSync(join(to, f)).size;
    count++;
  }
}
const listJson = JSON.stringify(kept, null, 2) + '\n';
writeFileSync(join(OUT, 'profilesList.json'), listJson);
bytes += listJson.length;
if (existsSync(join(PKG, 'LICENSE.md'))) copyFileSync(join(PKG, 'LICENSE.md'), join(OUT, 'LICENSE.md'));
const version = JSON.parse(readFileSync(join(PKG, 'package.json'), 'utf8')).version;
console.log(`[copy-xr-profiles] @webxr-input-profiles/assets ${version}: ${PROFILES.length} profiles, ${count + 1} files, ${(bytes / 1048576).toFixed(1)} MB -> public/xr-profiles/`);
