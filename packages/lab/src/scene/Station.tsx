import { RoundedBox } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MIN_ITEMS } from '../data/items';
import { SCENARIOS } from '../data/scenarios';
import { C, fill as fillText } from '../content';
import { currentResult, isStationOpen, nudge, openStationPanel, pickScenario, resetDefaults, resetInverter, tick, useLab } from '../store';
import { END, measure, RTL, mx as mirrorX, roundRect, text, useCanvasTexture, wrap } from './canvasText';
import { wasDrag } from './input';
import { Inverter3D } from './Inverter3D';
import { LiveReadings } from './LiveReadings';
import { DcBreakerReal } from './real/DcBreakerReal';
import { BatteryReal } from './real/BatteryReal';
import { DinRail } from './real/AtsReal';

/**
 * Inverter programming station on the back wall (z = -6), laid out like a real solar training board:
 * a powder-coated steel mounting panel carries the PV/DC isolator box, the hybrid inverter, the AC
 * distribution box, the battery and the live-readings monitor on an even grid. Every cable runs in
 * slotted PVC trunking (with lids) and leaves it in short, straight, parallel drops with proper bend
 * radii into the device glands. IEC colours: DC + red, DC − black, AC L brown, N blue, PE green/yellow.
 * All static parts (board, trunking, cables, glands, ties) are merged: one draw call per material.
 */
const WALL_Z = -5.97;
/** Front face of the mounting panel. */
const BZ = WALL_Z + 0.04;

/* ---------- board grid (world metres) ---------- */
const BOARD = { x0: -2.5, x1: 2.9, y0: 0.08, y1: 2.86 };
/** Left half: power devices between two vertical ducts. */
const DUCT = { w: 0.075, d: 0.07, xl: -2.33, xr: -0.15, yb: 0.96, top: BOARD.y1 - 0.02 };
const DUCT_TOP = DUCT.yb + DUCT.w / 2; // top wall of the bottom duct
const DUCT_BOT = DUCT.yb - DUCT.w / 2;
/** Depth where cables run inside the trunking. */
const ZD = BZ + 0.04;
const MID = (DUCT.xl + DUCT.xr) / 2; // -1.24, centre column
const COL = { dc: MID - 0.62, inv: MID, ac: MID + 0.62 };
const DEV_Y = 1.22; // common bottom line of the three wall devices
const INV_S = 1.3; // inverter scale (a 5–8 kW class unit is ~0.40 × 0.60 m)
const INV_Y = DEV_Y + 0.23 * INV_S; // inverter body centre
/** Emergency-stop box centre height (under the small trunking). */
const ESTOP_Y = 2.0;
/** Live-readings monitor centre height (screen centre ~2.3 m, above the inverter). */
const MON_Y = 2.3;
const DCBOX = { w: 0.28, h: 0.36, d: 0.12 };
const ACBOX = { w: 0.32, h: 0.38, d: 0.12 };
const BATT_Y = 0.12;
/** DIN rail front, measured from the enclosure children origin (54 mm behind the cover). */
const RAIL_Z = -0.013;
/** Right half: the programming console. */
const CON_X = 1.4;

/* ---------- materials (shared, created once) ---------- */
const std = (color: string, roughness = 0.5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const MAT = {
  panel: std('#8f969c', 0.62, 0.35), // telegrey powder-coated steel
  trim: std('#c3c8cc', 0.35, 0.8), // aluminium edge trim
  duct: std('#d3d5d1', 0.55), // light grey PVC
  encl: std('#dcdedb', 0.45, 0.1), // RAL 7035 enclosure
  enclDark: std('#2a2d30', 0.7),
  bolt: std('#b9bec4', 0.3, 0.9),
  red: std('#b8231b', 0.42),
  black: std('#17181a', 0.45),
  brown: std('#6b4226', 0.48),
  blue: std('#1f5fbf', 0.45),
  grey: std('#8a8f94', 0.5),
  white: std('#f2f2ef', 0.5),
  copper: std('#c07a43', 0.32, 0.85),
  insul: std('#c8a23a', 0.5), // amber insulators
  // 12/12/2026 (user): the earth bar must never be exposed — solid cover; a tap opens it for a few seconds to see inside.
  cover: std('#e4e5e1', 0.5),
  mcb: std('#f1f1ee', 0.4),
  toggle: std('#202225', 0.4),
  bezel: std('#2b3035', 0.45, 0.4),
  plate: std('#4a5158', 0.55, 0.4),
  conduit: std('#c9cbc8', 0.5),
  mat: std('#2a2c2f', 0.92),
  matEdge: std('#e3b51e', 0.6),
};

/* ---------- geometry helpers ---------- */
type V3 = [number, number, number];
const v = (p: V3) => new THREE.Vector3(...p);

/** Collects simple shapes, returns one merged geometry. */
class Merge {
  parts: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, p: V3, r: V3 = [0, 0, 0]) {
    g.rotateX(r[0]); g.rotateY(r[1]); g.rotateZ(r[2]);
    g.translate(...p);
    this.parts.push(g.index ? g.toNonIndexed() : g);
    return this;
  }
  box(w: number, h: number, d: number, p: V3) { return this.add(new THREE.BoxGeometry(w, h, d), p); }
  /** Cylinder whose axis is Y unless rotated. */
  cyl(r: number, h: number, p: V3, seg = 8, rot: V3 = [0, 0, 0]) { return this.add(new THREE.CylinderGeometry(r, r, h, seg), p, rot); }
  done() {
    const g = this.parts.length ? mergeGeometries(this.parts) : new THREE.BufferGeometry();
    this.parts.forEach((x) => x.dispose());
    return g;
  }
}

