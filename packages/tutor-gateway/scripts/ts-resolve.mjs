/** Resolve hook so Node can import the lab's TypeScript sources (extension-less imports → .ts). */
export async function resolve(spec, ctx, next) {
  try {
    return await next(spec, ctx);
  } catch (err) {
    if (spec.startsWith('.') && !/\.[cm]?[jt]s$/.test(spec)) {
      for (const ext of ['.ts', '/index.ts']) {
        try { return await next(spec + ext, ctx); } catch { /* try next */ }
      }
    }
    throw err;
  }
}

/** Same, for module.registerHooks (Node >= 22.15). */
export function resolveSync(spec, ctx, next) {
  try {
    return next(spec, ctx);
  } catch (err) {
    if (spec.startsWith('.') && !/\.[cm]?[jt]s$/.test(spec)) {
      for (const ext of ['.ts', '/index.ts']) {
        try { return next(spec + ext, ctx); } catch { /* try next */ }
      }
    }
    throw err;
  }
}
