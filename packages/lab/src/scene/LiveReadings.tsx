import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { C, fill } from '../content';
import type { SimResult } from '../data/scenarios';
import { FREQ_BAND, SYS, VOLT_BAND, battVoltageCharging, battVoltageDischarging, evalS1, evalS2, evalS3, freqProtection, voltProtection } from '../sim';
import { currentResult, isStationOpen, useLab } from '../store';
import { END, FONT, RTL, mx, text, useCanvasTexture, useFontsReady } from './canvasText';

/**
 * Industrial live-readings monitor for the inverter programming station.
 * It only READS the scenario state; every number comes from the shared pure
 * maths in src/sim (the same functions data/scenarios.ts uses).
 * The screen is one canvas texture redrawn at most ~10 times a second and only
 * when a shown digit, trend or status changes, so it is cheap on phones and in VR.
 */

const L = C.live;
const CW = 1024, CH = 640;
/** Screen size in metres (same 1.6 aspect as the canvas). */
const SW = 1.1, SH = SW * (CH / CW);
const HIST = 48;

type Mode = 'ok' | 'warn' | 'trip' | 'clip' | 'locked';

interface Chan {
  key: string;
  label: string;
  unit: string;
  v: number;
  min: number;
  max: number;
  dec: number;
  /** Number of digit cells on the seven-segment field. */
  cells: number;
  /** Limit marks drawn on the bar (white ticks). */
  marks?: number[];
  bad?: boolean;
}

interface Reading { chans: Chan[]; mode: Mode; foot: string }