/** Polyline with rounded corners (bend radius r), as a smooth curve. */
function bentPath(pts: V3[], r: number) {
  const path = new THREE.CurvePath<THREE.Vector3>();
  let prev = v(pts[0]!);
  for (let i = 1; i < pts.length - 1; i++) {
    const a = v(pts[i - 1]!), c = v(pts[i]!), b = v(pts[i + 1]!);
    const da = c.clone().sub(a), db = b.clone().sub(c);
    const rr = Math.min(r, da.length() * (i === 1 ? 0.9 : 0.5), db.length() * (i === pts.length - 2 ? 0.9 : 0.5));
    const p1 = c.clone().addScaledVector(da.normalize(), -rr);
    const p2 = c.clone().addScaledVector(db.normalize(), rr);
    if (prev.distanceTo(p1) > 1e-4) path.add(new THREE.LineCurve3(prev, p1));
    path.add(new THREE.QuadraticBezierCurve3(p1, c, p2));
    prev = p2;
  }
  path.add(new THREE.LineCurve3(prev, v(pts[pts.length - 1]!)));
  return path;
}

type Colour = 'red' | 'black' | 'brown' | 'blue' | 'pe' | 'grey';
interface Cable { c: Colour; r: number; pts: V3[]; label?: number }

/** Inverter3D local (mm, body centred) → world. */
const inv = (x: number, y: number, z: number): V3 => [COL.inv + (x / 1000) * INV_S, INV_Y + (y / 1000) * INV_S, BZ + (z / 1000) * INV_S];

/**
 * One drop from a device gland down into the bottom trunking: straight down, a neat bend back
 * toward the panel at a shared height (so neighbouring cables stay parallel), then into the duct.
 */
function drop(x: number, yTop: number, zTop: number): V3[] {
  if (Math.abs(zTop - ZD) < 0.004) return [[x, yTop, zTop], [x, DUCT_TOP - 0.03, ZD]];
  // turn back toward the panel right under the device (tucked out of sight), then one straight drop
  return [[x, yTop, zTop], [x, yTop - 0.018, zTop], [x, yTop - 0.03, ZD], [x, DUCT_TOP - 0.03, ZD]];
}

/** All the visible cable runs of the board (the rest is hidden inside the trunking). */
function cableRuns(): Cable[] {
  const out: Cable[] = [];
  const glandTip = DEV_Y - 0.03; // tip of a box gland
  // PV/DC isolator box: PV in (from the left duct, via the bottom duct) and PV out to the inverter.
  ([[-0.09, 'red'], [-0.05, 'black'], [0.05, 'red'], [0.09, 'black']] as const).forEach(([dx, c]) =>
    out.push({ c, r: 0.0042, pts: drop(COL.dc + dx, glandTip, ZD), label: 1 }));
  // Inverter: PV string 1 (MC4), battery (+/−), AC out (L, N, PE), communication.
  const it = (x: number, z: number, yb: number) => { const p = inv(x, yb, z); return drop(p[0], p[1], p[2]); };
  out.push({ c: 'red', r: 0.0042, pts: it(-143, 165, -262), label: 1 });
  out.push({ c: 'black', r: 0.0042, pts: it(-131, 165, -262), label: 1 });
  out.push({ c: 'grey', r: 0.0026, pts: it(-64, 160, -246) });
  out.push({ c: 'red', r: 0.0055, pts: it(-26, 190, -246), label: 1 });
  out.push({ c: 'black', r: 0.0055, pts: it(23, 190, -246), label: 1 });
  out.push({ c: 'brown', r: 0.0045, pts: it(63, 170, -246), label: 1 });
  out.push({ c: 'blue', r: 0.0045, pts: it(97, 150, -246), label: 1 });
  out.push({ c: 'pe', r: 0.0045, pts: it(128, 185, -246), label: 1 });
  // AC distribution box: from the inverter (L, N, PE) and out to the loads (L, N, PE).
  ([[-0.11, 'brown'], [-0.075, 'blue'], [-0.04, 'pe'], [0.04, 'brown'], [0.075, 'blue'], [0.11, 'pe']] as const).forEach(([dx, c]) =>
    out.push({ c, r: 0.0045, pts: drop(COL.ac + dx, glandTip, ZD), label: 1 }));
  // Battery (terminals on its left side): out sideways, up into the bottom of the duct.
  const bx = COL.inv - 0.3 - 0.026; // plug end
  const bz = BZ + 0.054;
  out.push({ c: 'black', r: 0.0055, pts: [[bx, BATT_Y + 0.676, bz], [COL.inv - 0.385, BATT_Y + 0.676, bz], [COL.inv - 0.385, DUCT_BOT + 0.03, ZD]] });
  out.push({ c: 'red', r: 0.0055, pts: [[bx, BATT_Y + 0.605, bz], [COL.inv - 0.415, BATT_Y + 0.605, bz], [COL.inv - 0.415, DUCT_BOT + 0.03, ZD]] });
  // Emergency-stop control cable up into the small trunking.
  out.push({ c: 'grey', r: 0.0028, pts: [[COL.ac, ESTOP_Y + 0.06, BZ + 0.03], [COL.ac, MON_Y - 0.17, BZ + 0.012]] });
  // Protective earth: two green/yellow conductors from the duct down to the earth bar.
  [-0.054, 0.054].forEach((dx) => out.push({ c: 'pe', r: 0.0045, pts: [[COL.ac + dx, DUCT_BOT + 0.03, ZD], [COL.ac + dx, 0.728, ZD]] }));
  return out;
}

/** Green with a lengthwise yellow stripe, like real PE insulation (pattern runs around the tube). */
function usePeMaterial() {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 4; c.height = 64;
    const g = c.getContext('2d')!;
    g.fillStyle = '#1f8a3c'; g.fillRect(0, 0, 4, 64);
    g.fillStyle = '#e2c22a'; g.fillRect(0, 6, 4, 18); g.fillRect(0, 38, 4, 12);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 });
  }, []);
}

