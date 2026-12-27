#!/usr/bin/env node
/**
 * License gate for SolarMind-XR.
 *
 * Walks every installed package under node_modules and checks its declared
 * license against an allow-list of OSI-approved, permissive licenses that are
 * compatible with distributing SolarMind-XR under MIT (a UNICEF Venture Fund
 * and DPG Standard requirement). Exits with code 1 if any package uses a
 * denied, unknown or missing license.
 *
 * Usage: node scripts/check-licenses.mjs [--verbose]
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const VERBOSE = process.argv.includes('--verbose');

/** Permissive, OSI-approved licenses (plus public-domain and font/content licenses) that are safe to bundle with MIT code. */
const ALLOWED = new Set([
  'MIT',
  'MIT-0',
  'ISC',
  '0BSD',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'Apache-2.0',
  'Zlib',
  'Unlicense',
  'CC0-1.0',
  'CC-BY-4.0',
  'BlueOak-1.0.0',
  'Python-2.0',
  'OFL-1.1',
]);

/**
 * Weak-copyleft licenses: allowed (file-level obligations only) but reported for review.
 * Known case: lightningcss (MPL-2.0) is a build-time CSS compiler used by Vite and
 * Tailwind; it is not shipped in the distributed application bundle.
 */
const REVIEW = new Set(['MPL-2.0', 'LGPL-2.1', 'LGPL-2.1-only', 'LGPL-3.0', 'LGPL-3.0-only']);

function normalise(license) {
  if (!license) return null;
  if (typeof license === 'object') return license.type ?? null;
  return String(license).trim();
}

/** Evaluates simple SPDX expressions such as "(MIT OR Apache-2.0)" or "MIT AND CC-BY-4.0". */
function classify(expression) {
  const expr = expression.replace(/[()]/g, '').trim();
  const check = (id) => (ALLOWED.has(id) ? 'allowed' : REVIEW.has(id) ? 'review' : 'denied');
  if (expr.includes(' OR ')) {
    const results = expr.split(' OR ').map((id) => check(id.trim()));
    if (results.includes('allowed')) return 'allowed';
    return results.includes('review') ? 'review' : 'denied';
  }
  if (expr.includes(' AND ')) {
    const results = expr.split(' AND ').map((id) => check(id.trim()));
    if (results.includes('denied')) return 'denied';
    return results.includes('review') ? 'review' : 'allowed';
  }
  return check(expr);
}

const seen = new Map(); // "name@version" -> { license, status }

function scan(nodeModulesDir) {
  if (!existsSync(nodeModulesDir)) return;
  for (const entry of readdirSync(nodeModulesDir, { withFileTypes: true })) {
    // Workspace packages are symlinked; they are our own MIT code.
    if (entry.isSymbolicLink() || !entry.isDirectory() || entry.name.startsWith('.')) continue;
    const dir = join(nodeModulesDir, entry.name);
    if (entry.name.startsWith('@')) {
      for (const scoped of readdirSync(dir, { withFileTypes: true })) {
        if (scoped.isDirectory() && !scoped.isSymbolicLink()) inspect(join(dir, scoped.name));
      }
    } else {
      inspect(dir);
    }
  }
}

/** Recognisable opening phrases of common permissive license texts. */
const LICENSE_TEXT_SIGNATURES = [
  ['MIT', /Permission is hereby granted, free of charge, to any person obtaining a copy/i],
  ['ISC', /Permission to use, copy, modify, and\/or distribute this software for any purpose/i],
  ['BSD-3-Clause', /Neither the name of .* nor the names of its\s+contributors may be used/is],
  ['BSD-2-Clause', /Redistribution and use in source and binary forms/i],
  ['Apache-2.0', /Apache License,?\s+Version 2\.0/i],
];

/**
 * Some packages declare "SEE LICENSE IN LICENSE" or no license field at all.
 * For those, read the bundled license file and identify it from its text.
 */
function detectFromLicenseFile(pkgDir) {
  const file = readdirSync(pkgDir).find((name) => /^(licen[cs]e|copying)(\.(md|txt))?$/i.test(name));
  if (!file) return null;
  const text = readFileSync(join(pkgDir, file), 'utf8');
  const match = LICENSE_TEXT_SIGNATURES.find(([, pattern]) => pattern.test(text));
  return match ? match[0] : null;
}

function inspect(pkgDir) {
  const manifestPath = join(pkgDir, 'package.json');
  if (existsSync(manifestPath)) {
    const pkg = JSON.parse(readFileSync(manifestPath, 'utf8'));
    if (pkg.name && pkg.version) {
      const key = `${pkg.name}@${pkg.version}`;
      if (!seen.has(key)) {
        let license = normalise(pkg.license);
        if (!license && Array.isArray(pkg.licenses)) {
          license = pkg.licenses.map(normalise).filter(Boolean).join(' OR ') || null;
        }
        if (!license || /^SEE LICENSE IN/i.test(license)) {
          const detected = detectFromLicenseFile(pkgDir);
          license = detected ? `${detected} (from license file)` : license;
          seen.set(key, {
            license: license ?? 'UNKNOWN',
            status: detected ? classify(detected) : 'denied',
          });
        } else {
          seen.set(key, { license, status: classify(license) });
        }
      }
    }
  }
  scan(join(pkgDir, 'node_modules'));
}

scan(join(ROOT, 'node_modules'));
for (const pkg of ['physics-engine', 'socratic-tutor', 'webxr-client', 'impact-backend']) {
  scan(join(ROOT, 'packages', pkg, 'node_modules'));
}

const byLicense = new Map();
const denied = [];
const review = [];
for (const [name, { license, status }] of seen) {
  byLicense.set(license, (byLicense.get(license) ?? 0) + 1);
  if (status === 'denied') denied.push(`${name} (${license})`);
  if (status === 'review') review.push(`${name} (${license})`);
}

console.log(`Scanned ${seen.size} installed packages.\n`);
console.log('Licenses found:');
for (const [license, count] of [...byLicense].sort((a, b) => b[1] - a[1])) {
  console.log(`  ${license.padEnd(28)} ${count}`);
}
if (VERBOSE) {
  console.log('\nAll packages:');
  for (const [name, { license }] of [...seen].sort()) console.log(`  ${name}: ${license}`);
}
if (review.length) {
  console.log(`\n⚠ Weak-copyleft licenses to review (${review.length}):`);
  for (const line of review) console.log(`  - ${line}`);
}
if (denied.length) {
  console.error(`\n✗ Packages with non-approved or missing licenses (${denied.length}):`);
  for (const line of denied) console.error(`  - ${line}`);
  process.exit(1);
}
console.log('\n✓ All dependencies use approved open-source licenses.');
