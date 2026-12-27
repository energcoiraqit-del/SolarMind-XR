import { defineConfig } from 'vitest/config';

/**
 * Each test file starts an in-process PostgreSQL (PGlite, WebAssembly) and
 * applies the real migrations. That is CPU-heavy: on a busy machine (several
 * test files or workspaces in parallel) single tests can pass the 5 s vitest
 * default. The tests clone a pre-migrated database per test (fast), so these
 * limits are only headroom for slow machines, not a cover for slow tests.
 */
export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