/** Slot pattern for the trunking side walls (tiled along the duct). */
function useSlotMaterial() {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 32; c.height = 32;
    const g = c.getContext('2d')!;
    g.fillStyle = '#d3d5d1'; g.fillRect(0, 0, 32, 32);
    g.fillStyle = '#7d8185'; g.fillRect(13, 0, 6, 22);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 });
  }, []);
}

/** Wall box whose ±Y faces get the slot texture tiled every 25 mm along X. */
function slotWall(len: number, h: number, d: number) {
  const g = new THREE.BoxGeometry(len, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (len / 0.025));
  return g;
}

/** Board, trunking, conduits, cables, glands, ties and labels: merged static geometry. */
function Wiring() {
  const [ebOpen, setEbOpen] = useState(false);
  useEffect(() => { if (!ebOpen) return; const t = setTimeout(() => setEbOpen(false), 6000); return () => clearTimeout(t); }, [ebOpen]);
  const pe = usePeMaterial();
  const slot = useSlotMaterial();
  const geo = useMemo(() => {
    const panel = new Merge(), trim = new Merge(), duct = new Merge(), walls = new Merge(), bolts = new Merge();
    const black = new Merge(), white = new Merge(), conduit = new Merge();
    const { x0, x1, y0, y1 } = BOARD;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    // mounting panel on stand-offs, aluminium edge trim, fixing bolts
    panel.box(x1 - x0, y1 - y0, 0.02, [cx, cy, BZ - 0.01]);
    trim.box(x1 - x0 + 0.03, 0.03, 0.03, [cx, y1, BZ - 0.01]).box(x1 - x0 + 0.03, 0.03, 0.03, [cx, y0, BZ - 0.01]);
    trim.box(0.03, y1 - y0, 0.03, [x0, cy, BZ - 0.01]).box(0.03, y1 - y0, 0.03, [x1, cy, BZ - 0.01]);
    for (const bx of [x0 + 0.06, cx, x1 - 0.06]) for (const by of [y0 + 0.06, y1 - 0.06]) bolts.cyl(0.009, 0.006, [bx, by, BZ + 0.003], 6, [Math.PI / 2, 0, 0]);

    // slotted trunking: back + slotted walls + lid, each run built along X then turned
    const run = (len: number, p: V3, vertical: boolean) => {
      const r: V3 = vertical ? [0, 0, Math.PI / 2] : [0, 0, 0];
      const t = 0.003;
      duct.add(new THREE.BoxGeometry(len, DUCT.w, t), [0, 0, 0], r);
      duct.parts[duct.parts.length - 1]!.translate(p[0], p[1], BZ + t / 2);
      for (const s of [-1, 1]) {
        const off = s * (DUCT.w / 2 - t / 2);
        walls.add(slotWall(len, t, DUCT.d - 0.012), vertical ? [-off, 0, 0] : [0, off, 0], r);
        walls.parts[walls.parts.length - 1]!.translate(p[0], p[1], BZ + (DUCT.d - 0.012) / 2);
      }
      duct.add(new THREE.BoxGeometry(len, DUCT.w + 0.006, 0.012), [0, 0, 0], r);
      duct.parts[duct.parts.length - 1]!.translate(p[0], p[1], BZ + DUCT.d - 0.006);
    };
    const vLen = DUCT.top - DUCT_BOT;
    run(DUCT.xr - DUCT.xl + DUCT.w, [MID, DUCT.yb, 0], false);
    run(vLen - DUCT.w, [DUCT.xl, DUCT_TOP + (vLen - DUCT.w) / 2, 0], true);
    run(vLen - DUCT.w, [DUCT.xr, DUCT_TOP + (vLen - DUCT.w) / 2, 0], true);
    // small trunking from the monitor to the right duct (communication cable)
    const mR = MID + 0.62 * 0.61, mY = MON_Y;
    duct.box(DUCT.xr - DUCT.w / 2 - mR, 0.03, 0.025, [(mR + DUCT.xr - DUCT.w / 2) / 2, mY - 0.16, BZ + 0.0125]);
    // round conduits from the duct tops up to the ceiling (PV from the roof, AC out to the house)
    for (const x of [DUCT.xl, DUCT.xr]) {
      conduit.cyl(0.02, 3.6 - DUCT.top, [x, (3.6 + DUCT.top) / 2, BZ + 0.035], 12);
      conduit.box(0.06, 0.05, 0.05, [x, DUCT.top + 0.015, BZ + 0.035]); // adaptor
      for (const y of [3.05, 3.45]) conduit.box(0.052, 0.016, 0.07, [x, y, WALL_Z + 0.04]); // saddles
    }

    // cables, grouped by colour
    const byCol: Record<Colour, Merge> = { red: new Merge(), black: new Merge(), brown: new Merge(), blue: new Merge(), pe: new Merge(), grey: new Merge() };
    for (const c of cableRuns()) {
      const path = bentPath(c.pts, c.pts.length > 3 ? 0.014 : 0.03);
      const segs = Math.max(6, Math.ceil(path.getLength() / 0.012));
      byCol[c.c].add(new THREE.TubeGeometry(path, segs, c.r, 6, false), [0, 0, 0]);
      // white ferrule marker just above the duct
      if (c.label) {
        const end = c.pts[c.pts.length - 1]!;
        white.cyl(c.r * 1.45, 0.014, [end[0], DUCT_TOP + 0.022, ZD], 8);
      }
    }
    // battery plugs on the side terminals + cable saddles holding the battery cables
    for (const [y, col] of [[BATT_Y + 0.676, 'black'], [BATT_Y + 0.605, 'red']] as const)
      byCol[col].cyl(0.011, 0.03, [COL.inv - 0.3 - 0.012, y, BZ + 0.054], 10, [0, 0, Math.PI / 2]);
    white.box(0.06, 0.008, 0.02, [COL.inv - 0.4, 0.84, BZ + 0.054]);

    // box cable glands (hex nut + dome)
    for (const [x0g, list] of [[COL.dc, [-0.09, -0.05, 0.05, 0.09]], [COL.ac, [-0.11, -0.075, -0.04, 0.04, 0.075, 0.11]]] as const)
      for (const dx of list) {
        black.cyl(0.011, 0.006, [x0g + dx, DEV_Y - 0.003, ZD], 6);
        black.cyl(0.0075, 0.022, [x0g + dx, DEV_Y - 0.017, ZD], 10);
      }
    // earth bar: copper on two insulators
    const eb = new Merge();
    eb.box(0.22, 0.02, 0.008, [COL.ac, 0.72, BZ + 0.045]);
    for (let i = 0; i < 6; i++) bolts.cyl(0.0045, 0.006, [COL.ac - 0.09 + i * 0.036, 0.72, BZ + 0.05], 6, [Math.PI / 2, 0, 0]);
    const ins = new Merge();
    for (const s of [-1, 1]) ins.cyl(0.012, 0.04, [COL.ac + s * 0.125, 0.72, BZ + 0.02], 10, [Math.PI / 2, 0, 0]);
    // closed earth-bar enclosure: grey back box (walls) + solid screwed cover, cable entry on top
    const ebox = new Merge(), ecov = new Merge();
    const EW = 0.32, EH = 0.13, ED = 0.075, EY = 0.72, EZ = BZ + 0.004;
    ebox.box(EW, EH, 0.004, [COL.ac, EY, EZ + 0.002])
      .box(EW, 0.006, ED, [COL.ac, EY + EH / 2, EZ + ED / 2]).box(EW, 0.006, ED, [COL.ac, EY - EH / 2, EZ + ED / 2])
      .box(0.006, EH, ED, [COL.ac - EW / 2, EY, EZ + ED / 2]).box(0.006, EH, ED, [COL.ac + EW / 2, EY, EZ + ED / 2]);
    for (const dx of [-0.054, 0.054]) ebox.cyl(0.009, 0.012, [COL.ac + dx, EY + EH / 2 + 0.005, ZD], 10);
    for (const [sx, sy] of [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const) bolts.cyl(0.004, 0.004, [COL.ac + sx * (EW / 2 - 0.014), EY + sy * (EH / 2 - 0.014), EZ + ED + 0.003], 8, [Math.PI / 2, 0, 0]);
    ecov.box(EW - 0.004, EH - 0.004, 0.003, [COL.ac, EY, EZ + ED + 0.0015]);
    // insulating rubber mat on the floor, with a yellow edge
    const mat = new Merge(), edge = new Merge();
    mat.box(5.2, 0.008, 1.5, [cx, 0.004, -5.15]);
    edge.box(5.2, 0.009, 0.05, [cx, 0.0045, -4.4]).box(0.05, 0.009, 1.5, [cx - 2.6, 0.0045, -5.15]).box(0.05, 0.009, 1.5, [cx + 2.6, 0.0045, -5.15]);

    return {
      panel: panel.done(), trim: trim.done(), duct: duct.done(), walls: walls.done(), bolts: bolts.done(),
      black: black.done(), white: white.done(), conduit: conduit.done(), eb: eb.done(), ins: ins.done(), ebox: ebox.done(), ecov: ecov.done(), mat: mat.done(), edge: edge.done(),
      cab: Object.fromEntries(Object.entries(byCol).map(([k, m]) => [k, m.done()])) as Record<Colour, THREE.BufferGeometry>,
    };
  }, []);
  useEffect(() => () => {
    Object.values(geo).forEach((g) => { if (g instanceof THREE.BufferGeometry) g.dispose(); });
    Object.values(geo.cab).forEach((g) => g.dispose());
  }, [geo]);
  const cabMat: Record<Colour, THREE.Material> = { red: MAT.red, black: MAT.black, brown: MAT.brown, blue: MAT.blue, pe, grey: MAT.grey };
  return (
    <group>
      <mesh geometry={geo.panel} material={MAT.panel} />
      <mesh geometry={geo.trim} material={MAT.trim} />
      <mesh geometry={geo.bolts} material={MAT.bolt} />
      <mesh geometry={geo.duct} material={MAT.duct} />
      <mesh geometry={geo.walls} material={slot} />
      <mesh geometry={geo.conduit} material={MAT.conduit} />
      {(Object.keys(geo.cab) as Colour[]).map((k) => <mesh key={k} geometry={geo.cab[k]} material={cabMat[k]} />)}
      <mesh geometry={geo.white} material={MAT.white} />
      <mesh geometry={geo.black} material={MAT.black} />
      <mesh geometry={geo.eb} material={MAT.copper} />
      <mesh geometry={geo.ins} material={MAT.insul} />
      <mesh geometry={geo.ebox} material={MAT.duct} />
      <mesh geometry={geo.ecov} material={MAT.cover} visible={!ebOpen}
        onClick={(e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (!wasDrag()) setEbOpen(true); }}
        onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')} />
      <mesh geometry={geo.mat} material={MAT.mat} />
      <mesh geometry={geo.edge} material={MAT.matEdge} />
    </group>
  );
}

/* ---------- labels: one small canvas atlas (4 × 4 cells of 256 × 96) ---------- */
const AT = { w: 1024, h: 384, cw: 256, ch: 96 };
const LT = C.scene.labels;
/** Atlas cells; the index is what <Label i> and <Enclosure label/warn> refer to. Words: content/<lang>/scene.ts. */
const LABELS = [
  { warn: true, t: LT.dcDanger },
  { warn: true, t: LT.acDanger },
  { t: LT.dcIsolator },
  { t: LT.acBoard },
  { t: LT.earthBar, pe: true },
  { t: LT.fromPv },
  { t: LT.toLoads },
  { warn: true, t: LT.noShort },
  { t: LT.battery },
  { t: LT.inverter },
  { t: LT.eStop, stop: true },
];
/**
 * English labels are longer than the Arabic ones: rather than squeeze a line sideways, shrink it a
 * little, then split it over two lines (a number stays with its unit: "230 V").
 * Arabic keeps its one 30 px line, drawn exactly as before.
 */
function labelLine(ctx: CanvasRenderingContext2D, t: string, x: number, cy: number, max: number, color: string, align: CanvasTextAlign) {
  if (RTL || measure(ctx, t, 30, 700) <= max) { text(ctx, t, x, cy, 30, { color, weight: 700, align, max }); return; }
  for (const size of [28, 26]) if (measure(ctx, t, size, 700) <= max) { text(ctx, t, x, cy, size, { color, weight: 700, align }); return; }
  const words = t.split(' ').reduce<string[]>((acc, w) => {
    if (acc.length && /^(V|A|kW|Hz|mA|Ah)$/.test(w)) acc[acc.length - 1] += ` ${w}`; else acc.push(w);
    return acc;
  }, []);
  for (let size = 26; size >= 16; size -= 2) {
    const lines: string[] = [];
    for (const w of words) {
      const last = lines[lines.length - 1];
      if (last && measure(ctx, `${last} ${w}`, size, 700) <= max) lines[lines.length - 1] = `${last} ${w}`; else lines.push(w);
    }
    if ((lines.length <= 2 && lines.every((l) => measure(ctx, l, size, 700) <= max)) || size === 16) {
      const shown = lines.slice(0, 2);
      shown.forEach((l, k) => text(ctx, l, x, cy + (k - (shown.length - 1) / 2) * size * 1.08, size, { color, weight: 700, align, max }));
      return;
    }
  }
}
function useLabelAtlas() {
  return useCanvasTexture(AT.w, AT.h, (ctx) => {
    LABELS.forEach((l, i) => {
      const x = (i % 4) * AT.cw, y = Math.floor(i / 4) * AT.ch;
      const bg = l.warn ? '#f2c318' : l.pe ? '#1f8a3c' : l.stop ? '#c4261d' : '#f4f4f1';
      roundRect(ctx, x + 3, y + 3, AT.cw - 6, AT.ch - 6, 10, bg, '#1b1b1b');
      const ink = l.pe || l.stop ? '#fff' : '#161616';
      if (l.warn) {
        // warning triangle with an exclamation mark, at the start of the line (right in Arabic, left in English)
        const tx = RTL ? x + AT.cw - 46 : x + 46, ty = y + AT.ch / 2;
        ctx.fillStyle = '#161616';
        ctx.beginPath(); ctx.moveTo(tx, ty - 30); ctx.lineTo(tx + 32, ty + 26); ctx.lineTo(tx - 32, ty + 26); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#f2c318';
        ctx.beginPath(); ctx.moveTo(tx, ty - 18); ctx.lineTo(tx + 21, ty + 19); ctx.lineTo(tx - 21, ty + 19); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#161616'; ctx.fillRect(tx - 2.5, ty - 8, 5, 16); ctx.fillRect(tx - 2.5, ty + 11, 5, 5);
        labelLine(ctx, l.t, RTL ? x + AT.cw - 86 : x + 86, y + AT.ch / 2 + 2, AT.cw - 100, ink, RTL ? 'right' : 'left');
      } else labelLine(ctx, l.t, x + AT.cw / 2, y + AT.ch / 2 + 2, AT.cw - 24, ink, 'center');
    });
  }, []);
}

function Label({ tex, i, w, p }: { tex: THREE.Texture; i: number; w: number; p: V3 }) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, w * (AT.ch / AT.cw));
    const u0 = ((i % 4) * AT.cw) / AT.w, v1 = 1 - (Math.floor(i / 4) * AT.ch) / AT.h;
    const du = AT.cw / AT.w, dv = AT.ch / AT.h;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + uv.getX(k) * du, v1 - dv + uv.getY(k) * dv);
    return g;
  }, [i, w]);
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo} position={p}><meshStandardMaterial map={tex} roughness={0.6} /></mesh>;
}