/** Read-only view of the active scenario as meter channels. */
function readings(id: string, v: Record<string, number>, sim: { acc: number; trip: boolean }, r: SimResult, open: boolean): Reading {
  const { trip, acc } = sim;
  const off = trip && !r.soft; // hard trip: the inverter output / relay is open
  const left = r.delay != null && !trip ? Math.max(0, r.delay - acc) : 0;
  const mode: Mode = !open ? 'locked' : trip ? (r.soft ? 'clip' : 'trip') : r.delay != null ? (r.soft ? 'clip' : 'warn') : 'ok';
  const ch = L.ch;
  let chans: Chan[] = [];
  switch (id) {
    case 's1': {
      const o = evalS1(v);
      const iOut = off ? 0 : o.i;
      chans = [
        { key: 'battI', label: ch.battI, unit: 'A', v: iOut, min: 0, max: 180, dec: 0, cells: 3, marks: [o.lim, SYS.bmsMaxA], bad: o.i > o.lim },
        { key: 'load', label: ch.load, unit: 'kW', v: off ? 0 : o.loadKW, min: 0, max: SYS.loadKW.max, dec: 1, cells: 3, marks: [SYS.invRatedKW], bad: o.loadRatio > 1 },
        { key: 'battV', label: ch.battV, unit: 'V', v: battVoltageDischarging(iOut), min: 40, max: 60, dec: 1, cells: 3 },
        { key: 'outF', label: ch.outF, unit: 'Hz', v: off ? 0 : 50, min: 0, max: 60, dec: 1, cells: 3 },
        { key: 'pv', label: ch.pv, unit: 'kW', v: 0, min: 0, max: 10, dec: 1, cells: 3 },
        { key: 'gridV', label: ch.gridV, unit: 'V', v: 0, min: 0, max: 300, dec: 0, cells: 3 },
      ];
      break;
    }
    case 's2': {
      const o = evalS2(v);
      const bad = o.fault != null;
      chans = [
        { key: 'pvOut', label: ch.pvOut, unit: 'kW', v: o.out, min: 0, max: 12, dec: 1, cells: 3, marks: [o.lim], bad },
        { key: 'pvAvail', label: ch.pvAvail, unit: 'kW', v: o.avail, min: 0, max: 12, dec: 1, cells: 3 },
        { key: 'clipped', label: ch.clipped, unit: 'kW', v: o.lost, min: 0, max: 12, dec: 1, cells: 3, bad },
        { key: 'irr', label: ch.irr, unit: 'W/m²', v: o.irr, min: 0, max: 1000, dec: 0, cells: 4 },
        { key: 'dayLoss', label: ch.dayLoss, unit: 'kWh', v: o.dayLossKWh, min: 0, max: 40, dec: 1, cells: 3, bad },
      ];
      break;
    }
    case 's3': {
      const o = evalS3(v);
      chans = [
        { key: 'gridI', label: ch.gridI, unit: 'A', v: off ? 0 : o.total, min: 0, max: 75, dec: 1, cells: 3, marks: [SYS.gridMaxA], bad: o.total > SYS.gridMaxA },
        { key: 'loadI', label: ch.loadI, unit: 'A', v: off ? 0 : o.load, min: 0, max: 50, dec: 0, cells: 3 },
        { key: 'chgAc', label: ch.chgAc, unit: 'A', v: off ? 0 : o.ac, min: 0, max: 45, dec: 1, cells: 3 },
        { key: 'chgDc', label: ch.chgDc, unit: 'A', v: off ? 0 : o.chg, min: 0, max: SYS.chargeSetting.max, dec: 0, cells: 3, marks: [SYS.invMaxChgA, SYS.bmsMaxA], bad: o.chgSet > SYS.invMaxChgA },
        { key: 'battV', label: ch.battV, unit: 'V', v: battVoltageCharging(off ? 0 : o.chg), min: 40, max: 60, dec: 1, cells: 3 },
        { key: 'gridV', label: ch.gridV, unit: 'V', v: SYS.gridV, min: 0, max: 300, dec: 0, cells: 3 },
      ];
      break;
    }
    case 's4': {
      const f = v.f ?? 50;
      const { lvl } = freqProtection(f);
      chans = [
        { key: 'freq', label: ch.freq, unit: 'Hz', v: f, min: 40, max: 55, dec: 1, cells: 3, marks: FREQ_BAND, bad: lvl > 0 },
        { key: 'timer', label: ch.timer, unit: 's', v: left, min: 0, max: 2, dec: 1, cells: 2, bad: left > 0 },
        { key: 'level', label: ch.level, unit: '', v: lvl, min: 0, max: 3, dec: 0, cells: 1, bad: lvl > 0 },
        { key: 'gridV', label: ch.gridV, unit: 'V', v: SYS.gridV, min: 0, max: 300, dec: 0, cells: 3 },
      ];
      break;
    }
    case 's5': {
      const u = v.u ?? 230;
      const { lvl } = voltProtection(u);
      chans = [
        { key: 'gridV', label: ch.gridV, unit: 'V', v: u, min: 150, max: 290, dec: 0, cells: 3, marks: VOLT_BAND, bad: lvl > 0 },
        { key: 'timer', label: ch.timer, unit: 's', v: left, min: 0, max: 2, dec: 1, cells: 2, bad: left > 0 },
        { key: 'level', label: ch.level, unit: '', v: lvl, min: 0, max: 2, dec: 0, cells: 1, bad: lvl > 0 },
        { key: 'freq', label: ch.freq, unit: 'Hz', v: 50, min: 0, max: 60, dec: 1, cells: 3 },
      ];
      break;
    }
  }
  const foot = !open ? '' : trip ? (r.soft ? r.code : `${r.code} · ${L.outputOff}`) : r.delay != null && !r.soft ? fill(L.timerNote, { s: left.toFixed(1) }) : '';
  return { chans, mode, foot };
}

/* ---------- seven-segment digits ---------- */
const SEGS: Record<string, string> = {
  '0': 'abcdef', '1': 'bc', '2': 'abdeg', '3': 'abcdg', '4': 'bcfg', '5': 'acdfg', '6': 'acdefg', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', '-': 'g', ' ': '',
};

function poly(ctx: CanvasRenderingContext2D, pts: number[]) {
  ctx.moveTo(pts[0]!, pts[1]!);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i]!, pts[i + 1]!);
  ctx.closePath();
}

/** One digit cell, top-left at (x, y), size w × h. */
function digit(ctx: CanvasRenderingContext2D, ch: string, dp: boolean, x: number, y: number, w: number, h: number, on: string, off: string) {
  const t = h * 0.11, g = t * 0.18, ht = t / 2;
  const xl = x + ht, xr = x + w - ht, yt = y + ht, ym = y + h / 2, yb = y + h - ht;
  const hs = (xa: number, xb: number, yc: number) => [xa, yc, xa + ht, yc - ht, xb - ht, yc - ht, xb, yc, xb - ht, yc + ht, xa + ht, yc + ht];
  const vs = (xc: number, ya: number, yb2: number) => [xc, ya, xc + ht, ya + ht, xc + ht, yb2 - ht, xc, yb2, xc - ht, yb2 - ht, xc - ht, ya + ht];
  const shape: Record<string, number[]> = {
    a: hs(xl + g, xr - g, yt), g: hs(xl + g, xr - g, ym), d: hs(xl + g, xr - g, yb),
    f: vs(xl, yt + g, ym - g), b: vs(xr, yt + g, ym - g), e: vs(xl, ym + g, yb - g), c: vs(xr, ym + g, yb - g),
  };
  const lit = SEGS[ch] ?? '';
  for (const pass of [false, true]) {
    ctx.beginPath();
    for (const s of 'abcdefg') if (lit.includes(s) === pass) poly(ctx, shape[s]!);
    ctx.fillStyle = pass ? on : off;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x + w + t * 0.9, yb, t * 0.62, 0, Math.PI * 2);
  ctx.fillStyle = dp ? on : off;
  ctx.fill();
}

