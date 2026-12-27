import { topInset } from '../ui/topInset';
import { RoundedBox } from '@react-three/drei';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import { C, fill } from '../content';
import * as THREE from 'three';
import { ITEMS, SECTIONS, ZONES, sectionOf, type Item, type Section, type SectionId } from '../data/items';
import { closeItem, explainRow, flipItem, openViewer, selectItem, useLab } from '../store';
import { galleryOf } from '../content';
import { loadCardPhoto, useItemPhoto, type CardPhoto } from './cardPhoto';
import { RTL, measure, roundRect, text, useCanvasTexture, wrap } from './canvasText';
import { wasDrag } from './input';
import { ItemModel } from './Models';

/* ------------------------------------------------------------------ */
/* Spec card                                                           */
/* ------------------------------------------------------------------ */

/**
 * Canvas layout (px). The card is a dark header (photo, name, ◀ n of m ▶) over a
 * grid of spec tiles. Wide screens and the headset use two columns; tall phone
 * screens use a compact three-column card so it stays short.
 */
const CW = 1024;
const MG = 14; // transparent margin for the soft shadow
const PAD = 24;
const GAP = 12;
const NAV_W = 92;
const NAV_H = 64;

type Layout = {
  cols: number; head: number; photo: { x: number; y: number; w: number; h: number };
  tx0: number; tx1: number; navY: number; secY: number; nameTop: number; nameSize: number; nameLh: number;
  tileH: number; tileW: number; bodyY: number; foot: number; closeW: number; closeH: number;
  labelSize: number; valueSize: number; labelY: number; valueY: number;
};
function makeLayout(compact: boolean): Layout {
  const cols = compact ? 3 : 2;
  const head = compact ? 180 : 280;
  const photo = compact ? { x: MG + 16, y: MG + 16, w: 220, h: head - 32 } : { x: MG + 20, y: MG + 20, w: 316, h: head - 40 };
  const tileH = compact ? 120 : 132;
  return {
    cols, head, photo, tileH,
    tx0: photo.x + photo.w + 30, tx1: CW - MG - 34,
    navY: MG + head - (compact ? 40 : 50), secY: MG + (compact ? 32 : 44),
    nameTop: MG + (compact ? 76 : 98), nameSize: compact ? 40 : 42, nameLh: compact ? 48 : 54,
    tileW: (CW - 2 * MG - 2 * PAD - (cols - 1) * GAP) / cols,
    bodyY: MG + head + (compact ? 12 : 18), foot: compact ? 104 : 128,
    closeW: compact ? 380 : 420, closeH: compact ? 60 : 70,
    labelSize: compact ? 30 : 31, valueSize: compact ? 46 : 48, labelY: compact ? 36 : 40, valueY: compact ? 82 : 91,
  };
}
const LAYOUT = { wide: makeLayout(false), compact: makeLayout(true) };

const INK = {
  head0: '#1e2429', head1: '#2c343b', sec: '#8fe05a', name: '#ffffff', count: '#e8ecef',
  tile: '#f3f5f7', tileOn: '#e2f1fb', tileLine: '#0088cc', label: '#56606a', value: '#0a5a85',
  note: '#6f7881', green: '#78d23b', onGreen: '#1b2a0e', blue: '#0088cc',
};

const tileRowsFor = (L: Layout, rows: number) => Math.max(1, Math.ceil(rows / L.cols));
const cardHeight = (L: Layout, rows: number) => L.bodyY + tileRowsFor(L, rows) * (L.tileH + GAP) + L.foot + MG;
function tileRect(L: Layout, i: number, count: number) {
  const r = Math.floor(i / L.cols);
  const y = L.bodyY + r * (L.tileH + GAP);
  // A short last row stretches its tiles to the full width.
  const inRow = Math.min(L.cols, count - r * L.cols);
  const inner = CW - 2 * (MG + PAD);
  const w = (inner - (inRow - 1) * GAP) / inRow;
  // RTL: the first tile of each row is on the right; LTR: on the left.
  const c = i % L.cols;
  return { x: RTL ? CW - MG - PAD - (c + 1) * w - c * GAP : MG + PAD + c * (w + GAP), y, w };
}

/** Card photo lookup: in cardPhoto.ts (no three.js, also used by the DOM UI) and re-exported here. */
export { loadCardPhoto, useItemPhoto, type CardPhoto };

