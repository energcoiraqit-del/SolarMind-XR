import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { C } from '../content';

/** Reading direction of the lab's language. Canvas layouts that place text by side use these helpers. */
export const RTL = C.dir === 'rtl';
/** Where a line starts and ends: right/left in Arabic, left/right in English. */
export const START: CanvasTextAlign = RTL ? 'right' : 'left';
export const END: CanvasTextAlign = RTL ? 'left' : 'right';
/** Mirror an x position (measured for the Arabic layout) for English: mx(w, w - 48) → 48 in LTR. */
export const mx = (w: number, x: number) => (RTL ? x : w - x);

/**
 * Arabic text in 3D is drawn on canvases: the browser shapes Arabic and
 * orders mixed Arabic/Latin text correctly, and the result works the same on
 * phones, laptops and inside a VR headset.
 */
export const FONT = 'Cairo, Arial, sans-serif';

let ready = false;
const waiters = new Set<() => void>();
if (typeof document !== 'undefined') {
  Promise.all([400, 600, 700].map((w) => document.fonts.load(`${w} 40px ${FONT}`)))
    .catch(() => undefined)
    .finally(() => { ready = true; waiters.forEach((w) => w()); });
}
export function useFontsReady() {
  const [ok, setOk] = useState(ready);
  useEffect(() => {
    if (ready) return;
    const w = () => setOk(true);
    waiters.add(w);
    return () => { waiters.delete(w); };
  }, []);
  return ok;
}

const ARABIC = /[\u0600-\u06FF]/;
const LATIN = /[A-Za-z]/;
/** First strong letter decides the direction; digits are weak (so "10 ث" is Arabic). */
function firstStrongIsArabic(t: string) {
  for (const ch of t) {
    if (ARABIC.test(ch)) return true;
    if (LATIN.test(ch)) return false;
  }
  return RTL;
}
/**
 * In Arabic lines, keep Latin/number runs ("6 kW", "(1 – 999)", "0 – 55 °C")
 * in their own left-to-right order with Unicode isolates, so ranges never flip.
 */
const LTR_RUN = /\(?[A-Za-z0-9][A-Za-z0-9 .,:%°×+/²³\-–−]*[A-Za-z0-9%°²³)]|\(?[A-Za-z0-9]\)?/g;
export function bidi(t: string) {
  const rtl = firstStrongIsArabic(t);
  if (!rtl || !ARABIC.test(t)) return { t, rtl };
  const iso = (m: string) => `\u2066${m}\u2069`;
  return { t: t.replace(LTR_RUN, (m) => {
    // Only keep brackets inside the run when both are there.
    const o = m.startsWith('('), c = m.endsWith(')');
    if (o && !c) return `(${iso(m.slice(1))}`;
    if (c && !o) return `${iso(m.slice(0, -1))})`;
    return iso(m);
  }), rtl };
}

/**
 * Draw text anchored at x (right edge for 'right', left edge for 'left', centre for 'center').
 * Without an align the line starts at x: right-aligned in Arabic, left-aligned in English (START).
 */
export function text(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, size: number, opts: { color?: string; weight?: number; align?: CanvasTextAlign; max?: number } = {}) {
  ctx.font = `${opts.weight ?? 400} ${size}px ${FONT}`;
  ctx.fillStyle = opts.color ?? '#262626';
  const b = bidi(t);
  ctx.direction = b.rtl ? 'rtl' : 'ltr';
  const align = opts.align ?? START;
  ctx.textAlign = align === 'right' ? (ctx.direction === 'rtl' ? 'start' : 'end') : align === 'left' ? (ctx.direction === 'rtl' ? 'end' : 'start') : 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(b.t, x, y, opts.max);
}

/** Width of a line as text() would draw it. */
export function measure(ctx: CanvasRenderingContext2D, t: string, size: number, weight = 400) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  return ctx.measureText(bidi(t).t).width;
}

/** Wrap text into lines no wider than w. */
export function wrap(ctx: CanvasRenderingContext2D, t: string, size: number, w: number, weight = 400) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  const words = t.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const word of words) {
    const test = cur ? `${cur} ${word}` : word;
    if (ctx.measureText(test).width > w && cur) { lines.push(cur); cur = word; } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, stroke?: string) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.stroke(); }
}

/** A canvas texture redrawn whenever deps change (and once fonts load). */
export function useCanvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, deps: unknown[]) {
  const fonts = useFontsReady();
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    // Crisp at an angle and from afar: mipmaps (three's default) plus anisotropic
    // filtering (three clamps it to what the GPU supports).
    t.anisotropy = 8;
    return t;
  }, [w, h]);
  useEffect(() => {
    const c = tex.image as HTMLCanvasElement;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, w, h);
    draw(ctx, w, h);
    tex.needsUpdate = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tex, fonts, ...deps]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}