/** Right-aligned seven-segment field with ghost (unlit) segments, like a real meter. */
function segField(ctx: CanvasRenderingContext2D, s: string, cells: number, xRight: number, y: number, h: number, on: string) {
  const parsed: { c: string; dp: boolean }[] = [];
  for (const c of s) { if (c === '.' && parsed.length) parsed[parsed.length - 1]!.dp = true; else parsed.push({ c, dp: false }); }
  while (parsed.length < cells) parsed.unshift({ c: ' ', dp: false });
  const w = h * 0.52, step = w + h * 0.2;
  ctx.save();
  // Slight italic slant, as on real LED/LCD segment displays.
  ctx.transform(1, 0, -0.08, 1, (y + h) * 0.08, 0);
  ctx.shadowColor = on;
  ctx.shadowBlur = h * 0.12;
  parsed.forEach((p, i) => digit(ctx, p.c, p.dp, xRight - (parsed.length - i) * step, y, w, h, on, 'rgba(120,150,140,0.07)'));
  ctx.restore();
  return parsed.length * step;
}

/* ---------- screen drawing ---------- */
const COL = { ok: '#5cf28a', bad: '#ff5a4f', warn: '#ffb02e', dim: '#7f9aa8', label: '#a9c3cf', grid: 'rgba(140,180,200,0.10)' };
const MODE_COL: Record<Mode, string> = { ok: COL.ok, warn: COL.warn, trip: COL.bad, clip: COL.warn, locked: COL.dim };
const MODE_TXT: Record<Mode, string> = { ok: L.ok, warn: L.warn, trip: L.trip, clip: L.clip, locked: L.locked };

const fmt = (c: Chan, v: number, open: boolean) => (open ? Math.max(0, v).toFixed(c.dec) : '-'.repeat(c.cells));

