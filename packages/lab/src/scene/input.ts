/**
 * Shared drag detection: dragging on the canvas turns the head, so a drag
 * that ends over an object must not count as a click on it.
 */
let downX = 0;
let downY = 0;
let moved = false;

export function trackPointer(el: HTMLElement) {
  const down = (e: PointerEvent) => { downX = e.clientX; downY = e.clientY; moved = false; };
  const move = (e: PointerEvent) => { if (Math.hypot(e.clientX - downX, e.clientY - downY) > 8) moved = true; };
  el.addEventListener('pointerdown', down, true);
  window.addEventListener('pointermove', move, true);
  return () => { el.removeEventListener('pointerdown', down, true); window.removeEventListener('pointermove', move, true); };
}

export const wasDrag = () => moved;
