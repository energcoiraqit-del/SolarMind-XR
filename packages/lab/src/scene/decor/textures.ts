import * as THREE from 'three';

/**
 * Small procedural canvas textures for the training hall. Everything is drawn
 * in code (no photos, no downloads) and kept at 512 px or less so phones and
 * VR headsets stay fast. Each maker is cached: one texture per kind.
 */

const cache = new Map<string, THREE.Texture>();
function make(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, srgb = true) {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, t);
  return t;
}

/** Deterministic pseudo-random numbers so the floor looks the same every load. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Seamless light-grey polished epoxy floor: soft mottling, fine flakes, one saw-cut joint per tile (4 m). */
export function epoxyFloor() {
  const t = make('floor', 512, 512, (ctx, w, h) => {
    const r = rng(7);
    ctx.fillStyle = '#bcc1c5';
    ctx.fillRect(0, 0, w, h);
    // large soft mottling, wrapped so the tile repeats without seams
    for (let i = 0; i < 160; i++) {
      const x = r() * w, y = r() * h, rad = 20 + r() * 70;
      const light = r() < 0.5;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
        const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad);
        g.addColorStop(0, light ? 'rgba(255,255,255,0.05)' : 'rgba(70,80,90,0.045)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2);
      }
    }
    // fine flakes
    for (let i = 0; i < 5200; i++) {
      const v = r();
      ctx.fillStyle = v < 0.45 ? `rgba(255,255,255,${0.12 + r() * 0.2})` : v < 0.9 ? `rgba(70,78,86,${0.1 + r() * 0.18})` : `rgba(120,140,160,${0.2 + r() * 0.2})`;
      ctx.fillRect(r() * w, r() * h, 1 + r() * 1.2, 1 + r() * 1.2);
    }
    // saw-cut control joint on the tile edge
    ctx.fillStyle = 'rgba(80,88,96,0.22)';
    ctx.fillRect(0, 0, w, 1.5);
    ctx.fillRect(0, 0, 1.5, h);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** 600 mm acoustic ceiling tile with a thin grid line. */
export function ceilingTile() {
  const t = make('ceiling', 128, 128, (ctx, w, h) => {
    const r = rng(3);
    ctx.fillStyle = '#eef0f1';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = `rgba(120,128,136,${0.05 + r() * 0.08})`;
      ctx.fillRect(r() * w, r() * h, 1, 1);
    }
    ctx.fillStyle = '#d3d7db';
    ctx.fillRect(0, 0, w, 2);
    ctx.fillRect(0, 0, 2, h);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Bright daytime sky seen through a window: gradient, a few soft clouds, a hazy far horizon. */
export function skyView() {
  return make('sky', 256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#7fb6e6');
    g.addColorStop(0.55, '#c3def3');
    g.addColorStop(0.78, '#eef5fa');
    g.addColorStop(0.8, '#d9dfd6');
    g.addColorStop(1, '#c9cfc2');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const r = rng(11);
    ctx.filter = 'blur(6px)';
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.3})`;
      ctx.beginPath();
      ctx.ellipse(r() * w, 20 + r() * h * 0.45, 20 + r() * 40, 6 + r() * 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // distant low buildings / trees as a soft band
    ctx.filter = 'blur(2px)';
    ctx.fillStyle = 'rgba(150,165,150,0.55)';
    let x = 0;
    while (x < w) {
      const bw = 8 + r() * 26, bh = 4 + r() * 14;
      ctx.fillRect(x, h * 0.8 - bh, bw, bh + 2);
      x += bw;
    }
    ctx.filter = 'none';
  });
}

/** Diagonal yellow/black floor tape; u repeats every 0.25 m along the strip. */
export function hazardTape() {
  const t = make('hazard', 64, 16, (ctx, w, h) => {
    ctx.fillStyle = '#f0bf1e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#23262a';
    for (let i = -1; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 32, h);
      ctx.lineTo(i * 32 + 16, 0);
      ctx.lineTo(i * 32 + 32, 0);
      ctx.lineTo(i * 32 + 16, h);
      ctx.closePath();
      ctx.fill();
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** Soft radial contact shadow (baked ambient occlusion blob). Alpha only. */
export function shadowBlob() {
  return make('blob', 128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(0,0,0,0.55)');
    g.addColorStop(0.45, 'rgba(0,0,0,0.32)');
    g.addColorStop(0.8, 'rgba(0,0,0,0.08)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

/** Soft occlusion along a wall foot, as an alpha map (white = dark shade, at the top = wall side). */
export function edgeShade() {
  return make('edge', 4, 64, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, '#5a5a5a');
    g.addColorStop(1, '#000000');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, false);
}

/** Sunlight patch a window throws on the floor: soft-edged pane shapes with the mullion cross. */
export function sunPatch() {
  return make('sun', 128, 128, (ctx, w, h) => {
    ctx.filter = 'blur(5px)';
    ctx.fillStyle = '#fff';
    const m = 10, bar = 6;
    const pw = (w - 2 * m - bar) / 2;
    const top = h * 0.3 - bar / 2;
    for (const [x, y, ww, hh] of [
      [m, m, pw, top - m], [m + pw + bar, m, pw, top - m],
      [m, top + bar, pw, h - m - top - bar], [m + pw + bar, top + bar, pw, h - m - top - bar],
    ] as [number, number, number, number][]) ctx.fillRect(x, y, ww, hh);
    ctx.filter = 'none';
  });
}