/** Small open-me hint on the photo: an expand mark, plus "1/3" when the item has several photos. */
function drawPhotoBadge(ctx: CanvasRenderingContext2D, L: Layout, count: number) {
  const { x, y, h } = L.photo;
  const s = L === LAYOUT.compact ? 0.85 : 1;
  const bh = 44 * s, bw = (count > 1 ? 104 : 48) * s;
  const bx = x + 10, by = y + h - bh - 10;
  roundRect(ctx, bx, by, bw, bh, bh / 2, 'rgba(20,24,28,0.78)');
  // expand mark: four corner ticks
  const c = bx + 24 * s, m = by + bh / 2, r = 10 * s, t = 6 * s;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
    ctx.moveTo(c + sx * r, m + sy * (r - t)); ctx.lineTo(c + sx * r, m + sy * r); ctx.lineTo(c + sx * (r - t), m + sy * r);
  }
  ctx.stroke();
  if (count > 1) text(ctx, `1/${count}`, bx + 72 * s, m + 1, 24 * s, { color: '#ffffff', weight: 700, align: 'center' });
}

function drawPhoto(ctx: CanvasRenderingContext2D, L: Layout, img: HTMLImageElement | null, count: number) {
  const { x, y, w, h } = L.photo;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.clip();
  if (img) {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, w, h);
    const k = Math.min((w - 12) / img.width, (h - 12) / img.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, x + (w - img.width * k) / 2, y + (h - img.height * k) / 2, img.width * k, img.height * k);
  } else {
    ctx.fillStyle = '#3a4046'; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#9aa3ab'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(x + w / 2 - 50, y + h / 2 - 58, 100, 72, 12); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2 - 22, 20, 0, Math.PI * 2); ctx.stroke();
    text(ctx, C.ui.label.photoSoon, x + w / 2, y + h / 2 + 48, 22, { color: '#cfd4d9', align: 'center', max: w - 24 });
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x + 1, y + 1, w - 2, h - 2, 16); ctx.stroke();
  if (img) drawPhotoBadge(ctx, L, Math.max(1, count));
}

/** Largest size (down to 70%) at which a line fits, so long values shrink instead of squeezing. */
function fit(ctx: CanvasRenderingContext2D, t: string, size: number, maxW: number, weight: number) {
  const w = measure(ctx, t, size, weight);
  return w <= maxW ? size : Math.max(Math.round(size * 0.7), Math.floor((size * maxW) / w));
}

/**
 * The item name in the header. The compact (phone) header has no room for the section name, two name lines and the
 * ◀ n of m ▶ row, so there a long name first shrinks a little to stay on one line; if that is not enough it takes
 * two full lines and the section name is left out (it is also on the stand's sign). 24/12/2026.
 */
function nameLines(ctx: CanvasRenderingContext2D, L: Layout, name: string, many: boolean) {
  const w = L.tx1 - L.tx0;
  // Never more than two lines: a very long name gets smaller instead of losing its last words.
  let size = L.nameSize;
  let lines = wrap(ctx, name, size, w, 700);
  while (lines.length > 2 && size > 28) lines = wrap(ctx, name, --size, w, 700);
  if (lines.length === 1) return { lines, size, lh: L.nameLh, y0: many ? L.nameTop + L.nameLh / 3 : L.nameTop, section: true };
  if (L !== LAYOUT.compact || !many) return { lines, size, lh: L.nameLh, y0: L.nameTop, section: true };
  const one = Math.floor((L.nameSize * w) / measure(ctx, name, L.nameSize, 700));
  if (one >= 34) return { lines: [name], size: one, lh: L.nameLh, y0: L.nameTop + L.nameLh / 3, section: true };
  return { lines, size, lh: 46, y0: L.secY - 2, section: false };
}

