import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { C, fill, photoList } from '../content';
import { ITEMS } from '../data/items';
import { useItemPhoto } from '../scene/cardPhoto';
import { closeViewer, useLab, viewerTo } from '../store';
import { ARROW, RTL } from './arrows';

const T = C.ui;

/**
 * 13/12/2026 (engineer): full-screen photo viewer for the open item. Dark backdrop, the photo as large as the
 * screen allows, a فصحى caption, «2 من 5», ◀ ▶ / arrow keys / swipe, ✕ / Esc / backdrop to close.
 * While it is open, key presses do not reach the player (no walking), and the overlay covers the 3D view.
 */
export default function PhotoViewer() {
  const V = T.viewer;
  const viewer = useLab((s) => s.viewer);
  const item = viewer ? ITEMS.find((i) => i.id === viewer.itemId) : undefined;
  const card = useItemPhoto(viewer?.itemId ?? null);
  const photos = item ? photoList(item.id, card?.file ?? null, item.name) : [];
  const n = photos.length;
  const index = viewer ? Math.min(viewer.index, Math.max(0, n - 1)) : 0;
  const ph = photos[index];
  const url = (f: string) => `${import.meta.env.BASE_URL}items/${f}`;
  const box = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const [failed, setFailed] = useState(false);
  const swipe = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const go = (d: number) => { if (n > 1) viewerTo(index + d, n); };
  const open = !!viewer && !!item;

  // Focus moves in on open and goes back where it was on close.
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus();
    return () => { if (before && document.contains(before)) before.focus(); };
  }, [open]);
  useEffect(() => { setFailed(false); }, [ph?.file]);
  // Keys: handled here and never passed on to the player (document level, before the window listeners).
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); closeViewer(); }
      // Like the card: in RTL ◀ (left) is the next photo and ▶ (right) the previous one; in LTR the reverse.
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(RTL ? 1 : -1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(RTL ? -1 : 1); }
      else if (e.key === 'Tab' && box.current) {
        const f = Array.from(box.current.querySelectorAll<HTMLElement>('button:not([disabled])'));
        if (!f.length) return;
        const i = f.indexOf(document.activeElement as HTMLElement);
        const j = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i === f.length - 1 ? 0 : i + 1);
        e.preventDefault(); f[j]!.focus();
      }
    };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  });
  // Preload the neighbours.
  useEffect(() => {
    if (n < 2) return;
    for (const d of [1, -1]) { const p = photos[(index + d + n) % n]; if (p) new Image().src = url(p.file); }
  }, [index, n, viewer?.itemId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!open || !item) return null;
  const down = (e: React.PointerEvent) => { swipe.current = { x: e.clientX, y: e.clientY, moved: false }; };
  const up = (e: React.PointerEvent) => {
    const s0 = swipe.current;
    if (!s0) return;
    const dx = e.clientX - s0.x, dy = e.clientY - s0.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { s0.moved = true; go((dx < 0 ? -1 : 1) * (RTL ? 1 : -1)); }
  };
  // A click on the dark area (not the photo or a button) closes; a swipe never does.
  const backdrop = (e: React.MouseEvent) => {
    const moved = swipe.current?.moved;
    swipe.current = null;
    if (moved) return;
    if (e.target === e.currentTarget) closeViewer();
  };
  return (
    <div ref={box} className="pv" role="dialog" aria-modal="true" aria-label={fill(V.title, { name: item.name })}
      onClick={backdrop} onPointerDown={down} onPointerUp={up}>
      <button ref={closeBtn} type="button" className="pv-x" onClick={closeViewer} aria-label={V.close} title={V.close}>✕</button>
      <div className="pv-stage" onClick={backdrop}>
        {ph && !failed
          ? <img key={ph.file} src={url(ph.file)} alt={ph.caption} draggable={false} onError={() => setFailed(true)} />
          : <p className="pv-miss">{ph ? V.missing : T.label.photoSoon}</p>}
      </div>
      {n > 1 && (
        <div className="pv-navs">
          <button type="button" className="pv-nav prev" onClick={() => go(-1)} aria-label={V.prev} title={V.prev}>{ARROW.prev}</button>
          <button type="button" className="pv-nav next" onClick={() => go(1)} aria-label={V.next} title={V.next}>{ARROW.next}</button>
        </div>
      )}
      <div className="pv-foot" onClick={backdrop}>
        {ph && <p className="pv-cap">{ph.caption}</p>}
        <p className="pv-meta">
          {n > 1 && <b aria-live="polite">{fill(V.count, { i: index + 1, n })}</b>}
          {ph?.credit && <small className="pv-credit" dir="auto">{ph.credit}</small>}
          <a className="pv-reg" href={`${import.meta.env.BASE_URL}credits.html`} target="_blank" rel="noopener">{V.register}</a>
        </p>
      </div>
    </div>
  );
}
