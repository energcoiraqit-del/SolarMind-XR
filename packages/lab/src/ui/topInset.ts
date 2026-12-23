/**
 * (23/12/2026, phone report) How far the top bar and the zone strip really reach down, in CSS px. On phones the bar
 * wraps when a button is added (VR, "Test me"), so a fixed offset let the strip cover the spec card's title.
 * The CSS reads --bar-b (styles.css, phones); the 3D spec card reads topInset.px (scene/Stands.tsx).
 */
import { useEffect } from 'react';

const GAP = 8;
export const topInset = { px: 0 };

/** Call once in App; `on` is true while the bar and the strip are on screen. */
export function useTopInset(on: boolean) {
  useEffect(() => {
    if (!on || typeof ResizeObserver === 'undefined') return;
    const app = document.querySelector<HTMLElement>('.app');
    const bar = app?.querySelector<HTMLElement>('.bar');
    const go = app?.querySelector<HTMLElement>('.go');
    if (!app || !bar || !go) return;
    const measure = () => {
      const barB = bar.offsetTop + bar.offsetHeight;
      app.style.setProperty('--bar-b', `${barB}px`);
      topInset.px = barB + GAP + go.offsetHeight + GAP;
      app.style.setProperty('--top-b', `${topInset.px}px`);
    };
    const ro = new ResizeObserver(measure);
    ro.observe(bar); ro.observe(go); ro.observe(app);
    measure();
    return () => ro.disconnect();
  }, [on]);
}