function drawCard(ctx: CanvasRenderingContext2D, L: Layout, item: Item, sec: Section | undefined, idx: number, n: number, active: number, photo: HTMLImageElement | null, nPhotos: number, H: number) {
  const fy = H - MG - L.foot + 4;
  const w = CW;
  // card body with a soft drop shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.32)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
  roundRect(ctx, MG, MG, w - 2 * MG, H - 2 * MG, 26, '#ffffff');
  ctx.restore();
  // header
  ctx.save();
  ctx.beginPath(); ctx.roundRect(MG, MG, w - 2 * MG, L.head, [26, 26, 0, 0]);
  const g = ctx.createLinearGradient(0, MG, 0, MG + L.head);
  g.addColorStop(0, INK.head1); g.addColorStop(1, INK.head0);
  ctx.fillStyle = g; ctx.fill();
  ctx.restore();
  ctx.fillStyle = INK.green; ctx.fillRect(MG, MG + L.head - 4, w - 2 * MG, 4);
  drawPhoto(ctx, L, photo, nPhotos);

  const textW = L.tx1 - L.tx0;
  const many = n > 1;
  // The photo stays on the left; the text starts at the right edge in Arabic and after the photo in English.
  const tStart = RTL ? L.tx1 : L.tx0;
  const head = nameLines(ctx, L, item.name, many);
  if (sec && many && head.section) text(ctx, sec.name, tStart, L.secY, 27, { color: INK.sec, weight: 600, max: textW });
  head.lines.forEach((l, k) => text(ctx, l, tStart, head.y0 + k * head.lh, head.size, { color: INK.name, weight: 700, max: textW }));
  if (many) {
    // RTL: "previous" on the right (▶, blue), "next" on the left (◀, green). LTR: previous ◀ on the left, next ▶ on the right.
    roundRect(ctx, L.tx1 - NAV_W, L.navY - NAV_H / 2, NAV_W, NAV_H, 16, RTL ? INK.blue : INK.green);
    text(ctx, '▶', L.tx1 - NAV_W / 2, L.navY + 1, 34, { color: RTL ? '#fff' : INK.onGreen, align: 'center' });
    roundRect(ctx, L.tx0, L.navY - NAV_H / 2, NAV_W, NAV_H, 16, RTL ? INK.green : INK.blue);
    text(ctx, '◀', L.tx0 + NAV_W / 2, L.navY + 1, 34, { color: RTL ? INK.onGreen : '#fff', align: 'center' });
    text(ctx, fill(C.ui.label.count, { i: idx, n }), (L.tx0 + L.tx1) / 2, L.navY, 30, { color: INK.count, weight: 600, align: 'center' });
  }

  // spec tiles
  item.rows.forEach((r, i) => {
    const t = tileRect(L, i, item.rows.length);
    const on = i === active;
    roundRect(ctx, t.x, t.y, t.w, L.tileH, 16, on ? INK.tileOn : INK.tile);
    if (on) { ctx.strokeStyle = INK.tileLine; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(t.x + 1.5, t.y + 1.5, t.w - 3, L.tileH - 3, 15); ctx.stroke(); }
    // Accent bar and text at the start of the line (right in Arabic, left in English).
    ctx.fillStyle = on ? INK.tileLine : '#c9d0d6'; ctx.fillRect(RTL ? t.x + t.w - 7 : t.x + 3, t.y + 22, 4, L.tileH - 44);
    const tx = RTL ? t.x + t.w - 22 : t.x + 22;
    const maxW = t.w - 40;
    text(ctx, r[0], tx, t.y + L.labelY, fit(ctx, r[0], L.labelSize, maxW, 600), { color: INK.label, weight: 600, max: maxW });
    text(ctx, r[1], tx, t.y + L.valueY, fit(ctx, r[1], L.valueSize, maxW, 700), { color: INK.value, weight: 700, max: maxW });
  });

  // footer: close button + "example values" note
  roundRect(ctx, w / 2 - L.closeW / 2, fy, L.closeW, L.closeH, 20, INK.green);
  text(ctx, C.ui.label.close, w / 2, fy + L.closeH / 2 + 1, 32, { color: INK.onGreen, weight: 700, align: 'center' });
  text(ctx, item.note ?? C.ui.label.note, w / 2, fy + L.closeH + 28, 23, { color: INK.note, align: 'center', max: w - 120 });
}

/** Half width of each display, so the card can sit just beside it. */
const HALF: Record<Furniture, number> = { board: 0.52, enclosure: 0.52, rack: 0.45, bench: 0.62, pegbench: 0.62, floor: 0.6 };

/**
 * The open item's datasheet. On wide screens and in the headset it stands
 * beside the display, a little in front of the trainee, upright at about eye
 * level and square to their view, so the device stays in view. On tall phone
 * screens a compact card sits in the band above the device instead.
 */