function drawScreen(ctx: CanvasRenderingContext2D, title: string, rd: Reading, shown: number[], hist: number[][], open: boolean) {
  const W = CW, H = CH;
  // LCD background: dark with a faint vertical gradient and scan grain.
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0b1418'); bg.addColorStop(1, '#060b0d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.018)';
  for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);

  // Header: title at the start of the line (right in Arabic, left in English), status chip at the end.
  const mc = MODE_COL[rd.mode];
  const chipX = RTL ? 22 : W - 322;
  text(ctx, `${L.title} · ${title}`, mx(W, W - 28), 40, 30, { color: COL.label, weight: 600, max: W - 360 });
  ctx.fillStyle = mc; ctx.globalAlpha = 0.16; ctx.beginPath(); ctx.roundRect(chipX, 14, 300, 52, 10); ctx.fill(); ctx.globalAlpha = 1;
  ctx.strokeStyle = mc; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(chipX, 14, 300, 52, 10); ctx.stroke();
  ctx.fillStyle = mc; ctx.beginPath(); ctx.arc(mx(W, 48), 40, 9, 0, Math.PI * 2); ctx.fill();
  text(ctx, MODE_TXT[rd.mode], mx(W, 300), 41, 28, { color: mc, weight: 600, max: 230 });
  ctx.fillStyle = COL.grid; ctx.fillRect(22, 80, W - 44, 2);

  // Meter tiles.
  const n = rd.chans.length;
  const cols = n <= 4 ? 2 : 3, rows = Math.ceil(n / cols);
  const pad = 22, gap = 14, top = 94, bottom = H - 58;
  const tw = (W - pad * 2 - gap * (cols - 1)) / cols, th = (bottom - top - gap * (rows - 1)) / rows;
  rd.chans.forEach((c, i) => {
    // Tile order follows the reading direction (right to left in Arabic, left to right in English).
    const col = i % cols, row = Math.floor(i / cols);
    const x = RTL ? W - pad - (col + 1) * tw - col * gap : pad + col * (tw + gap), y = top + row * (th + gap);
    const bad = open && c.bad;
    const on = !open ? COL.dim : bad ? COL.bad : COL.ok;
    ctx.fillStyle = 'rgba(120,160,180,0.055)'; ctx.beginPath(); ctx.roundRect(x, y, tw, th, 8); ctx.fill();
    ctx.strokeStyle = bad ? 'rgba(255,90,79,0.55)' : 'rgba(140,180,200,0.16)'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, c.label, RTL ? x + tw - 14 : x + 14, y + 26, 24, { color: COL.label, weight: 600, max: tw - 90 });
    if (c.unit) text(ctx, c.unit, RTL ? x + 14 : x + tw - 14, y + 26, 24, { color: COL.dim, weight: 600, align: END });

    const dh = Math.min(th * 0.34, 78);
    segField(ctx, fmt(c, shown[i] ?? c.v, open), c.cells, x + tw - 26, y + 50, dh, on);

    // Bar with limit ticks.
    const bx = x + 14, bw = tw - 28, by = y + 50 + dh + 14, bh = 10;
    const p = (val: number) => Math.min(1, Math.max(0, (val - c.min) / (c.max - c.min)));
    ctx.fillStyle = 'rgba(140,180,200,0.13)'; ctx.fillRect(bx, by, bw, bh);
    if (open) { ctx.fillStyle = on; ctx.globalAlpha = 0.85; ctx.fillRect(bx, by, bw * p(shown[i] ?? c.v), bh); ctx.globalAlpha = 1; }
    ctx.fillStyle = '#e8f0f3';
    for (const m of c.marks ?? []) ctx.fillRect(bx + bw * p(m) - 1.5, by - 5, 3, bh + 10);

    // Trend sparkline (time runs left → right).
    const sy = by + bh + 10, sh = y + th - 10 - sy;
    const hs = hist[i] ?? [];
    if (sh > 12 && hs.length > 1 && open) {
      ctx.fillStyle = COL.grid; ctx.fillRect(bx, sy + sh / 2, bw, 1);
      ctx.beginPath();
      hs.forEach((hv, k) => {
        const px = bx + bw * (k + HIST - hs.length) / (HIST - 1);
        const py = sy + sh - sh * p(hv);
        if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      });
      ctx.strokeStyle = on; ctx.globalAlpha = 0.7; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1;
    }
  });

  // Footer: fault code or countdown.
  ctx.fillStyle = COL.grid; ctx.fillRect(22, H - 50, W - 44, 2);
  if (rd.foot) text(ctx, rd.foot, mx(W, W - 28), H - 24, 26, { color: mc, weight: 600, max: W - 56 });

  // Glass glare: a faint diagonal sheen across the top-left.
  const gl = ctx.createLinearGradient(0, 0, W * 0.55, H);
  gl.addColorStop(0, 'rgba(255,255,255,0.07)'); gl.addColorStop(0.35, 'rgba(255,255,255,0.025)'); gl.addColorStop(0.36, 'rgba(255,255,255,0)');
  ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
}

/* ---------- 3D housing ---------- */
const metal = new THREE.MeshStandardMaterial({ color: '#2b2f33', metalness: 0.6, roughness: 0.42 });
const inner = new THREE.MeshStandardMaterial({ color: '#0d0f11', metalness: 0.2, roughness: 0.7 });
const screwMat = new THREE.MeshStandardMaterial({ color: '#b9bec4', metalness: 0.9, roughness: 0.3 });
const glass = new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 1, roughness: 0.06, transparent: true, opacity: 0.1, depthWrite: false });

function Screw({ x, y, z }: { x: number; y: number; z: number }) {
  return (
    <group position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]}>
      <mesh material={screwMat}><cylinderGeometry args={[0.011, 0.012, 0.006, 12]} /></mesh>
      <mesh position={[0, 0.0035, 0]} rotation={[0, 0.6, 0]} material={inner}><boxGeometry args={[0.016, 0.002, 0.0028]} /></mesh>
    </group>
  );
}

function Lamp({ x, y, z, r }: { x: number; y: number; z: number; r: RefObject<THREE.MeshBasicMaterial | null> }) {
  return (
    <group position={[x, y, z]}>
      <mesh material={screwMat} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.013, 0.013, 0.004, 16]} /></mesh>
      <mesh position={[0, 0, 0.003]}><sphereGeometry args={[0.0085, 12, 8]} /><meshBasicMaterial ref={r} color="#222" toneMapped={false} /></mesh>
    </group>
  );
}