/** Safety-steps plate (drawn in code, in the lab's language; numbers on the start side). */
function SafetyPlate({ p }: { p: V3 }) {
  const tex = useCanvasTexture(512, 420, (ctx, w, h) => {
    roundRect(ctx, 4, 4, w - 8, h - 8, 14, '#f6f6f3', '#1f6fb5');
    roundRect(ctx, 4, 4, w - 8, 70, 14, '#1f6fb5');
    text(ctx, C.scene.plate.title, w / 2, 40, 32, { color: '#fff', weight: 700, align: 'center' });
    C.scene.plate.steps.forEach((t, i) => {
      const y = 112 + i * 62;
      ctx.fillStyle = '#1f6fb5'; ctx.beginPath(); ctx.arc(mirrorX(w, w - 44), y, 18, 0, Math.PI * 2); ctx.fill();
      text(ctx, String(i + 1), mirrorX(w, w - 44), y + 2, 24, { color: '#fff', weight: 700, align: 'center' });
      text(ctx, t, mirrorX(w, w - 76), y + 2, 26, { color: '#161616', weight: 600, max: w - 100 });
    });
  }, []);
  return (
    <group position={p}>
      <mesh position={[0, 0, -0.002]} material={MAT.trim}><boxGeometry args={[0.36, 0.3, 0.004]} /></mesh>
      <mesh position={[0, 0, 0.0005]}><planeGeometry args={[0.34, 0.279]} /><meshStandardMaterial map={tex} roughness={0.7} /></mesh>
    </group>
  );
}