function SpecCard({ item, sec }: { item: Item; sec: Section }) {
  const active = useLab((s) => s.activeRow);
  const inXR = useLab((s) => s.inXR);
  const { camera } = useThree();
  const aspect = useThree((s) => s.size.width / s.size.height);
  const viewH = useThree((s) => s.size.height);
  const portrait = !inXR && aspect < 0.9;
  const L = portrait ? LAYOUT.compact : LAYOUT.wide;
  const n = sec.items.length;
  const idx = sec.items.indexOf(item.id as never) + 1;
  const photo = useItemPhoto(item.id)?.img ?? null;
  const nPhotos = galleryOf(item.id).length || 1;
  // Same card size for every item of a section, so the arrows never jump while paging.
  const maxRows = Math.max(...sec.items.map((id) => ITEMS.find((i) => i.id === id)?.rows.length ?? 0));
  const H = cardHeight(L, maxRows);
  const tex = useCanvasTexture(CW, H, (ctx) => drawCard(ctx, L, item, sec, idx, n, active, photo, nPhotos, H), [item.id, active, photo, nPhotos, idx, n, H, L]);

  const g = useRef<THREE.Group>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const placed = useRef(false);
  const tmp = useMemo(() => ({ cam: new THREE.Vector3(), to: new THREE.Vector3(), dir: new THREE.Vector3() }), []);
  const half = HALF[FURNITURE[sec.id]];

  useFrame((_, dtRaw) => {
    const grp = g.current;
    if (!grp) return;
    const dt = Math.min(dtRaw, 0.05);
    const cam = camera.getWorldPosition(tmp.cam);
    let dx = cam.x - sec.pos[0], dz = cam.z - sec.pos[1];
    const dist = Math.max(0.3, Math.hypot(dx, dz));
    dx /= dist; dz /= dist; // display → trainee
    const rx = dz, rz = -dx; // trainee's right, looking at the display
    const pc = camera as THREE.PerspectiveCamera;
    const tanV = inXR || !pc.isPerspectiveCamera ? 0.9 : Math.tan((pc.fov * Math.PI) / 360);
    const tanH = inXR ? 1.0 : tanV * aspect;
    // Work in fractions of the half view (0 = centre, 1 = edge): the card fills
    // a fixed part of the screen whatever the distance and avoids the HTML bars.
    let d: number, cx: number, y: number, W: number;
    const hW = () => (W * H) / CW;
    if (portrait) {
      d = THREE.MathUtils.clamp(dist - 0.6, 0.7, 1.0);
      // Screen band between the top bars (measured, ui/topInset.ts; about 0.73 of
      // the half height up from the centre) and the device's sign (~0.18 up), measured with the camera's real pitch.
      camera.getWorldDirection(tmp.dir);
      const pitch = Math.asin(THREE.MathUtils.clamp(tmp.dir.y, -1, 1));
      const yAt = (f: number) => cam.y + d * Math.tan(pitch + Math.atan(f * tanV));
      const yTop = yAt(topInset.px ? Math.max(0.5, 1 - (2 * topInset.px) / viewH) : 0.73), yBottom = yAt(0.18);
      W = Math.min(d * tanH * 2 * 0.94, ((yTop - yBottom) * CW) / H);
      cx = 0;
      y = yTop - hW() / 2;
    } else {
      d = THREE.MathUtils.clamp(dist - 0.6, 0.8, 1.3);
      // Screens: on the LEFT of the device, because the zone menu and key help
      // fill the right ~260 px; the robot floats at the far left (~0.75+).
      // Headset: on the right, because the tutor board floats on the left.
      const side = inXR ? 1 : -1;
      const edge = Math.min(0.32, half / (dist * tanH) + 0.05); // just beside the device
      const outer = inXR ? 0.95 : 0.74;
      W = d * tanH * (outer - edge);
      W = Math.min(W, (2 * d * tanV * 0.74 * CW) / H, 1.0); // never taller than ~74% of the view
      cx = side * (edge + W / (2 * d * tanH));
      y = THREE.MathUtils.clamp(cam.y - 0.04, 1.1, 1.62);
    }
    const off = cx * d * tanH;
    tmp.to.set(cam.x - dx * d + rx * off, y, cam.z - dz * d + rz * off);
    const k = placed.current ? 1 - Math.exp(-dt * 7) : 1;
    grp.position.lerp(tmp.to, k);
    // Upright and square to the trainee's view (no skew); in the headset it
    // turns to the eye instead, so head turns do not swing it around.
    let yaw: number;
    if (inXR) yaw = Math.atan2(cam.x - grp.position.x, cam.z - grp.position.z);
    else { camera.getWorldDirection(tmp.dir); yaw = Math.atan2(-tmp.dir.x, -tmp.dir.z); }
    let dy = yaw - grp.rotation.y;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    grp.rotation.set(0, grp.rotation.y + dy * k, 0);
    const s = grp.scale;
    if (!placed.current) s.set(W, hW(), 1);
    else s.set(s.x + (W - s.x) * k, s.y + (hW() - s.y) * k, 1);
    placed.current = true;
    if (mat.current && mat.current.opacity < 1) mat.current.opacity = Math.min(1, mat.current.opacity + dt * 5);
  });

  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (wasDrag() || !e.uv) return;
    const px = e.uv.x * CW;
    const py = (1 - e.uv.y) * H;
    // The photo opens the full-screen viewer (screens only; openViewer skips the headset).
    if (photo && onPhoto(px, py)) { openViewer(item.id); return; }
    if (py < MG + L.head) {
      if (n < 2 || Math.abs(py - L.navY) > NAV_H / 2 + 10) return;
      // Right button: previous in Arabic, next in English (and the reverse for the left one).
      if (px > L.tx1 - NAV_W - 12 && px < L.tx1 + 12) flipItem(RTL ? -1 : 1);
      else if (px > L.tx0 - 12 && px < L.tx0 + NAV_W + 12) flipItem(RTL ? 1 : -1);
      return;
    }
    const fy = H - MG - L.foot + 4;
    if (py > fy - 8) { if (py < fy + L.closeH + 10) closeItem(); return; }
    for (let i = 0; i < item.rows.length; i++) {
      const t = tileRect(L, i, item.rows.length);
      if (px >= t.x && px <= t.x + t.w && py >= t.y && py <= t.y + L.tileH) { explainRow(i); return; }
    }
  };
  const P = L.photo;
  const onPhoto = (px: number, py: number) => px >= P.x && px <= P.x + P.w && py >= P.y && py <= P.y + P.h;
  const hover = (e: ThreeEvent<PointerEvent>) => {
    if (!e.uv || inXR) return;
    document.body.style.cursor = photo && onPhoto(e.uv.x * CW, (1 - e.uv.y) * H) ? 'zoom-in' : '';
  };
  return (
    <group ref={g}>
      <mesh onClick={click} onPointerMove={hover} onPointerOut={() => { document.body.style.cursor = ''; }} renderOrder={2}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial ref={mat} map={tex} toneMapped={false} transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Header sign                                                         */
/* ------------------------------------------------------------------ */

const SIGN_RATIO = 0.21;
/** The stand's header sign, in the same style as the card header. */
function NamePlate({ name, seen, total, w }: { name: string; seen: number; total: number; w: number }) {
  const ch = Math.round(1024 * SIGN_RATIO);
  const tex = useCanvasTexture(1024, ch, (ctx, cw, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, INK.head1); g.addColorStop(1, INK.head0);
    ctx.fillStyle = g; ctx.fillRect(0, 0, cw, h);
    // Green bar at the start of the line; progress chip at the end (mirrored in English).
    const X = (x: number, wd = 0) => (RTL ? x : cw - x - wd);
    ctx.fillStyle = INK.green; ctx.fillRect(X(cw - 18, 8), 26, 8, h - 52);
    const all = seen >= total;
    // Progress, not position: one dot per item, filled for each item already opened (RTL: fills
    // from the right), plus a check mark once all are seen. No "x/n" number here, so it cannot be
    // confused with the card's "i من n" position counter.
    const DOT = 40;
    const chipW = total > 1 ? total * DOT + 40 + (all ? 56 : 0) : 100;
    if (total > 1 || all) {
      roundRect(ctx, X(24, chipW), h / 2 - 46, chipW, 92, 46, all ? INK.green : 'rgba(255,255,255,0.12)');
      if (total > 1) {
        const x0 = 24 + chipW - 20 - DOT / 2;
        for (let i = 0; i < total; i++) {
          const cx = X(x0 - i * DOT);
          ctx.beginPath(); ctx.arc(cx, h / 2, 13, 0, Math.PI * 2);
          if (i < seen) { ctx.fillStyle = all ? INK.onGreen : INK.green; ctx.fill(); }
          else { ctx.strokeStyle = '#dfe4e8'; ctx.lineWidth = 4; ctx.stroke(); }
        }
      }
      if (all) text(ctx, '✓', X(24 + (total > 1 ? 48 : chipW / 2)), h / 2 + 3, 56, { color: INK.onGreen, weight: 700, align: 'center' });
    }
    text(ctx, name, X(cw - 48), h / 2 + 2, 70, { color: '#fff', weight: 700, max: cw - chipW - 110 });
  }, [name, seen, total]);
  const h = w * SIGN_RATIO;
  return (
    <group>
      <RoundedBox args={[w + 0.03, h + 0.03, 0.025]} radius={0.008} smoothness={2} position={[0, 0, -0.0135]} material={F.alu} />
      <mesh>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Display furniture                                                    */
/* ------------------------------------------------------------------ */

type Furniture = 'board' | 'enclosure' | 'rack' | 'bench' | 'pegbench' | 'floor';
/** How each section is displayed, like a real training hall. */
const FURNITURE: Record<SectionId, Furniture> = {
  inverters: 'board', batteries: 'rack', panels: 'floor', dcProtection: 'enclosure',
  cables: 'bench', structure: 'bench', acProtection: 'enclosure', tools: 'pegbench',
};
/** Where the device sits, where the header sign goes (and its width), and the tap area. */
const MOUNT: Record<Furniture, { model: [number, number, number]; plate: [number, number, number]; plateW: number; hit: [number, number, number, number] }> = {
  board: { model: [0, 0.62, 0.02], plate: [0, 1.8, -0.07], plateW: 0.84, hit: [1.0, 1.7, 0.5, 0.85] },
  enclosure: { model: [0, 0.74, -0.02], plate: [0, 1.8, -0.07], plateW: 0.84, hit: [1.0, 1.7, 0.5, 0.85] },
  rack: { model: [0, 0.62, 0], plate: [0, 1.66, -0.23], plateW: 0.74, hit: [0.9, 1.3, 0.6, 0.65] },
  bench: { model: [0, 0.82, 0.02], plate: [0, 1.42, -0.28], plateW: 0.84, hit: [1.2, 1.0, 0.7, 0.8] },
  pegbench: { model: [0, 0.82, 0.06], plate: [0, 1.76, -0.29], plateW: 0.84, hit: [1.2, 1.0, 0.7, 0.8] },
  floor: { model: [0, 0, 0], plate: [0, 1.92, -0.62], plateW: 0.84, hit: [1.3, 1.8, 1.3, 0.9] },
};

const std = (color: string, roughness: number, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const F = {
  plinth: std('#2b3137', 0.55, 0.15),
  alu: std('#c4cad0', 0.32, 0.75),
  frame: std('#363e46', 0.5, 0.4),
  panel: std('#505a64', 0.85),
  boxIn: std('#e9ebed', 0.6),
  box: std('#d6dadd', 0.42),
  rail: std('#c3cad1', 0.3, 0.8),
  shelf: std('#9aa2aa', 0.42, 0.55),
  wood: std('#c29a6c', 0.58),
  woodEdge: std('#8d6844', 0.6),
  peg: std('#d8c6a3', 0.9),
  rubber: std('#1a1d20', 0.9),
  red: std('#c4261d', 0.5),
  yellow: std('#e8c12c', 0.5),
  steel: std('#c3cad1', 0.3, 0.8),
  smoke: new THREE.MeshStandardMaterial({ color: '#9fb3c2', roughness: 0.1, transparent: true, opacity: 0.22 }),
};

/** Low graphite plinth with an aluminium kick strip: the shared base of every display. */
function Plinth({ w, d, z = 0 }: { w: number; d: number; z?: number }) {
  return (
    <group position={[0, 0, z]}>
      <RoundedBox args={[w, 0.07, d]} radius={0.015} smoothness={2} position={[0, 0.035, 0]} material={F.plinth} />
      <mesh position={[0, 0.045, d / 2 + 0.001]} material={F.alu}><boxGeometry args={[w - 0.05, 0.012, 0.004]} /></mesh>
    </group>
  );
}

/** Pair of aluminium uprights that carry the header sign. */
function SignPosts({ x, z, y0, y1 }: { x: number; z: number; y0: number; y1: number }) {
  return (
    <>
      {[-x, x].map((px) => (
        <RoundedBox key={px} args={[0.04, y1 - y0, 0.04]} radius={0.008} smoothness={2} position={[px, (y0 + y1) / 2, z]} material={F.alu} />
      ))}
    </>
  );
}

/** Vertical training board on a plinth: devices are mounted on it as on a real wall. */
function Board() {
  return (
    <group>
      <Plinth w={1.06} d={0.5} z={-0.05} />
      <SignPosts x={0.47} z={-0.1} y0={0.07} y1={1.94} />
      <RoundedBox args={[0.9, 1.28, 0.03]} radius={0.008} smoothness={2} position={[0, 1.0, -0.1]} material={F.panel} />
      {/* aluminium trim above and below the board */}
      <mesh position={[0, 1.655, -0.1]} material={F.alu}><boxGeometry args={[0.9, 0.025, 0.036]} /></mesh>
      <mesh position={[0, 0.345, -0.1]} material={F.alu}><boxGeometry args={[0.9, 0.025, 0.036]} /></mesh>
      <mesh position={[0, 1.945, -0.1]} material={F.alu}><boxGeometry args={[0.98, 0.025, 0.05]} /></mesh>
      {/* cable trunking along the bottom of the board */}
      <RoundedBox args={[0.86, 0.06, 0.05]} radius={0.006} smoothness={2} position={[0, 0.42, -0.06]} material={F.box} />
    </group>
  );
}

/** Distribution enclosure on the board, door open, with a DIN rail inside. */
function Enclosure() {
  const w = 0.78, h = 0.7, d = 0.2, y = 1.02, z = -0.085 + d / 2;
  return (
    <group>
      <Board />
      <group position={[0, y, z]}>
        <mesh position={[0, 0, -d / 2 + 0.005]} material={F.boxIn}><boxGeometry args={[w, h, 0.01]} /></mesh>
        <mesh position={[0, h / 2, 0]} material={F.box}><boxGeometry args={[w, 0.02, d]} /></mesh>
        <mesh position={[0, -h / 2, 0]} material={F.box}><boxGeometry args={[w, 0.02, d]} /></mesh>
        <mesh position={[w / 2, 0, 0]} material={F.box}><boxGeometry args={[0.02, h, d]} /></mesh>
        <mesh position={[-w / 2, 0, 0]} material={F.box}><boxGeometry args={[0.02, h, d]} /></mesh>
        <mesh position={[0, -0.09, -d / 2 + 0.02]} material={F.rail}><boxGeometry args={[w - 0.06, 0.035, 0.01]} /></mesh>
        {/* smoked door, opened to the side */}
        <group position={[-w / 2, 0, d / 2]} rotation={[0, -1.9, 0]}>
          <mesh position={[w / 2, 0, 0]} material={F.smoke}><boxGeometry args={[w, h, 0.01]} /></mesh>
          <mesh position={[w / 2, 0, 0]} material={F.box}><boxGeometry args={[w, 0.03, 0.015]} /></mesh>
        </group>
      </group>
    </group>
  );
}

/** Two-shelf powder-coated battery rack on levelling feet. */
function Rack() {
  const w = 0.8, d = 0.5, hgt = 0.6;
  return (
    <group>
      {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([sx, sz]) => (
        <group key={`${sx}${sz}`} position={[(sx! * w) / 2, 0, (sz! * d) / 2]}>
          <RoundedBox args={[0.04, hgt - 0.02, 0.04]} radius={0.006} smoothness={2} position={[0, hgt / 2 + 0.01, 0]} material={F.frame} />
          <mesh position={[0, 0.01, 0]} material={F.rubber}><cylinderGeometry args={[0.03, 0.034, 0.02, 12]} /></mesh>
        </group>
      ))}
      {[0.1, hgt].map((y) => <RoundedBox key={y} args={[w + 0.04, 0.03, d + 0.04]} radius={0.006} smoothness={2} position={[0, y, 0]} material={F.shelf} />)}
      <SignPosts x={0.36} z={-0.23} y0={hgt} y1={1.79} />
    </group>
  );
}

function Bench({ peg }: { peg?: boolean }) {
  const w = 1.2, d = 0.62, top = 0.8;
  return (
    <group>
      <RoundedBox args={[w, 0.04, d]} radius={0.008} smoothness={2} position={[0, top - 0.02, 0]} material={F.wood} />
      <mesh position={[0, top - 0.055, d / 2 - 0.02]} material={F.woodEdge}><boxGeometry args={[w - 0.04, 0.03, 0.02]} /></mesh>
      {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([sx, sz]) => (
        <group key={`${sx}${sz}`} position={[(sx! * (w - 0.08)) / 2, 0, (sz! * (d - 0.08)) / 2]}>
          <RoundedBox args={[0.045, top - 0.06, 0.045]} radius={0.007} smoothness={2} position={[0, (top - 0.04) / 2 + 0.01, 0]} material={F.frame} />
          <mesh position={[0, 0.01, 0]} material={F.rubber}><cylinderGeometry args={[0.028, 0.032, 0.02, 12]} /></mesh>
        </group>
      ))}
      <RoundedBox args={[w - 0.1, 0.02, d - 0.1]} radius={0.005} smoothness={2} position={[0, 0.16, 0]} material={F.shelf} />
      {peg ? (
        <group position={[0, top + 0.42, -d / 2 + 0.02]}>
          <SignPosts x={w / 2 - 0.02} z={-0.005} y0={-0.42} y1={1.08} />
          <mesh material={F.peg}><boxGeometry args={[w - 0.08, 0.8, 0.02]} /></mesh>
          {Array.from({ length: 11 * 7 }, (_, i) => (
            <mesh key={i} position={[-0.5 + (i % 11) * 0.1, -0.3 + Math.floor(i / 11) * 0.1, 0.011]}><circleGeometry args={[0.008, 8]} /><meshBasicMaterial color="#7d6a52" /></mesh>
          ))}
          {/* hand tools hanging on the pegboard */}
          <group position={[0.38, 0.12, 0.03]} rotation={[0, 0, 0.15]}><mesh material={F.frame}><boxGeometry args={[0.03, 0.22, 0.02]} /></mesh></group>
          <group position={[0.46, 0.1, 0.03]} rotation={[0, 0, -0.1]}><mesh material={F.red}><cylinderGeometry args={[0.014, 0.014, 0.12, 10]} /></mesh><mesh position={[0, -0.12, 0]} material={F.steel}><cylinderGeometry args={[0.004, 0.004, 0.12, 6]} /></mesh></group>
          <group position={[-0.42, 0.1, 0.03]}><mesh material={F.yellow}><cylinderGeometry args={[0.014, 0.014, 0.12, 10]} /></mesh><mesh position={[0, -0.12, 0]} material={F.steel}><cylinderGeometry args={[0.004, 0.004, 0.12, 6]} /></mesh></group>
        </group>
      ) : (
        <SignPosts x={0.47} z={-d / 2 + 0.03} y0={top} y1={1.55} />
      )}
    </group>
  );
}

/** Low platform for the free-standing panel, with sign uprights behind it. */
function FloorDisplay() {
  return (
    <group>
      <Plinth w={1.5} d={1.2} />
      <SignPosts x={0.47} z={-0.62} y0={0.07} y1={2.05} />
    </group>
  );
}

function FurnitureFor({ kind }: { kind: Furniture }) {
  switch (kind) {
    case 'board': return <Board />;
    case 'enclosure': return <Enclosure />;
    case 'rack': return <Rack />;
    case 'bench': return <Bench />;
    case 'pegbench': return <Bench peg />;
    case 'floor': return <FloorDisplay />;
  }
}

/** One display per section. It shows the item open (or last viewed) there. */
function Stand({ section }: { section: Section }) {
  const selectedHere = useLab((s) => (s.selected && (section.items as string[]).includes(s.selected) ? s.selected : null));
  const shown = useLab((s) => s.shown[section.id]);
  const seen = useLab((s) => section.items.filter((id) => s.seen.includes(id)).length);
  const [hover, setHover] = useState(false);
  const current = ITEMS.find((i) => i.id === (selectedHere ?? shown ?? section.items[0]))!;
  const view = ZONES[section.zone].view;
  const rotY = Math.atan2(view[0] - section.pos[0], view[1] - section.pos[1]);
  const furn = FURNITURE[section.id];
  const mt = MOUNT[furn];
  const onFloor = furn === 'floor';
  const glow = !!selectedHere || hover;
  const pick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (wasDrag()) return;
    if (selectedHere) closeItem(); else selectItem(current.id);
  };
  const [hw, hh, hd, hy] = mt.hit;
  return (
    <group position={[section.pos[0], 0, section.pos[1]]} rotation={[0, rotY, 0]}>
      <group
        onClick={pick}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { setHover(false); document.body.style.cursor = ''; }}
      >
        <FurnitureFor kind={furn} />
        <group position={mt.model}>
          <ItemModel kind={current.kind} />
        </group>
        {/* generous invisible hit area so small parts are easy to tap */}
        <mesh position={[0, hy, 0]} visible={false}><boxGeometry args={[hw, hh, hd]} /></mesh>
      </group>
      {/* selection: a green outline on the floor */}
      <mesh position={[0, 0.006, onFloor ? 0 : 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
        {onFloor ? <ringGeometry args={[0.95, 1.0, 48]} /> : <ringGeometry args={[0.72, 0.76, 4, 1, Math.PI / 4]} />}
        <meshBasicMaterial color={glow ? '#78d23b' : '#8d949b'} transparent opacity={glow ? 0.95 : 0.35} />
      </mesh>
      <group position={mt.plate}>
        <NamePlate name={section.items.length > 1 ? section.name : current.name} seen={seen} total={section.items.length} w={mt.plateW} />
      </group>
      {/* soft contact shadow */}
      <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[onFloor ? 0.9 : 0.62, 32]} /><meshBasicMaterial color="#000" transparent opacity={0.1} depthWrite={false} /></mesh>
    </group>
  );
}