/**
 * Mounted live-readings display. Local origin = centre of the screen, front faces +Z.
 */
export function LiveReadings(props: { position?: [number, number, number]; rotation?: [number, number, number]; scale?: number }) {
  const scenario = useLab((s) => s.scenario);
  const values = useLab((s) => s.values[s.scenario]);
  const sim = useLab((s) => s.sim);
  const open = useLab(isStationOpen);
  const fonts = useFontsReady();
  const { sc, r } = currentResult();
  const rd = useMemo(() => readings(sc.id, values ?? {}, sim, r, open),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scenario, values, sim, open]);

  // The live state the frame loop works from (no React re-render per frame).
  const live = useRef({ rd, title: sc.title, open });
  live.current = { rd, title: sc.title, open };
  const shown = useRef<number[]>([]);
  const hist = useRef<number[][]>([]);
  const lastKey = useRef('');
  const timers = useRef({ draw: 0, sample: 0, t: 0 });

  // New scenario: jump straight to its values and start a fresh trend.
  useEffect(() => {
    shown.current = rd.chans.map((c) => c.v);
    hist.current = rd.chans.map((c) => Array<number>(HIST).fill(c.v));
    lastKey.current = '';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenario]);
  useEffect(() => { lastKey.current = ''; }, [fonts]);

  const tex = useCanvasTexture(CW, CH, () => undefined, []);

  const beacon = useRef<THREE.MeshStandardMaterial>(null);
  const beaconCore = useRef<THREE.MeshBasicMaterial>(null);
  const ledRun = useRef<THREE.MeshBasicMaterial>(null);
  const ledAlm = useRef<THREE.MeshBasicMaterial>(null);
  const ledCom = useRef<THREE.MeshBasicMaterial>(null);
  const red = useMemo(() => new THREE.Color('#ff2a1a'), []);
  const green = useMemo(() => new THREE.Color('#35e06a'), []);
  const black = useMemo(() => new THREE.Color('#000'), []);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.2);
    const tm = timers.current;
    tm.t += dt; tm.draw += dt; tm.sample += dt;
    const { rd: cur, title, open: isOpen } = live.current;
    const alarm = isOpen && cur.mode !== 'ok';

    // Beacon and LEDs: material colour only, no texture work.
    const blink = Math.floor(tm.t * (cur.mode === 'trip' ? 4 : 2.5)) % 2 === 0;
    if (beacon.current && beaconCore.current) {
      const lit = isOpen && (!alarm || blink);
      const col = alarm ? red : green;
      beacon.current.color.copy(col).multiplyScalar(0.35);
      beacon.current.emissive.copy(lit ? col : black);
      beaconCore.current.color.copy(col).multiplyScalar(lit ? 1 : 0.12);
    }
    ledRun.current?.color.set(isOpen && cur.mode !== 'trip' ? '#35e06a' : '#1d2b20');
    ledAlm.current?.color.set(alarm && blink ? '#ff2a1a' : '#2b1a19');
    ledCom.current?.color.set(isOpen && Math.sin(tm.t * 17) + Math.sin(tm.t * 5.3) > 0.9 ? '#ffb02e' : '#2a2416');

    if (tm.draw < 0.1) return; // ~10 fps for the screen
    const step = tm.draw; tm.draw = 0;

    // Ease the shown numbers toward the targets.
    const k = 1 - Math.exp(-step * 7);
    const sh = shown.current;
    cur.chans.forEach((c, i) => {
      const s = sh[i] ?? c.v;
      const span = c.max - c.min || 1;
      sh[i] = Math.abs(c.v - s) < span * 0.0015 ? c.v : s + (c.v - s) * k;
    });
    sh.length = cur.chans.length;

    // Trend: sample 4×/s, but stop once the line is flat (no redraw when idle).
    if (tm.sample >= 0.25) {
      tm.sample = 0;
      cur.chans.forEach((_c, i) => {
        const h = (hist.current[i] ??= []);
        const v = sh[i]!;
        if (h.length < HIST || h.some((x) => x !== v)) { h.push(v); if (h.length > HIST) h.shift(); }
      });
    }

    const key = [title, cur.mode, cur.foot, isOpen, ...cur.chans.map((c, i) => fmt(c, sh[i]!, isOpen)),
      ...hist.current.map((h) => `${h.length}:${h[h.length - 1]}:${h[0]}`)].join('|');
    if (key === lastKey.current) return;
    lastKey.current = key;
    const ctx = (tex.image as HTMLCanvasElement).getContext('2d')!;
    ctx.font = `400 20px ${FONT}`;
    drawScreen(ctx, title, cur, sh, hist.current, isOpen);
    tex.needsUpdate = true;
  });

  // Housing dimensions.
  const BW = SW + 0.12, BH = SH + 0.16, BD = 0.06;
  const zf = BD / 2;
  return (
    <group position={props.position} rotation={props.rotation} scale={props.scale}>
      {/* wall brackets */}
      {[-0.32, 0.32].map((x) => <mesh key={x} position={[x, 0, -BD / 2 - 0.03]} material={metal}><boxGeometry args={[0.08, 0.3, 0.06]} /></mesh>)}
      {/* metal bezel housing */}
      <RoundedBox args={[BW, BH, BD]} radius={0.012} smoothness={3} material={metal} position={[0, -0.02, 0]} />
      {/* recessed black frame around the screen */}
      <mesh position={[0, 0, zf + 0.001]} material={inner}><planeGeometry args={[SW + 0.04, SH + 0.04]} /></mesh>
      {/* screen */}
      <mesh position={[0, 0, zf + 0.003]}>
        <planeGeometry args={[SW, SH]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      {/* glass cover (reflects the room light) */}
      <mesh position={[0, 0, zf + 0.008]} material={glass}><planeGeometry args={[SW + 0.04, SH + 0.04]} /></mesh>
      {/* corner screws */}
      {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sy]) => (
        <Screw key={`${sx}${sy}`} x={sx! * (BW / 2 - 0.028)} y={sy! * (BH / 2 - 0.028) - 0.02} z={zf + 0.003} />
      ))}
      {/* status LEDs and their printed labels along the bottom bezel */}
      <LedStrip y={-SH / 2 - 0.058} z={zf + 0.002} refs={[ledRun, ledAlm, ledCom]} />
      {/* alarm beacon on the top-left corner of the housing */}
      <group position={[-BW / 2 + 0.11, BH / 2 - 0.02, 0]}>
        <mesh position={[0, 0.012, 0]} material={metal}><cylinderGeometry args={[0.05, 0.055, 0.024, 20]} /></mesh>
        <mesh position={[0, 0.032, 0]} material={inner}><cylinderGeometry args={[0.042, 0.046, 0.016, 20]} /></mesh>
        <mesh position={[0, 0.088, 0]}>
          <cylinderGeometry args={[0.038, 0.04, 0.096, 20]} />
          <meshStandardMaterial ref={beacon} transparent opacity={0.88} roughness={0.25} metalness={0} color="#5a1a14" emissive="#000" emissiveIntensity={1.5} />
        </mesh>
        <mesh position={[0, 0.142, 0]}>
          <sphereGeometry args={[0.038, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial transparent opacity={0.85} roughness={0.25} color="#7a7a7a" />
        </mesh>
        <mesh position={[0, 0.088, 0]}><cylinderGeometry args={[0.014, 0.014, 0.08, 10]} /><meshBasicMaterial ref={beaconCore} color="#300" toneMapped={false} /></mesh>
      </group>
    </group>
  );
}

function LedStrip({ y, z, refs }: { y: number; z: number; refs: RefObject<THREE.MeshBasicMaterial | null>[] }) {
  const names = [L.leds.run, L.leds.alarm, L.leds.com];
  const lw = 0.6, lh = 0.05;
  const tex = useCanvasTexture(768, 64, (ctx, w, h) => {
    names.forEach((nm, i) => text(ctx, nm, w - i * (w / 3) - 70, h / 2, 30, { color: '#c9d0d6', weight: 600, align: 'right' }));
  }, []);
  // LED i sits just right of its label (RTL: label then lamp reading right→left).
  return (
    <group position={[0, y, z]}>
      <mesh position={[SW / 2 - lw / 2 - 0.02, 0, 0.001]}>
        <planeGeometry args={[lw, lh]} />
        <meshBasicMaterial map={tex} transparent toneMapped={false} />
      </mesh>
      {refs.map((r, i) => (
        <Lamp key={i} r={r} x={SW / 2 - 0.02 - i * (lw / 3) - 0.022} y={0} z={0.002} />
      ))}
    </group>
  );
}