/** Emergency-stop station: yellow box, red mushroom head (decorative). */
function EStop({ p, tex }: { p: V3; tex: THREE.Texture }) {
  return (
    <group position={p}>
      <RoundedBox args={[0.11, 0.11, 0.08]} radius={0.008} smoothness={2} position={[0, 0, 0.04]} material={MAT.matEdge} />
      <mesh position={[0, 0, 0.088]} rotation={[Math.PI / 2, 0, 0]} material={MAT.black}><cylinderGeometry args={[0.022, 0.024, 0.016, 20]} /></mesh>
      <mesh position={[0, 0, 0.104]} rotation={[Math.PI / 2, 0, 0]} material={MAT.red}><cylinderGeometry args={[0.03, 0.028, 0.018, 24]} /></mesh>
      <Label tex={tex} i={10} w={0.16} p={[0, -0.09, 0.002]} />
    </group>
  );
}

/** A 1-pole (or wider) miniature breaker: body, shoulder through the cover slot, dark toggle. */
function Mcb({ x, poles = 1, test = false }: { x: number; poles?: number; test?: boolean }) {
  const w = 0.0178 * poles;
  return (
    <group position={[x, 0, 0]}>
      <mesh position={[0, 0, 0.029]} material={MAT.mcb}><boxGeometry args={[w - 0.0008, 0.085, 0.058]} /></mesh>
      <mesh position={[0, 0, 0.066]} material={MAT.mcb}><boxGeometry args={[w - 0.0012, 0.045, 0.016]} /></mesh>
      <mesh position={[0, 0.006, 0.077]} rotation={[-0.35, 0, 0]} material={MAT.toggle}><boxGeometry args={[Math.min(w * 0.7, 0.024), 0.02, 0.01]} /></mesh>
      {test && <mesh position={[w / 2 - 0.007, -0.015, 0.075]} material={MAT.blue}><boxGeometry args={[0.007, 0.007, 0.004]} /></mesh>}
    </group>
  );
}

