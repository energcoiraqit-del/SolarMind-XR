import { C } from '../content';

/**
 * No 3D on this device (22/12/2026).
 *
 * A device or browser with no WebGL 2 (WebGL turned off, a blocked or missing GPU driver, some headless browsers)
 * cannot show the 3D room: three.js (r163+) needs WebGL 2. The rest of the lab (start screen, About, cards, tutor)
 * still works, so the trainee is told so in one calm line instead of looking at an empty background.
 *
 * `hasWebGL()` is checked once, before the 3D chunk is loaded, so the line shows at once (and the heavy 3D files are
 * not downloaded for nothing). The scene's error boundary (ui/SceneBoundary.tsx) stays as the fallback for any
 * other start-up failure, and shows the same line.
 */

/** The part of a canvas this check uses (a real HTMLCanvasElement in the browser; a stub in tests). */
type CanvasLike = { getContext(id: string): unknown };
type LoseCtx = { getExtension?(name: string): { loseContext?(): void } | null };

const makeCanvas = (): CanvasLike | null => (typeof document === 'undefined' ? null : document.createElement('canvas'));

/**
 * True when a WebGL 2 context can be created. With no DOM at all (server rendering, Node tests) it answers true, so
 * nothing is shown there. The test context is released at once, so it never counts against the browser's limit.
 */
export function hasWebGL(make: () => CanvasLike | null = makeCanvas): boolean {
  try {
    const canvas = make();
    if (!canvas) return true;
    const gl = canvas.getContext('webgl2') as LoseCtx | null;
    if (!gl) return false;
    try { gl.getExtension?.('WEBGL_lose_context')?.loseContext?.(); } catch { /* nothing to release */ }
    return true;
  } catch {
    return false;
  }
}

/** One quiet line (a status message, not an alert); it never takes clicks or focus away from the lab. */
export function No3dNotice() {
  return <p className="no3d" role="status" lang={C.lang} dir={C.dir}>{C.ui.no3d}</p>;
}
