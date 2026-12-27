/**
 * 14/12/2026 (accessibility audit, docs/ACCESSIBILITY.md A-01..A-06, A-10, A-11): small helpers for keyboard and
 * screen-reader use. Pure where possible (no three.js, no DOM globals at import time), so they are tested in Node.
 */
import { useEffect, type RefObject } from 'react';
import type { Msg } from '../store';
import { getSettings, onSettings } from './settings';

/** Elements Tab can land on inside a dialog. */
export const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Index Tab (or Shift+Tab) moves to among `n` focusable elements, wrapping at both ends. `i` = -1 when focus is outside. */
export function nextTab(i: number, n: number, back: boolean): number {
  if (n < 1) return -1;
  if (back) return i <= 0 ? n - 1 : i - 1;
  return i < 0 || i >= n - 1 ? 0 : i + 1;
}

/**
 * The Tab stops inside `root`, as the browser has them: a radio group is ONE stop (its checked radio, or its first
 * radio when none is checked); arrow keys move inside the group (D-1 settings pop-over).
 */
export function tabStops(root: ParentNode): HTMLElement[] {
  const all = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE));
  return all.filter((el) => {
    const r = el as HTMLInputElement;
    if (r.tagName !== 'INPUT' || r.type !== 'radio' || !r.name) return true;
    const group = all.filter((o) => (o as HTMLInputElement).type === 'radio' && (o as HTMLInputElement).name === r.name) as HTMLInputElement[];
    const stop = group.find((o) => o.checked) ?? group[0];
    return stop === r;
  });
}

/** Keep Tab inside `root` (call from a keydown handler). Returns true when it moved focus. */
export function trapTab(e: Pick<KeyboardEvent, 'key' | 'shiftKey' | 'preventDefault'>, root: HTMLElement | null): boolean {
  if (e.key !== 'Tab' || !root) return false;
  const f = tabStops(root);
  if (!f.length) return false;
  const j = nextTab(f.indexOf(document.activeElement as HTMLElement), f.length, e.shiftKey);
  e.preventDefault();
  f[j]!.focus();
  return true;
}

/**
 * Modal focus handling (A-10): while `active`, Tab stays inside `ref`, focus moves in on open (to `[autofocus]`
 * or the first control) and goes back to the element that had it before, on close.
 */
export function useFocusTrap(ref: RefObject<HTMLElement | null>, active = true) {
  useEffect(() => {
    if (!active) return;
    const before = document.activeElement as HTMLElement | null;
    const root = ref.current;
    if (root && !root.contains(document.activeElement)) (root.querySelector<HTMLElement>('[autofocus]') ?? tabStops(root)[0])?.focus();
    const k = (e: KeyboardEvent) => { trapTab(e, ref.current); };
    document.addEventListener('keydown', k);
    return () => {
      document.removeEventListener('keydown', k);
      if (before && before !== document.body && document.contains(before)) before.focus();
    };
  }, [ref, active]);
}

/**
 * A-06 (2.1.4 Character Key Shortcuts): the single-key walking shortcuts (W A S D Q E C, arrows) act only while
 * focus is on the 3D view itself (the canvas) or on nothing (the page body), never while a button, field,
 * slider, list or editable text has focus, so dictation and Tab users do not walk by accident.
 */
export function walkKeysAllowed(target: EventTarget | null, scene?: EventTarget | null): boolean {
  if (!target) return true;
  if (scene && target === scene) return true;
  const t = target as { tagName?: string; isContentEditable?: boolean };
  if (t.isContentEditable) return false;
  const tag = (t.tagName ?? '').toUpperCase();
  return tag === '' || tag === 'BODY' || tag === 'HTML' || tag === 'CANVAS';
}

/** A-01: the stand nearest to (x, z); its shown item (or the first one) is the "nearest part". */
export function nearestItem<S extends { id: string; pos: readonly [number, number]; items: readonly string[] }>(
  x: number, z: number, sections: readonly S[], shown: Record<string, string> = {},
): string | null {
  let best: S | null = null;
  let bd = Infinity;
  for (const s of sections) {
    const d = Math.hypot(s.pos[0] - x, s.pos[1] - z);
    if (d < bd) { bd = d; best = s; }
  }
  if (!best) return null;
  const sh = shown[best.id];
  return sh && best.items.includes(sh) ? sh : best.items[0] ?? null;
}

/**
 * A-21 (motion comfort): with the system setting "reduce motion" on, the 3D camera jumps to a viewing spot instead
 * of gliding, Q / E turn in 30° snaps, and the field of view stays at or under 75° (tall phones widened it to 95°).
 */
export const SNAP_TURN = Math.PI / 6;
export const COMFORT_FOV = 75;
/** Vertical field of view (degrees) for a screen of this width/height: wide enough to keep ~62° across, 70–95°. */
export function viewFov(aspect: number, reduced = false): number {
  const minH = (62 * Math.PI) / 180;
  const needV = (2 * Math.atan(Math.tan(minH / 2) / aspect) * 180) / Math.PI;
  return Math.min(reduced ? COMFORT_FOV : 95, Math.max(70, needV));
}
/**
 * Live "reduce motion" for the 3D camera: the system setting `prefers-reduced-motion` OR the in-app «Comfort» switch
 * (D-3, settings pop-over or trainer link `?comfort=1`). False where matchMedia is missing (tests) and Comfort is off.
 * Calls `on` now and whenever either source changes.
 */
export function watchReducedMotion(on: (reduced: boolean) => void): () => void {
  const mq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let last: boolean | null = null;
  const f = () => { const r = !!mq?.matches || getSettings().comfort; if (r !== last) { last = r; on(r); } };
  f();
  mq?.addEventListener?.('change', f);
  const off = onSettings(f);
  return () => { mq?.removeEventListener?.('change', f); off(); };
}

/**
 * A-23: keys pressed inside a same-origin explainer page stay in its frame, so Esc there closes the explainer too.
 * Returns a cleanup; does nothing (and never throws) when the frame is cross-origin or not loaded.
 */
export function bindFrameEsc(frame: { contentWindow: Window | null } | null, onClose: () => void): () => void {
  try {
    const w = frame?.contentWindow;
    if (!w) return () => {};
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    w.addEventListener('keydown', k);
    return () => { try { w.removeEventListener('keydown', k); } catch { /* frame gone */ } };
  } catch {
    return () => {};
  }
}

/**
 * A-03: the one live region speaks Soly's latest line (feedback lead + text). A zero-width space is added on
 * every other message, so the same sentence said twice in a row still changes the region and is read again.
 */
export function announcement(
  msgs: readonly Pick<Msg, 'id' | 'from' | 'text' | 'lead'>[],
  thinking?: string | null,
  notice?: { text: string; at: number } | null,
): string {
  // 14/12/2026: while a typed question waits for its answer, the same region says the short "looking" line once;
  // the answer then replaces it (no second live region).
  if (thinking) return thinking;
  // 15/12/2026: a short status line about the optional model download (started / ready / failed), said once by the
  // same region; it lasts only until the next chat message (`at` = number of messages when it was set).
  if (notice && notice.at === msgs.length) return notice.text;
  for (let i = msgs.length - 1; i >= 0; i--) {
    const m = msgs[i]!;
    if (m.from !== 'tutor') continue;
    const t = m.lead ? `${m.lead} ${m.text}` : m.text;
    return m.id % 2 ? t : `${t}​`;
  }
  return '';
}