/**
 * Wall enclosure (RAL 7035) with a front cover that has a breaker cut-out at mid height,
 * so the DIN-rail devices inside show through it like in a real distribution box.
 */
function Enclosure({ x, w, h, d, label, warn, tex, children }: { x: number; w: number; h: number; d: number; label: number; warn: number; tex: THREE.Texture; children: ReactNode }) {
  const slotW = w - 0.07, slotH = 0.05, slotY = h * 0.5;
  const zf = BZ + d;
  return (
    <group position={[x, DEV_Y, 0]}>
      {/* body shell, open front */}
      <RoundedBox args={[w, h, d - 0.006]} radius={0.008} smoothness={2} position={[0, h / 2, BZ + (d - 0.006) / 2]} material={MAT.encl} />
      {/* recess seen through the slot */}
      <mesh position={[0, slotY, zf - 0.004]} material={MAT.enclDark}><planeGeometry args={[slotW, slotH]} /></mesh>
      {/* front cover around the slot */}
      <mesh position={[0, (slotY + slotH / 2 + h) / 2, zf]} material={MAT.encl}><boxGeometry args={[w - 0.01, h - slotY - slotH / 2 - 0.005, 0.004]} /></mesh>
      <mesh position={[0, (slotY - slotH / 2) / 2, zf]} material={MAT.encl}><boxGeometry args={[w - 0.01, slotY - slotH / 2 - 0.005, 0.004]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * (slotW / 2 + (w - 0.01 - slotW) / 4), slotY, zf]} material={MAT.encl}><boxGeometry args={[(w - 0.01 - slotW) / 2, slotH, 0.004]} /></mesh>)}
      {/* cover screws */}
      {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sy]) => (
        <mesh key={`${sx}${sy}`} position={[sx! * (w / 2 - 0.02), h / 2 + sy! * (h / 2 - 0.02), zf + 0.002]} rotation={[Math.PI / 2, 0, 0]} material={MAT.bolt}><cylinderGeometry args={[0.006, 0.006, 0.003, 10]} /></mesh>
      ))}
      <group position={[0, slotY, zf - 0.054]}>{children}</group>
      <Label tex={tex} i={label} w={w - 0.06} p={[0, h - 0.05, zf + 0.0025]} />
      <Label tex={tex} i={warn} w={w - 0.08} p={[0, 0.06, zf + 0.0025]} />
    </group>
  );
}

/* ---------- live status shown on the inverter's own small screen ---------- */
function useInverterScreen(tripped: boolean, code: string, open: boolean) {
  return useCanvasTexture(480, 272, (ctx, w, h) => {
    ctx.fillStyle = '#050a0d'; ctx.fillRect(0, 0, w, h);
    if (!open) { text(ctx, '— — —', w / 2, h / 2, 48, { color: '#5d7480', weight: 700, align: 'center' }); return; }
    const col = tripped ? '#ff5a4f' : '#5cf28a';
    text(ctx, tripped ? C.scene.screen.trip : C.scene.screen.run, w / 2, 70, 64, { color: col, weight: 700, align: 'center' });
    text(ctx, tripped ? code : '230 V  ·  50 Hz', w / 2, 180, 46, { color: tripped ? col : '#bfe3ee', weight: 600, align: 'center', max: w - 30 });
  }, [tripped, code, open]);
}

