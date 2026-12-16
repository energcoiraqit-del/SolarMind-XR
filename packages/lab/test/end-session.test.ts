/**
 * "End session" (demo panel, 14/12/2026): a trainer action that cannot happen with one mis-tap.
 * (b) Esc closes the confirmation; (c) the confirm button must be held 2 s (pointer, or Enter/Space held);
 * (a) the next learner starts at the room entrance with nothing open (see also flow.test.ts).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createHold, HOLD_MS, popKey } from '../src/ui/holdConfirm';

describe('press-and-hold confirm (c)', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });
  const make = () => {
    const onDone = vi.fn();
    const seen: number[] = [];
    const h = createHold({ onDone, onProgress: (p) => seen.push(p) });
    return { h, onDone, seen };
  };

  it('holds for 2 seconds', () => expect(HOLD_MS).toBe(2000));

  it('a tap (press and release at once) does nothing', () => {
    const { h, onDone } = make();
    h.start();
    vi.advanceTimersByTime(100);
    h.cancel();
    vi.advanceTimersByTime(5000);
    expect(onDone).not.toHaveBeenCalled();
    expect(h.progress()).toBe(0);
  });

  it('letting go before 2 s cancels and the progress goes back to 0', () => {
    const { h, onDone, seen } = make();
    h.start();
    vi.advanceTimersByTime(1500);
    expect(h.progress()).toBeGreaterThan(0.6);
    expect(h.progress()).toBeLessThan(1);
    h.cancel();
    expect(h.progress()).toBe(0);
    vi.advanceTimersByTime(5000);
    expect(onDone).not.toHaveBeenCalled();
    expect(seen.some((p) => p > 0 && p < 1)).toBe(true); // visible progress while holding
  });

  it('a full 2 s hold ends the session exactly once', () => {
    const { h, onDone } = make();
    h.start();
    vi.advanceTimersByTime(1900);
    expect(onDone).not.toHaveBeenCalled();
    vi.advanceTimersByTime(200);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(h.progress()).toBe(1);
    // still holding (or key auto-repeat): no second end
    h.start();
    vi.advanceTimersByTime(5000);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('a second press while holding does not restart the timer', () => {
    const { h, onDone } = make();
    h.start();
    vi.advanceTimersByTime(1200);
    h.start();
    vi.advanceTimersByTime(900);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('unmount (dispose) stops a hold under way', () => {
    const { h, onDone } = make();
    h.start();
    vi.advanceTimersByTime(1000);
    h.dispose();
    vi.advanceTimersByTime(5000);
    expect(onDone).not.toHaveBeenCalled();
  });
});

describe('keys in the End session pop-over (b, c)', () => {
  it('Esc closes it', () => {
    expect(popKey('keydown', 'Escape')).toBe('close');
    expect(popKey('keydown', 'Esc')).toBe('close');
  });
  it('Enter or Space held starts the hold; auto-repeat is ignored; releasing cancels', () => {
    for (const k of ['Enter', ' ']) {
      expect(popKey('keydown', k)).toBe('hold');
      expect(popKey('keydown', k, true)).toBeNull();
      expect(popKey('keyup', k)).toBe('release');
    }
  });
  it('other keys do nothing', () => {
    expect(popKey('keydown', 'a')).toBeNull();
    expect(popKey('keyup', 'Escape')).toBeNull();
    expect(popKey('keydown', 'Tab')).toBeNull();
  });
});

describe('next learner starts at the entrance (a)', () => {
  it('resetWalk clears the walk target, pending turn, pad and crouch', async () => {
    const P = await import('../src/scene/Player');
    P.walk.target = { x: 1, y: 0, z: -2 } as never;
    P.walk.yaw = 1;
    P.pad.fwd = 1;
    P.pad.turn = -1;
    if (!P.pad.crouch) P.toggleCrouch();
    P.resetWalk();
    expect(P.walk.target).toBeNull();
    expect(P.walk.yaw).toBeNull();
    expect(P.pad).toEqual({ fwd: 0, turn: 0, crouch: false });
    expect(P.START).toEqual({ x: 0, z: 5.2, yaw: 0 });
    // The first import of Player.tsx loads three.js and @react-three/xr: several seconds on a busy machine.
  }, 30_000);
});