export function Stands() {
  const selected = useLab((s) => s.selected);
  const item = selected ? ITEMS.find((i) => i.id === selected) : undefined;
  const sec = item ? sectionOf(item.id) : undefined;
  return (
    <>
      {SECTIONS.map((s) => <Stand key={s.id} section={s} />)}
      {/* keyed by section: paging inside a section keeps the card in place */}
      {item && sec && <SpecCard key={sec.id} item={item} sec={sec} />}
    </>
  );
}

/** Large zone names printed on the floor, like a real training hall. */
export function ZoneSigns() {
  return (
    <>
      {Object.entries(ZONES).map(([id, z]) => <ZoneSign key={id} name={z.name} pos={z.pos} rot={z.facing} />)}
    </>
  );
}

function ZoneSign({ name, pos, rot }: { name: string; pos: [number, number]; rot: number }) {
  const tex = useCanvasTexture(1024, 160, (ctx, w, h) => {
    const lines = wrap(ctx, name, 64, w - 40, 600);
    lines.slice(0, 1).forEach((l) => text(ctx, l, w / 2, h / 2, 64, { color: '#5f676f', weight: 600, align: 'center' }));
  }, [name]);
  const off = rot === 0 ? [0, 1.7] : rot > 0 ? [1.3, 0] : [-1.3, 0];
  return (
    <mesh position={[pos[0] + off[0]!, 0.006, pos[1] + off[1]!]} rotation={[-Math.PI / 2, 0, rot]}>
      <planeGeometry args={[3.2, 0.5]} />
      <meshBasicMaterial map={tex} transparent toneMapped={false} depthWrite={false} />
    </mesh>
  );
}