function WallInverter() {
  const sim = useLab((s) => s.sim);
  const open = useLab(isStationOpen);
  const { r } = currentResult();
  const tripped = sim.trip && !r.soft;
  const screen = useInverterScreen(tripped, r.code ?? '', open);
  return (
    <group position={[COL.inv, INV_Y, BZ]} scale={INV_S}>
      <Inverter3D dcOn powered={open && !tripped} fault={tripped} screenTexture={screen} onPowerClick={open ? resetInverter : undefined} />
    </group>
  );
}

/* ---------- programming console (right half of the board) ---------- */
export function Button3D({ label, pos, w = 0.4, h = 0.15, on, onPress, disabled }: { label: string; pos: [number, number, number]; w?: number; h?: number; on?: boolean; disabled?: boolean; onPress: () => void }) {
  const tex = useCanvasTexture(512, Math.round((512 * h) / w), (ctx, cw, ch) => {
    roundRect(ctx, 3, 3, cw - 6, ch - 6, 22, disabled ? '#c9ced3' : on ? '#78d23b' : '#262626');
    const ink = on && !disabled ? '#1b2a0e' : '#fff';
    const lines = wrap(ctx, label, 40, cw - 40, 600);
    if (lines.length > 1) lines.slice(0, 2).forEach((l, i) => text(ctx, l, cw / 2, ch / 2 + (i - 0.5) * 44, 38, { color: ink, weight: 600, align: 'center' }));
    else text(ctx, label, cw / 2, ch / 2, 46, { color: ink, weight: 600, align: 'center' });
  }, [label, on, disabled]);
  const press = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (!wasDrag() && !disabled) onPress(); };
  return (
    <mesh position={pos} onClick={press} onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={tex} toneMapped={false} transparent />
    </mesh>
  );
}

const CON = { w: 2.4, y: 1.98 };
const CON_H = CON.w * (860 / 1400);

