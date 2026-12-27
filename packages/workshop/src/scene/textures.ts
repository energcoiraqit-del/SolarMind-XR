import * as THREE from 'three';

/**
 * Procedural textures drawn on canvases at runtime, so the workshop needs no
 * downloaded image assets (fully open-source and offline).
 */

function canvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('2D canvas not supported');
  return [c, ctx];
}

function toTexture(c: HTMLCanvasElement, srgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Deterministic pseudo-random generator so textures look the same on every load. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Front face of a 144 half-cell monocrystalline module (6 columns x 24 rows,
 * split into two halves), with white backsheet gaps and fine silver busbars.
 */
export function solarCellTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 2048;
  const [c, ctx] = canvas(W, H);
  const random = rng(42);

  ctx.fillStyle = '#e8ecef'; // white backsheet showing through the gaps
  ctx.fillRect(0, 0, W, H);

  const cols = 6;
  const rowsPerHalf = 12;
  const margin = 18;
  const gap = 6;
  const middleGap = 22;
  const cellW = (W - 2 * margin - (cols - 1) * gap) / cols;
  const cellH = (H - 2 * margin - middleGap - 2 * (rowsPerHalf - 1) * gap) / (2 * rowsPerHalf);

  for (let half = 0; half < 2; half++) {
    for (let r = 0; r < rowsPerHalf; r++) {
      for (let col = 0; col < cols; col++) {
        const x = margin + col * (cellW + gap);
        const y = margin + half * (rowsPerHalf * (cellH + gap) - gap + middleGap) + r * (cellH + gap);
        const shade = 18 + Math.floor(random() * 8);
        const grad = ctx.createLinearGradient(x, y, x + cellW, y + cellH);
        grad.addColorStop(0, `rgb(${shade - 4}, ${shade + 6}, ${shade + 30})`);
        grad.addColorStop(1, `rgb(${shade - 8}, ${shade}, ${shade + 18})`);
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, cellW, cellH);

        // Thin multi-busbar fingers (vertical) and one horizontal ribbon.
        ctx.fillStyle = 'rgba(190, 200, 210, 0.55)';
        for (let b = 1; b <= 9; b++) ctx.fillRect(x + (b * cellW) / 10 - 0.6, y, 1.2, cellH);
        ctx.fillStyle = 'rgba(120, 135, 150, 0.25)';
        ctx.fillRect(x, y + cellH / 2 - 0.5, cellW, 1);
      }
    }
  }
  return toTexture(c);
}

/** Weathered concrete roof slab. */
export function concreteTexture(): THREE.CanvasTexture {
  const S = 1024;
  const [c, ctx] = canvas(S, S);
  const random = rng(7);
  ctx.fillStyle = '#86837c';
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 60000; i++) {
    const v = 95 + Math.floor(random() * 70);
    ctx.fillStyle = `rgba(${v}, ${v - 3}, ${v - 8}, ${0.08 + random() * 0.12})`;
    const size = 1 + random() * 3;
    ctx.fillRect(random() * S, random() * S, size, size);
  }
  // Stains and expansion joints.
  for (let i = 0; i < 25; i++) {
    const x = random() * S;
    const y = random() * S;
    const r = 30 + random() * 120;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(70, 66, 60, 0.12)');
    g.addColorStop(1, 'rgba(70, 66, 60, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  ctx.strokeStyle = 'rgba(60, 58, 54, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, S, S);
  const tex = toTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Beige cement plaster typical of Iraqi rooftop walls. */
export function plasterTexture(): THREE.CanvasTexture {
  const S = 512;
  const [c, ctx] = canvas(S, S);
  const random = rng(11);
  ctx.fillStyle = '#d6c7a8';
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 30000; i++) {
    const v = 180 + Math.floor(random() * 50);
    ctx.fillStyle = `rgba(${v}, ${v - 14}, ${v - 40}, ${0.1 + random() * 0.15})`;
    ctx.fillRect(random() * S, random() * S, 1 + random() * 2, 1 + random() * 2);
  }
  const tex = toTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Simple printed label (equipment nameplates use English, as on real devices). */
export function labelTexture(
  lines: { text: string; size: number; color?: string; weight?: string }[],
  width = 512,
  height = 256,
  background = 'transparent',
): THREE.CanvasTexture {
  const [c, ctx] = canvas(width, height);
  if (background !== 'transparent') {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
  }
  let y = 0;
  const total = lines.reduce((sum, l) => sum + l.size * 1.35, 0);
  y = (height - total) / 2;
  for (const line of lines) {
    y += line.size * 1.1;
    ctx.fillStyle = line.color ?? '#1f2937';
    ctx.font = `${line.weight ?? '600'} ${line.size}px "Segoe UI", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(line.text, width / 2, y);
    y += line.size * 0.25;
  }
  return toTexture(c);
}
