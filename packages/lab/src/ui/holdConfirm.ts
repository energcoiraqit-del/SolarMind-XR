/**
 * 14/12/2026 (demo panel): "End session" wipes the learner's progress, so one mis-tap must not do it.
 * The confirm button is a trainer action: press and hold for HOLD_MS (mouse, finger, or Enter/Space held down),
 * with a visible progress bar. Letting go early cancels. Pure logic, so it is tested without a browser.
 */
export const HOLD_MS = 2000;
const TICK_MS = 50;

export interface Hold {
  /** Press starts (pointer down, or Enter/Space key down). A second start while holding is ignored. */
  start(): void;
  /** Press ends (pointer up/cancel, key up, blur, Esc): progress goes back to 0; a hold not yet complete does nothing. */
  cancel(): void;
  /** 0..1 */
  progress(): number;
  /** Stops a running hold without calling onDone (component unmount). Safe to call more than once; start() works again after it (React StrictMode remounts). */
  dispose(): void;
}

export function createHold(o: {
  onDone: () => void;
  onProgress?: (p: number) => void;
  ms?: number;
  now?: () => number;
}): Hold {
  const ms = o.ms ?? HOLD_MS;
  const now = o.now ?? (() => Date.now());
  let t0 = 0;
  let timer: ReturnType<typeof setInterval> | null = null;
  let p = 0;
  /** Set once the hold completed: no second onDone until the press is released (cancel). */
  let fired = false;
  const set = (v: number) => { if (v !== p) { p = v; o.onProgress?.(v); } };
  const stop = () => { if (timer !== null) { clearInterval(timer); timer = null; } };
  return {
    start() {
      if (fired || timer !== null) return;
      t0 = now();
      set(0);
      timer = setInterval(() => {
        const v = Math.min(1, (now() - t0) / ms);
        set(v);
        if (v >= 1) { stop(); fired = true; o.onDone(); }
      }, TICK_MS);
    },
    cancel() {
      stop();
      fired = false;
      set(0);
    },
    progress: () => p,
    dispose() {
      stop();
      fired = false;
      p = 0;
    },
  };
}

/**
 * A-04 (accessibility audit, 14/12/2026): a click on the hold button (a quick mouse or finger tap, a screen-reader
 * or voice-control activation, or a short Enter/Space press) opens a second step "Are you sure? [End now] [Keep]"
 * instead of doing nothing. Nothing happens if the hold already ended the session or the end is under way.
 */
export function clickStep(holdDone: boolean, busy: boolean): 'sure' | null {
  return holdDone || busy ? null : 'sure';
}

/** What a key does while the end-session pop-over is open. */
export type PopKey = 'close' | 'hold' | 'release' | null;

/**
 * Esc closes the pop-over (and cancels a hold). Enter/Space held on the confirm button starts the hold;
 * releasing either key cancels it. Auto-repeat key-downs are ignored so holding the key does not restart it.
 */
export function popKey(type: 'keydown' | 'keyup', key: string, repeat = false): PopKey {
  if (type === 'keydown' && (key === 'Escape' || key === 'Esc')) return 'close';
  const press = key === 'Enter' || key === ' ' || key === 'Spacebar';
  if (!press) return null;
  if (type === 'keyup') return 'release';
  return repeat ? null : 'hold';
}