function Console() {
  const scenario = useLab((s) => s.scenario);
  const values = useLab((s) => s.values[s.scenario]);
  const sim = useLab((s) => s.sim);
  const answered = useLab((s) => Object.keys(s.quiz).length);
  const understood = useLab((s) => s.understood.length);
  const quizOpen = useLab((s) => s.quizOpen);
  const quizTotal = useLab((s) => s.quizSet.length);
  const stationOpen = useLab(isStationOpen);
  const open = stationOpen || answered === quizTotal;
  const lockText = understood < MIN_ITEMS
    ? fillText(C.ui.station.lockedItems, { n: MIN_ITEMS - understood })
    : quizOpen ? fillText(C.ui.station.lockedLeft, { n: quizTotal - answered }) : C.ui.station.lockedQuiz;
  const { sc, r } = currentResult();
  const mode = sim.trip ? 'trip' : r.delay != null ? 'warn' : 'ok';
  const tex = useCanvasTexture(1400, 860, (ctx, w, h) => {
    roundRect(ctx, 0, 0, w, h, 30, '#0b2433', '#071a26');
    if (!open) {
      text(ctx, C.ui.station.title, w / 2, h / 2 - 70, 64, { color: '#a6e87a', weight: 600, align: 'center' });
      text(ctx, lockText, w / 2, h / 2 + 30, 46, { color: '#ffcc00', align: 'center' });
      return;
    }
    const col = mode === 'trip' ? '#ff8c84' : mode === 'warn' ? '#ffcc00' : '#a6e87a';
    text(ctx, sc.title, mirrorX(w, w - 50), 60, 44, { color: '#cfe9f7', weight: 600 });
    text(ctx, sc.context, mirrorX(w, w - 50), 118, 30, { color: '#8fb4c9', max: w - 100 });
    const head = sim.trip ? (r.soft ? `⚠ ${r.code}` : fillText(C.ui.station.tripped, { code: r.code })) : r.delay != null ? fillText(C.ui.station.warning, { s: Math.max(0, r.delay - sim.acc).toFixed(1) }) : C.ui.station.ok;
    text(ctx, head, mirrorX(w, w - 50), 205, 62, { color: col, weight: 600, max: w - 100 });
    const [a, b, mx] = r.bar;
    roundRect(ctx, 50, 270, w - 100, 34, 17, 'rgba(166,232,122,.15)');
    const fill = Math.min(1, Math.max(0, a / mx));
    ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(RTL ? w - 50 - (w - 100) * fill : 50, 270, (w - 100) * fill, 34, 17); ctx.fill();
    const lx = mirrorX(w, w - 50 - (w - 100) * Math.min(1, b / mx));
    ctx.fillStyle = '#fff'; ctx.fillRect(lx - 3, 258, 6, 58);
    text(ctx, C.ui.station.limitLine, mirrorX(w, w - 50), 340, 26, { color: '#8fb4c9' });
    r.rows.forEach((row, i) => {
      const y = 400 + i * 62;
      ctx.fillStyle = 'rgba(166,232,122,.18)'; ctx.fillRect(50, y - 31, w - 100, 2);
      text(ctx, row[0], mirrorX(w, w - 50), y, 38, { color: '#cfe9f7' });
      text(ctx, row[1], mirrorX(w, 50), y, 40, { color: col, weight: 600, align: END });
    });
    sc.controls.forEach((c, i) => {
      const y = h - 70 - (sc.controls.length - 1 - i) * 56;
      text(ctx, `${c.label}: ${values?.[c.id] ?? c.def} ${c.unit}`, mirrorX(w, w - 50), y, 34, { color: '#7cc8f0', weight: 600 });
    });
  }, [scenario, JSON.stringify(values), sim.trip, sim.acc.toFixed(1), open, mode, lockText]);
  return (
    <group position={[CON_X, CON.y, BZ]}>
      {/* panel-PC style housing: powder-coated bezel on two wall brackets */}
      {[-0.7, 0.7].map((x) => <mesh key={x} position={[x, 0, 0.015]} material={MAT.trim}><boxGeometry args={[0.12, 0.5, 0.03]} /></mesh>)}
      <RoundedBox args={[CON.w + 0.1, CON_H + 0.1, 0.05]} radius={0.015} smoothness={2} position={[0, 0, 0.055]} material={MAT.bezel} />
      <mesh position={[0, 0, 0.0815]}>
        <planeGeometry args={[CON.w, CON_H]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Controls3D() {
  const scenario = useLab((s) => s.scenario);
  const done = useLab((s) => s.done);
  const open = useLab(isStationOpen);
  const sc = SCENARIOS.find((x) => x.id === scenario)!;
  const z = BZ + 0.026;
  return (
    <group>
      {/* steel control plate the buttons sit on */}
      <RoundedBox args={[2.78, 0.88, 0.02]} radius={0.01} smoothness={2} position={[CON_X, 0.73, BZ + 0.01]} material={MAT.plate} />
      {SCENARIOS.map((s, i) => (
        <Button3D key={s.id} label={`${i + 1}. ${s.title}${done.includes(s.id) ? ' ✓' : ''}`} pos={[CON_X + 1.1 - i * 0.55, 1.0, z]} w={0.5} h={0.2} on={s.id === scenario} disabled={!open} onPress={() => pickScenario(s.id)} />
      ))}
      {sc.controls.map((c, i) => (
        <group key={c.id} position={[0, 0.72 - i * 0.2, z]}>
          <Button3D label={`${c.label} +`} pos={[CON_X + 0.85, 0, 0]} w={0.9} h={0.16} disabled={!open} onPress={() => nudge(c.id, 1)} />
          <Button3D label={`${c.label} −`} pos={[CON_X - 0.1, 0, 0]} w={0.9} h={0.16} disabled={!open} onPress={() => nudge(c.id, -1)} />
        </group>
      ))}
      <Button3D label={C.ui.station.restartShort} pos={[CON_X - 0.97, 0.72, z]} w={0.62} h={0.16} disabled={!open} onPress={resetInverter} />
      <Button3D label={C.ui.station.defaults} pos={[CON_X - 0.97, 0.52, z]} w={0.62} h={0.16} disabled={!open} onPress={resetDefaults} />
    </group>
  );
}

function StationSign() {
  const tex = useCanvasTexture(1024, 140, (ctx, w, h) => {
    roundRect(ctx, 0, 0, w, h, 18, '#f7f7f4');
    text(ctx, C.ui.station.title, w / 2, h / 2 + 2, 74, { color: '#23272b', weight: 700, align: 'center' });
  }, []);
  return (
    <group position={[CON_X, 3.12, WALL_Z]}>
      <mesh position={[0, 0, 0.012]} material={MAT.bezel}><boxGeometry args={[2.24, 0.33, 0.02]} /></mesh>
      <mesh position={[0, 0, 0.0225]}><planeGeometry args={[2.2, 0.3]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
    </group>
  );
}

/** Drives the protection timer from the render loop (10 Hz). */
function Ticker() {
  const acc = useRef(0);
  useFrame((_, dt) => {
    acc.current += Math.min(dt, 0.2);
    if (acc.current >= 0.1) { tick(acc.current); acc.current = 0; }
  });
  return null;
}

export function Station() {
  const labels = useLabelAtlas();
  return (
    // Tapping anywhere on the board opens the programming panel.
    <group onClick={() => openStationPanel()}>
      <Wiring />
      <StationSign />

      {/* left half: power devices on a common bottom line, monitor above the inverter */}
      <Enclosure x={COL.dc} {...DCBOX} label={2} warn={0} tex={labels}>
        <group position={[0, 0, RAIL_Z]}><DinRail length={DCBOX.w - 0.06} /></group>
        <group position={[-0.045, -0.0425, RAIL_Z + 0.0375]}><DcBreakerReal /></group>
        <group position={[0.045, 0, RAIL_Z]}><Mcb x={-0.009} /><Mcb x={0.009} /></group>
      </Enclosure>
      <WallInverter />
      <Enclosure x={COL.ac} {...ACBOX} label={3} warn={1} tex={labels}>
        <group position={[0, 0, RAIL_Z]}>
          <DinRail length={ACBOX.w - 0.06} />
          <Mcb x={-0.07} poles={2} test />
          <Mcb x={-0.035} /><Mcb x={-0.0172} /><Mcb x={0.0006} />
          <Mcb x={0.05} poles={2} />
        </group>
      </Enclosure>
      <group position={[COL.inv, BATT_Y, BZ + 0.135]}><BatteryReal /></group>
      <Label tex={labels} i={7} w={0.2} p={[COL.ac, 0.42, BZ + 0.002]} />
      <Label tex={labels} i={8} w={0.2} p={[COL.ac, 0.5, BZ + 0.002]} />
      <Label tex={labels} i={4} w={0.16} p={[COL.ac, 0.615, BZ + 0.002]} />
      <Label tex={labels} i={5} w={0.22} p={[DUCT.xl + 0.16, 2.62, BZ + 0.002]} />
      <Label tex={labels} i={6} w={0.22} p={[DUCT.xr - 0.16, 2.62, BZ + 0.002]} />
      <SafetyPlate p={[COL.dc, 2.15, BZ + 0.004]} />
      <EStop p={[COL.ac, ESTOP_Y, BZ]} tex={labels} />
      <LiveReadings position={[MID, MON_Y, BZ + 0.056]} rotation={[0.06, 0, 0]} scale={0.61} />

      {/* right half: programming console */}
      <Console />
      <Controls3D />
      <Ticker />
    </group>
  );
}
