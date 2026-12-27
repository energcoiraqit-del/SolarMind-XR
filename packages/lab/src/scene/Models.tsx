import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Bms } from './models/Bms';
import { Vfd } from './models/Vfd';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { text, useCanvasTexture } from './canvasText';
import type { ModelKind } from '../data/items';
import { Inverter3D } from './Inverter3D';
import { HybridReal } from './real/HybridReal';
import { AtsReal, DinRail, TerminalScrew } from './real/AtsReal';
import { DcBreakerReal } from './real/DcBreakerReal';
import { BatteryReal } from './real/BatteryReal';
import { ChangeoverReal } from './real/ChangeoverReal';

/**
 * Brand-neutral equipment models built in code so they load instantly on cheap phones and in VR.
 * Convention: metres, origin = bottom centre, front faces +Z, up is +Y. Every model uses its REAL size;
 * small parts are enlarged on the stand through `SCALE`. Markings are drawn on small canvases:
 * generic ratings only, no maker names, no model numbers.
 */
type V3 = [number, number, number];
type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

const m = (color: string, roughness = 0.5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const M = {
  white: m('#eef0f2', 0.35), grey: m('#9aa3ab', 0.5), dark: m('#24282d', 0.6), black: m('#141618', 0.5),
  steel: m('#c3cad1', 0.3, 0.8), zinc: m('#aab4bc', 0.45, 0.7), red: m('#c4261d', 0.5), blue: m('#2563c9', 0.45),
  brown: m('#6e4326', 0.55), green: m('#2f9e55', 0.5), yellow: m('#e8c12c', 0.5), orange: m('#ff6a00', 0.45),
  cell: new THREE.MeshPhysicalMaterial({ color: '#1a2f52', roughness: 0.15, metalness: 0.3, clearcoat: 1 }),
  screen: new THREE.MeshStandardMaterial({ color: '#0e2a3b', emissive: '#0e2a3b', emissiveIntensity: 0.6, roughness: 0.2 }),
  beige: m('#e9dcc4', 0.5), mint: m('#d9e8de', 0.45),
  atsBody: m('#5d6369', 0.5), termGreen: m('#5cb85c', 0.5),
  rubber: m('#30353a', 0.8), holster: m('#e8b923', 0.6), mcb: m('#f4f4f2', 0.35), mcbFace: m('#e4e5e3', 0.4),
  // added for the realistic models
  alu: m('#cfd4d9', 0.3, 0.85), aluMatt: m('#b9bfc5', 0.45, 0.75), copper: m('#c8743c', 0.28, 1),
  lead: m('#7f8389', 0.45, 0.55), plastic: m('#1c1f23', 0.55), plasticGrey: m('#3a3f45', 0.55),
  shellOff: m('#e6e8ea', 0.42), shellOn: m('#f4f5f6', 0.32), fin: m('#8c939a', 0.4, 0.65), panel: m('#2a2f35', 0.45),
  key: m('#454b53', 0.5), tubCase: m('#ece7db', 0.38), tubLid: m('#30353b', 0.5), ventCap: m('#e2ddcf', 0.5),
  din: m('#efefec', 0.45), dinGrey: m('#cfd2d5', 0.5), ceramic: m('#f0ece2', 0.65), backsheet: m('#eceef0', 0.65),
  orangeRubber: m('#d9622a', 0.72), meterBody: m('#33383e', 0.6), toolBlue: m('#2459b8', 0.45),
  gripRed: m('#c02a22', 0.65), gripYellow: m('#f0c419', 0.55), foam: m('#2c3136', 0.9), clear: m('#dfe7ec', 0.15),
  ledGreen: new THREE.MeshBasicMaterial({ color: '#59e04a', toneMapped: false }),
  ledOff: m('#55595e', 0.3), ledRedOff: m('#5a2522', 0.3), ledAmberOff: m('#5a4a1e', 0.3),
};
/** Faceted (knurled / ribbed) black plastic for nuts and grips. */
const ribbed = new THREE.MeshStandardMaterial({ color: '#1b1e22', roughness: 0.6, flatShading: true });

/* ------------------------------------------------------------------ */
/* shared helpers                                                      */
/* ------------------------------------------------------------------ */

function once<T>(make: () => T) { let v: T | undefined; return () => (v ??= make()); }

/** A text-free canvas texture, drawn once and shared by every model that uses it. */
function canvasTex(w: number, h: number, draw: Draw, o: { color?: boolean; repeat?: [number, number] } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  if (o.color !== false) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.repeat); }
  return t;
}

function shape(pts: [number, number][]) {
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
}
/** A cross-section given as (z, y) points, extruded along X and centred. */
function extrudeX(pts: [number, number][], len: number, bevel = 0) {
  const g = new THREE.ExtrudeGeometry(shape(pts.map(([z, y]) => [-z, y])), {
    depth: len, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 6,
  });
  g.rotateY(Math.PI / 2);
  g.translate(-len / 2, 0, 0);
  return g;
}
/** A shape in (x, y) extruded along Z and centred. */
function extrudeZ(s: THREE.Shape, depth: number, bevel = 0, curveSegments = 10) {
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments });
  g.translate(0, 0, -depth / 2);
  return g;
}

/** A flat label / print on a surface (transparent canvas). */
function Decal({ map, w, h, roughness = 0.5, ...p }: { map: THREE.Texture; w: number; h: number; roughness?: number; position?: V3; rotation?: V3 }) {
  return (
    <mesh {...p}>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial map={map} transparent depthWrite={false} roughness={roughness} polygonOffset polygonOffsetFactor={-1} />
    </mesh>
  );
}

/** A bar of rectangular section between two points. */
function Bar({ a, b, w = 0.04, t = w, mat = galvMat() }: { a: V3; b: V3; w?: number; t?: number; mat?: THREE.Material }) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  return (
    <mesh position={va.clone().add(vb).multiplyScalar(0.5)} quaternion={q} material={mat}>
      <boxGeometry args={[w, va.distanceTo(vb), t]} />
    </mesh>
  );
}

/** A cable that follows a smooth curve through the points; optional stripped copper ends. */
function Cable({ pts, r, mat, seg = 40, ends = false }: { pts: V3[]; r: number; mat: THREE.Material; seg?: number; ends?: boolean }) {
  const key = JSON.stringify(pts);
  const { g, caps } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
    const g = new THREE.TubeGeometry(curve, seg, r, 7, false);
    const up = new THREE.Vector3(0, 1, 0);
    const caps = [0, 1].map((t) => {
      const dir = curve.getTangentAt(t).multiplyScalar(t === 0 ? -1 : 1);
      return { p: curve.getPointAt(t), q: new THREE.Quaternion().setFromUnitVectors(up, dir) };
    });
    return { g, caps };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, r, seg]);
  useEffect(() => () => g.dispose(), [g]);
  return (
    <group>
      <mesh geometry={g} material={mat} />
      {caps.map((c, i) => (
        <group key={i} position={c.p} quaternion={c.q}>
          <mesh material={mat}><cylinderGeometry args={[r, r, 0.0004, 10]} /></mesh>
          {ends && <mesh position={[0, r * 0.9, 0]} material={M.copper}><cylinderGeometry args={[r * 0.62, r * 0.62, r * 1.8, 10]} /></mesh>}
        </group>
      ))}
    </group>
  );
}

/** Small round indicator lamp. */
function Led({ on, color, r = 0.004, position }: { on: boolean; color: 'green' | 'red' | 'amber' | 'blue'; r?: number; position: V3 }) {
  const hex = { green: '#59e04a', red: '#ff3b30', amber: '#ffb020', blue: '#3aa0ff' }[color];
  const off = color === 'red' ? M.ledRedOff : color === 'amber' ? M.ledAmberOff : M.ledOff;
  return (
    <mesh position={position} rotation={[Math.PI / 2, 0, 0]} material={on ? undefined : off}>
      <cylinderGeometry args={[r, r, 0.002, 16]} />
      {on && <meshBasicMaterial color={hex} toneMapped={false} />}
    </mesh>
  );
}

/** DC symbol (solid line over a dashed line) drawn on a canvas. */
function dcSym(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y - s * 0.22, s, s * 0.12);
  for (let i = 0; i < 3; i++) ctx.fillRect(x + (i * s) / 2.6, y + s * 0.08, s * 0.26, s * 0.12);
}
/** Label text that may end in "=" (meaning the DC symbol) or "~". */
function dialLabel(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, size: number, color: string) {
  if (t.endsWith('=')) {
    const base = t.slice(0, -1);
    ctx.font = `700 ${size}px Cairo, Arial, sans-serif`;
    const bw = ctx.measureText(base).width;
    text(ctx, base, x - size * 0.32, y, size, { color, weight: 700, align: 'center' });
    dcSym(ctx, x - size * 0.32 + bw / 2 + size * 0.06, y - size * 0.05, size * 0.62, color);
  } else text(ctx, t, x, y, size, { color, weight: 700, align: 'center' });
}
/** Generic yellow warning triangle with a lightning flash. */
function warnTri(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath(); ctx.moveTo(x, y - s * 0.5); ctx.lineTo(x + s * 0.55, y + s * 0.45); ctx.lineTo(x - s * 0.55, y + s * 0.45); ctx.closePath();
  ctx.fillStyle = '#f5c518'; ctx.fill(); ctx.lineWidth = s * 0.08; ctx.strokeStyle = '#1a1a1a'; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + s * 0.06, y - s * 0.22); ctx.lineTo(x - s * 0.12, y + s * 0.12); ctx.lineTo(x + s * 0.02, y + s * 0.1);
  ctx.lineTo(x - s * 0.06, y + s * 0.36); ctx.lineTo(x + s * 0.14, y + s * 0.0); ctx.lineTo(x, y + s * 0.02); ctx.closePath();
  ctx.fillStyle = '#1a1a1a'; ctx.fill();
}

/* ---- shared textures (no text, drawn once) ---- */

/** Hot-dip galvanised zinc: soft grey with crystal "spangle" patches. */
const galvMat = once(() => {
  const map = canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b4bbc1'; ctx.fillRect(0, 0, w, h);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 160; i++) {
      const cx = rnd() * w, cy = rnd() * h, r = 8 + rnd() * 26, n = 5 + Math.floor(rnd() * 3);
      ctx.beginPath();
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + rnd() * 0.6, rr = r * (0.6 + rnd() * 0.5);
        const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
        if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.closePath();
      const v = 165 + Math.floor(rnd() * 50);
      ctx.fillStyle = `rgba(${v},${v + 4},${v + 8},0.35)`; ctx.fill();
    }
    const d = ctx.getImageData(0, 0, w, h);
    for (let i = 0; i < d.data.length; i += 4) { const n = (rnd() - 0.5) * 14; for (let c = 0; c < 3; c++) d.data[i + c] = d.data[i + c]! + n; }
    ctx.putImageData(d, 0, 0);
  }, { repeat: [4, 4] });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.48, metalness: 0.7 });
});

/** Round cable wound on a drum: light centre, dark edges, one band per turn. */
const windTex = once(() => canvasTex(16, 64, (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#5a5a5a'); g.addColorStop(0.35, '#ffffff'); g.addColorStop(0.6, '#e6e6e6'); g.addColorStop(1, '#4a4a4a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}, { repeat: [1, 14] }));

/** Green / yellow earth insulation (stripes run along the cable). */
const earthMat = once(() => {
  const map = canvasTex(4, 64, (ctx, w, h) => {
    ctx.fillStyle = '#2f9a45'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e8cf1f'; ctx.fillRect(0, h * 0.18, w, h * 0.32); ctx.fillRect(0, h * 0.68, w, h * 0.32);
  }, { repeat: [1, 1] });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.42 });
});

/* ------------------------------------------------------------------ */
/* legacy inverter body (still used by the programming station)        */
/* ------------------------------------------------------------------ */

/** A small LCD showing generic readings (no brand, no logo). */
function Lcd({ lines, w, h, fg = '#a6e87a', bg = '#0c1f2b' }: { lines: string[]; w: number; h: number; fg?: string; bg?: string }) {
  const tex = useCanvasTexture(256, Math.round((256 * h) / w), (ctx, cw, ch) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, cw, ch);
    const n = lines.length;
    lines.forEach((l, i) => text(ctx, l, cw / 2, ((i + 0.5) * ch) / n, Math.min(ch / n * 0.62, 56), { color: fg, weight: 700, align: 'center' }));
  }, [lines.join('|'), fg, bg]);
  return <mesh><planeGeometry args={[w, h]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>;
}

function Inverter({ shell, h = 0.62, lines = ['230 V  50 Hz', '3.2 kW'] }: { shell: THREE.Material; h?: number; lines?: string[] }) {
  const w = 0.48, d = 0.2;
  return (
    <group>
      <RoundedBox args={[w, h, d]} radius={0.025} position={[0, h / 2, 0]} material={shell} />
      <RoundedBox args={[0.3, 0.2, 0.012]} radius={0.01} position={[0, h * 0.66, d / 2 + 0.004]} material={M.dark} />
      <group position={[0, h * 0.68, d / 2 + 0.011]}><Lcd lines={lines} w={0.2} h={0.1} /></group>
      {[-0.06, 0, 0.06].map((x, i) => (
        <mesh key={x} position={[x, h * 0.66 - 0.075, d / 2 + 0.011]}><circleGeometry args={[0.009, 16]} /><meshBasicMaterial color={['#78d23b', '#ffcc00', '#555'][i]} toneMapped={false} /></mesh>
      ))}
      {[-0.11, 0.11].map((x) => <mesh key={x} position={[x, h * 0.66 - 0.075, d / 2 + 0.011]} material={M.grey}><circleGeometry args={[0.012, 16]} /></mesh>)}
      {[-1, 1].map((sd) => Array.from({ length: 6 }, (_, i) => (
        <mesh key={`${sd}${i}`} position={[sd * (w / 2 + 0.008), h * 0.25 + i * h * 0.1, 0]} material={M.grey}><boxGeometry args={[0.016, 0.012, d * 0.85]} /></mesh>
      )))}
      <mesh position={[0, 0.03, 0]} material={M.dark}><boxGeometry args={[w - 0.04, 0.06, d - 0.04]} /></mesh>
      {[-0.16, -0.08, 0, 0.08, 0.16].map((x, i) => (
        <mesh key={x} position={[x, -0.012, 0.02]} material={i < 2 ? M.red : i === 2 ? M.dark : M.black}><cylinderGeometry args={[0.014, 0.014, 0.03, 12]} /></mesh>
      ))}
      <mesh position={[0, h * 0.55, -d / 2 - 0.01]} material={M.steel}><boxGeometry args={[w * 0.8, h * 0.6, 0.01]} /></mesh>
    </group>
  );
}

/**
 * Second hybrid inverter (real size 310 x 460 x 218 mm, brand-neutral). The DC switch, the
 * ON/OFF button and the four keys respond to clicks; the rest of the body opens the card.
 */
function HybridInverter2() {
  const [dc, setDc] = useState(false);
  const [on, setOn] = useState(false);
  const [pressed, setPressed] = useState<string | null>(null);
  const press = (name: string) => { setPressed(name); setTimeout(() => setPressed(null), 160); };
  return (
    <group position={[0, 0.258, -0.11]}>
      <Inverter3D
        dcOn={dc} powered={on} pressed={pressed}
        onDcClick={() => setDc((v) => !v)}
        onPowerClick={() => { press('btn_power'); setOn((v) => !v); }}
        onKeyPress={(k) => press(`btn_${k}`)}
      />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* inverters                                                           */
/* ------------------------------------------------------------------ */

/** Louvre slots for a vent grille (transparent canvas). */
function drawVents(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, rows: number, cols: number, color = 'rgba(20,24,28,0.75)') {
  const gw = (x1 - x0) / cols, gh = (y1 - y0) / rows;
  ctx.fillStyle = color;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    ctx.beginPath(); ctx.roundRect(x0 + c * gw + gw * 0.08, y0 + r * gh + gh * 0.3, gw * 0.84, gh * 0.4, gh * 0.2); ctx.fill();
  }
}

/** Wall-mounted off-grid inverter / charger, 5 kW 48 V. Real size 330 x 480 x 130 mm. */
function OffGridInverter() {
  const W = 0.33, H = 0.48, D = 0.13, z = D / 2;
  const PW = 0.25, PH = 0.2, PY = 0.335;                 // dark control panel
  const panelTex = useCanvasTexture(500, 400, (ctx, w, h) => {
    const k = w / PW, X = (x: number) => (x / PW + 0.5) * w, Y = (y: number) => (0.5 - (y - PY) / PH) * h;
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(X(-0.047), Y(0.405), 0.137 * k, 0.081 * k, 8); ctx.stroke();   // LCD bezel
    const labels: [string, number][] = [['AC/INV', 0.39], ['CHG', 0.365], ['FAULT', 0.34]];
    labels.forEach(([t, y]) => text(ctx, t, X(-0.088), Y(y), 15, { color: '#c9ced3', weight: 600, align: 'left' }));
    ['ESC', '▲', '▼', 'ENT'].forEach((t, i) => text(ctx, t, X(-0.025 + i * 0.03), Y(0.268), 14, { color: '#c9ced3', weight: 700, align: 'center' }));
    text(ctx, 'INVERTER / CHARGER', X(0), Y(0.42), 15, { color: '#8f979f', weight: 600, align: 'center' });
  }, []);
  const lcdTex = useCanvasTexture(260, 150, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8fd0f0'); g.addColorStop(1, '#6db8e2');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const c = '#0c2a42';
    text(ctx, '230', 112, 60, 64, { color: c, weight: 700, align: 'right' });
    text(ctx, 'V', 120, 72, 24, { color: c, weight: 700, align: 'left' });
    text(ctx, '50.0Hz', 238, 44, 22, { color: c, weight: 700, align: 'right' });
    text(ctx, 'LOAD 34%', 238, 78, 18, { color: c, weight: 700, align: 'right' });
    ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.strokeRect(16, 112, 52, 24); ctx.fillStyle = c; ctx.fillRect(68, 118, 5, 12);
    for (let i = 0; i < 4; i++) ctx.fillRect(21 + i * 11.5, 116, 8, 16);
    text(ctx, '52.4V', 84, 124, 20, { color: c, weight: 700, align: 'left' });
    text(ctx, 'PV 3.1kW', 238, 124, 20, { color: c, weight: 700, align: 'right' });
  }, []);
  const lowTex = useCanvasTexture(512, 360, (ctx, w) => {
    drawVents(ctx, 60, 40, 452, 230, 6, 4, 'rgba(60,66,72,0.75)');
    text(ctx, '5 kW  ·  48 V  ·  230 V~', w / 2, 270, 22, { color: '#6b737b', weight: 600, align: 'center' });
    warnTri(ctx, w - 70, 320, 46);
  }, []);
  const sideTex = useCanvasTexture(256, 512, (ctx) => drawVents(ctx, 40, 60, 216, 300, 9, 2), []);
  return (
    <group>
      {/* wall bracket */}
      <mesh position={[0, H * 0.62, -z - 0.006]} material={M.steel}><boxGeometry args={[W * 0.7, 0.09, 0.012]} /></mesh>
      <RoundedBox args={[W, H, D]} radius={0.014} smoothness={3} position={[0, H / 2, 0]} material={M.shellOff} />
      {/* control panel, LCD, lamps, keys */}
      <RoundedBox args={[PW, PH, 0.008]} radius={0.006} smoothness={2} position={[0, PY, z]} material={M.panel} />
      <Decal map={panelTex} w={PW} h={PH} position={[0, PY, z + 0.0042]} />
      <mesh position={[0.0215, 0.3645, z + 0.0044]}><planeGeometry args={[0.13, 0.075]} /><meshBasicMaterial map={lcdTex} toneMapped={false} /></mesh>
      <Led on color="green" position={[-0.1, 0.39, z + 0.004]} />
      <Led on={false} color="amber" position={[-0.1, 0.365, z + 0.004]} />
      <Led on={false} color="red" position={[-0.1, 0.34, z + 0.004]} />
      {[0, 1, 2, 3].map((i) => (
        <RoundedBox key={i} args={[0.022, 0.012, 0.006]} radius={0.002} smoothness={2} position={[-0.025 + i * 0.03, 0.29, z + 0.005]} material={M.key} />
      ))}
      {/* front louvres, rating print, warning sign */}
      <Decal map={lowTex} w={0.26} h={0.183} position={[0, 0.135, z + 0.0005]} />
      {[-1, 1].map((s) => <Decal key={s} map={sideTex} w={D * 0.8} h={H * 0.8} position={[s * (W / 2 + 0.0005), H * 0.55, 0]} rotation={[0, (s * Math.PI) / 2, 0]} />)}
      {/* rocker switch on the right side */}
      <RoundedBox args={[0.006, 0.03, 0.018]} radius={0.002} position={[W / 2 + 0.002, 0.07, 0.02]} material={M.plastic} />
      {/* cable glands underneath */}
      {[-0.11, -0.066, -0.022, 0.022, 0.066, 0.11].map((x) => (
        <group key={x} position={[x, -0.004, 0.005]}>
          <mesh material={ribbed}><cylinderGeometry args={[0.009, 0.009, 0.008, 6]} /></mesh>
          <mesh position={[0, -0.006, 0]} material={M.plastic}><cylinderGeometry args={[0.007, 0.0075, 0.006, 14]} /></mesh>
        </group>
      ))}
    </group>
  );
}

/** Grid-tied string inverter, 10 kW, 2 MPPT, with finned aluminium heat sink. Real size 420 x 400 x 170 mm. */
function OnGridInverter() {
  const W = 0.42, H = 0.4, D = 0.17, y0 = 0.045, CD = 0.1;
  const zc = D / 2 - CD / 2, zf = D / 2;
  const faceTex = useCanvasTexture(512, 488, (ctx, w, h) => {
    // a soft grey wave across the cover and the indicator labels
    ctx.strokeStyle = 'rgba(120,130,140,0.35)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, h * 0.62); ctx.bezierCurveTo(w * 0.3, h * 0.52, w * 0.6, h * 0.74, w, h * 0.6); ctx.stroke();
    ctx.fillStyle = '#2a2f35'; ctx.beginPath(); ctx.roundRect(w * 0.31, h * 0.2, w * 0.38, h * 0.17, 14); ctx.fill();
    ['PV', 'GRID', 'COM', 'ALARM'].forEach((t, i) => text(ctx, t, w * (0.35 + i * 0.1), h * 0.44, 15, { color: '#7a838c', weight: 700, align: 'center' }));
    text(ctx, 'ON-GRID INVERTER', w / 2, h * 0.86, 20, { color: '#8a939b', weight: 600, align: 'center' });
    text(ctx, '10 kW  ·  2 MPPT', w / 2, h * 0.91, 17, { color: '#9aa2aa', weight: 600, align: 'center' });
  }, []);
  const dispTex = useCanvasTexture(256, 96, (ctx, w, h) => {
    ctx.fillStyle = '#071018'; ctx.fillRect(0, 0, w, h);
    text(ctx, 'P   6.84 kW', 18, 30, 26, { color: '#7fe3ff', weight: 700, align: 'left' });
    text(ctx, 'E-Day  21.6 kWh', 18, 70, 22, { color: '#7fe3ff', weight: 600, align: 'left' });
  }, []);
  const fw = 0.016;
  return (
    <group>
      {/* heat-sink chassis with fins on both sides and on the back */}
      <RoundedBox args={[W - 0.05, H - 0.02, D - CD + 0.01]} radius={0.006} position={[0, y0 + H / 2, -D / 2 + (D - CD) / 2]} material={M.fin} />
      {[-1, 1].map((s) => Array.from({ length: 6 }, (_, i) => (
        <mesh key={`${s}${i}`} position={[s * (W / 2 - 0.025 + fw / 2), y0 + H / 2, -D / 2 + 0.006 + i * 0.011]} material={M.fin}>
          <boxGeometry args={[fw, H - 0.04, 0.0035]} />
        </mesh>
      )))}
      {/* white front cover */}
      <RoundedBox args={[W, H, CD]} radius={0.03} smoothness={4} position={[0, y0 + H / 2, zc]} material={M.shellOn} />
      <Decal map={faceTex} w={W - 0.04} h={H - 0.02} position={[0, y0 + H / 2, zf + 0.0006]} />
      <mesh position={[0, y0 + H / 2 + 0.215 * (H - 0.02), zf + 0.003]}><planeGeometry args={[0.13, 0.05]} /><meshBasicMaterial map={dispTex} toneMapped={false} /></mesh>
      {(['green', 'green', 'blue', 'red'] as const).map((c, i) => (
        <Led key={i} on={i < 2} color={c} r={0.005} position={[(W - 0.04) * (i * 0.1 - 0.15), y0 + H / 2 + 0.1 * (H - 0.02), zf + 0.001]} />
      ))}
      {/* underside: DC isolator, 2 x 2 PV inputs, communication port, AC connector, breather */}
      <group position={[0, y0, zc + 0.005]}>
        <group position={[-0.155, 0, 0]}>
          <mesh position={[0, -0.006, 0]} material={M.plasticGrey}><cylinderGeometry args={[0.024, 0.024, 0.012, 24]} /></mesh>
          <RoundedBox args={[0.042, 0.016, 0.012]} radius={0.004} position={[0, -0.02, 0]} rotation={[0, 0.5, 0]} material={M.plastic} />
        </group>
        {[-0.095, -0.07, -0.035, -0.01].map((x, i) => (
          <group key={x} position={[x, -0.016, 0]}>
            <mesh material={M.plastic}><cylinderGeometry args={[0.0085, 0.0085, 0.032, 16]} /></mesh>
            <mesh position={[0, 0.013, 0]} material={i % 2 ? M.plastic : M.red}><cylinderGeometry args={[0.0095, 0.0095, 0.003, 16]} /></mesh>
          </group>
        ))}
        <mesh position={[0.045, -0.01, 0]} material={M.plastic}><cylinderGeometry args={[0.011, 0.011, 0.02, 16]} /></mesh>
        <mesh position={[0.11, -0.018, 0]} material={ribbed}><cylinderGeometry args={[0.019, 0.019, 0.036, 12]} /></mesh>
        <mesh position={[0.165, -0.006, 0]} material={M.plasticGrey}><cylinderGeometry args={[0.007, 0.007, 0.012, 6]} /></mesh>
      </group>
      {/* wall bracket */}
      <mesh position={[0, y0 + H * 0.65, -D / 2 - 0.006]} material={M.steel}><boxGeometry args={[W * 0.7, 0.08, 0.012]} /></mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* tubular battery                                                     */
/* ------------------------------------------------------------------ */

/** 12 V 200 Ah tubular lead-acid battery. Real size 505 x 222 x 410 mm (440 mm over the terminals). */
function Tubular() {
  const W = 0.505, D = 0.222, CH = 0.375, LH = 0.035;      // case height, lid height
  const caseTex = useCanvasTexture(512, 380, (ctx, w, h) => {
    // translucent case: electrolyte and plates seen through the wall
    const lvl = h * 0.2;
    const g = ctx.createLinearGradient(0, lvl, 0, h); g.addColorStop(0, 'rgba(120,128,118,0.30)'); g.addColorStop(1, 'rgba(70,74,70,0.42)');
    ctx.fillStyle = g; ctx.fillRect(0, lvl, w, h - lvl);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(0, lvl - 2, w, 3);
    ctx.fillStyle = 'rgba(60,64,60,0.25)';
    for (let i = 1; i < 6; i++) ctx.fillRect((i * w) / 6 - 3, 6, 6, h - 10);        // cell partitions
    ctx.fillStyle = '#5d636a';
    [['MAX', h * 0.15], ['MIN', h * 0.27]].forEach(([t, y]) => { ctx.fillRect(6, (y as number) - 1, 28, 3); text(ctx, t as string, 40, y as number, 15, { color: '#5d636a', weight: 700, align: 'left' }); });
    // printed label
    ctx.fillStyle = '#f7f7f4'; ctx.beginPath(); ctx.roundRect(w * 0.2, h * 0.36, w * 0.6, h * 0.46, 10); ctx.fill();
    ctx.fillStyle = '#1f4f8a'; ctx.beginPath(); ctx.roundRect(w * 0.2, h * 0.36, w * 0.6, h * 0.13, [10, 10, 0, 0]); ctx.fill();
    text(ctx, 'TUBULAR  ·  DEEP CYCLE', w / 2, h * 0.425, 22, { color: '#ffffff', weight: 700, align: 'center' });
    text(ctx, '12 V   200 Ah', w / 2, h * 0.56, 40, { color: '#1b2430', weight: 700, align: 'center' });
    text(ctx, 'C10  ·  lead-acid  ·  distilled water', w / 2, h * 0.65, 16, { color: '#4a5562', weight: 600, align: 'center' });
    warnTri(ctx, w * 0.33, h * 0.74, 34);
    ctx.strokeStyle = '#c4261d'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(w * 0.45, h * 0.74, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.45 - 10, h * 0.74 - 10); ctx.lineTo(w * 0.45 + 10, h * 0.74 + 10); ctx.stroke();
    ctx.fillStyle = '#c4261d'; ctx.beginPath(); ctx.arc(w * 0.45, h * 0.745, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1f4f8a'; ctx.beginPath(); ctx.arc(w * 0.57, h * 0.74, 15, 0, Math.PI * 2); ctx.stroke();
    text(ctx, 'i', w * 0.57, h * 0.74, 22, { color: '#1f4f8a', weight: 700, align: 'center' });
    ctx.fillStyle = '#2a2a2a'; ctx.beginPath(); ctx.arc(w * 0.68, h * 0.74, 16, 0, Math.PI * 2); ctx.fill();
    text(ctx, 'Pb', w * 0.68, h * 0.74, 15, { color: '#fff', weight: 700, align: 'center' });
  }, []);
  const sideTex = useCanvasTexture(160, 380, (ctx, w, h) => {
    const lvl = h * 0.2;
    ctx.fillStyle = 'rgba(80,86,80,0.36)'; ctx.fillRect(0, lvl, w, h - lvl);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(0, lvl - 2, w, 3);
  }, []);
  const lidTex = useCanvasTexture(512, 226, (ctx, w, h) => {
    text(ctx, '+', w * 0.1, h * 0.82, 44, { color: '#d8473f', weight: 700, align: 'center' });
    text(ctx, '−', w * 0.9, h * 0.82, 44, { color: '#d9dde1', weight: 700, align: 'center' });
  }, []);
  const yTop = CH + LH;
  return (
    <group>
      <RoundedBox args={[W, CH, D]} radius={0.01} smoothness={3} position={[0, CH / 2, 0]} material={M.tubCase} />
      <Decal map={caseTex} w={W - 0.02} h={CH - 0.02} position={[0, CH / 2, D / 2 + 0.0006]} />
      <Decal map={caseTex} w={W - 0.02} h={CH - 0.02} position={[0, CH / 2, -D / 2 - 0.0006]} rotation={[0, Math.PI, 0]} />
      {[-1, 1].map((s) => <Decal key={s} map={sideTex} w={D - 0.02} h={CH - 0.02} position={[s * (W / 2 + 0.0006), CH / 2, 0]} rotation={[0, (s * Math.PI) / 2, 0]} />)}
      <RoundedBox args={[W + 0.008, LH, D + 0.008]} radius={0.008} smoothness={3} position={[0, CH + LH / 2, 0]} material={M.tubLid} />
      <Decal map={lidTex} w={W} h={D} position={[0, yTop + 0.0005, 0]} rotation={[-Math.PI / 2, 0, 0]} />
      {/* carrying handles on the ends */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (W / 2 + 0.004), CH - 0.03, 0]}>
          <RoundedBox args={[0.012, 0.016, 0.12]} radius={0.004} position={[s * 0.012, 0, 0]} material={M.plastic} />
          {[-0.05, 0.05].map((zz) => <mesh key={zz} position={[s * 0.006, 0, zz]} material={M.plastic}><boxGeometry args={[0.014, 0.012, 0.012]} /></mesh>)}
        </group>
      ))}
      {/* six vent plugs with float indicators */}
      {Array.from({ length: 6 }, (_, i) => (
        <group key={i} position={[-0.15 + i * 0.06, yTop, -0.01]}>
          <mesh position={[0, 0.006, 0]} material={ribbed}><cylinderGeometry args={[0.017, 0.017, 0.012, 10]} /></mesh>
          <mesh position={[0, 0.016, 0]} material={M.ventCap}><cylinderGeometry args={[0.009, 0.011, 0.008, 16]} /></mesh>
          <mesh position={[0, 0.023, 0]} material={M.green}><sphereGeometry args={[0.0065, 14, 10]} /></mesh>
        </group>
      ))}
      {/* lead terminal posts with bolt and coloured collar */}
      {[[-0.205, M.red], [0.205, M.plastic]].map(([x, collar]) => (
        <group key={String(x)} position={[x as number, yTop, 0.045]}>
          <mesh position={[0, 0.004, 0]} material={collar as THREE.Material}><cylinderGeometry args={[0.02, 0.022, 0.008, 20]} /></mesh>
          <mesh position={[0, 0.02, 0]} material={M.lead}><cylinderGeometry args={[0.009, 0.011, 0.026, 16]} /></mesh>
          <mesh position={[0, 0.035, 0]} material={M.steel}><cylinderGeometry args={[0.009, 0.009, 0.006, 6]} /></mesh>
        </group>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* PV module on its ground stand                                       */
/* ------------------------------------------------------------------ */

/** 6 x 10 monocrystalline cells with busbars and string ribbons on a white backsheet. */
const cellsMat = once(() => {
  const map = canvasTex(512, 896, (ctx, w, h) => {
    ctx.fillStyle = '#d9dee4'; ctx.fillRect(0, 0, w, h);
    const cols = 6, rows = 10, mx = 9, top = 30, gap = 4;
    const cw = (w - 2 * mx - (cols - 1) * gap) / cols, ch = (h - 2 * top - (rows - 1) * gap) / rows, k = cw * 0.13;
    const colX = (c: number) => mx + c * (cw + gap);
    // string ribbons: series links at the top and bottom of the columns
    ctx.fillStyle = '#b7bfc8';
    for (let c = 0; c < cols - 1; c++) {
      const y = c % 2 === 0 ? h - top + 8 : top - 14;
      ctx.fillRect(colX(c) + cw * 0.15, y, cw + gap + cw * 0.7, 6);
    }
    ctx.fillRect(colX(0) + cw * 0.3, top - 22, 8, 22); ctx.fillRect(colX(cols - 1) + cw * 0.6, top - 22, 8, 22);
    ctx.fillRect(colX(0) + cw * 0.3, top - 22, w * 0.42, 6); ctx.fillRect(w * 0.58, top - 22, colX(cols - 1) + cw * 0.6 - w * 0.58 + 8, 6);
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const x = colX(c), y = top + r * (ch + gap);
      ctx.beginPath();
      ctx.moveTo(x + k, y); ctx.lineTo(x + cw - k, y); ctx.lineTo(x + cw, y + k); ctx.lineTo(x + cw, y + ch - k);
      ctx.lineTo(x + cw - k, y + ch); ctx.lineTo(x + k, y + ch); ctx.lineTo(x, y + ch - k); ctx.lineTo(x, y + k); ctx.closePath();
      const g = ctx.createLinearGradient(x, y, x + cw, y + ch);
      g.addColorStop(0, '#1c2944'); g.addColorStop(0.5, '#111a2e'); g.addColorStop(1, '#19253d');
      ctx.fillStyle = g; ctx.fill();
      ctx.fillStyle = 'rgba(150,170,210,0.10)';
      for (let yy = y + 2; yy < y + ch; yy += 3) ctx.fillRect(x + 1, yy, cw - 2, 1);   // fingers
    }
    ctx.fillStyle = '#aeb7c1';
    for (let c = 0; c < cols; c++) for (let b = 0; b < 5; b++) ctx.fillRect(colX(c) + ((b + 0.5) * cw) / 5 - 0.8, top - 2, 1.6, h - 2 * top + 4);
  });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.1, metalness: 0.25, envMapIntensity: 1.3 });
});

function PvModule({ w, h }: { w: number; h: number }) {
  const ft = 0.035, fw = 0.03, zg = ft / 2 - 0.004, zb = ft / 2 - 0.009;
  const back = useCanvasTexture(256, 160, (ctx, cw, ch) => {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = '#9aa3ab'; ctx.lineWidth = 2; ctx.strokeRect(4, 4, cw - 8, ch - 8);
    text(ctx, 'PV MODULE', cw / 2, 26, 22, { color: '#2a2f35', weight: 700, align: 'center' });
    ['Pmax', 'Voc', 'Isc', 'Vmp', 'Imp'].forEach((t, i) => {
      text(ctx, t, 20, 54 + i * 20, 15, { color: '#4a5058', weight: 600, align: 'left' });
      ctx.fillStyle = '#c3c8cd'; ctx.fillRect(80, 54 + i * 20, 150, 2);
    });
  }, []);
  const yj = h / 2 - 0.14, zl = zb - 0.006, xe = w / 2 - 0.07;
  return (
    <group>
      {/* glass + cells */}
      <mesh position={[0, 0, zg]} material={cellsMat()}><planeGeometry args={[w - 0.03, h - 0.03]} /></mesh>
      {/* anodised aluminium frame */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <RoundedBox args={[w, fw, ft]} radius={0.003} smoothness={2} position={[0, s * (h / 2 - fw / 2), 0]} material={M.alu} />
          <RoundedBox args={[fw, h - 2 * fw + 0.002, ft]} radius={0.003} smoothness={2} position={[s * (w / 2 - fw / 2), 0, 0]} material={M.alu} />
        </group>
      ))}
      {/* backsheet, rating label, junction box and its two leads */}
      <mesh position={[0, 0, zb]} rotation={[0, Math.PI, 0]} material={M.backsheet}><planeGeometry args={[w - 0.03, h - 0.03]} /></mesh>
      <mesh position={[0.22, -0.45, zb - 0.0005]} rotation={[0, Math.PI, 0]}><planeGeometry args={[0.2, 0.125]} /><meshStandardMaterial map={back} roughness={0.6} /></mesh>
      <RoundedBox args={[0.11, 0.075, 0.02]} radius={0.004} position={[0, yj, zb - 0.01]} material={M.plastic} />
      <mesh position={[0, yj, zb - 0.0205]} material={M.plasticGrey}><boxGeometry args={[0.085, 0.05, 0.002]} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.061, yj, zb - 0.01]} rotation={[0, 0, Math.PI / 2]} material={ribbed}><cylinderGeometry args={[0.007, 0.007, 0.012, 8]} /></mesh>
          <Cable r={0.003} mat={M.plastic} seg={48} pts={[
            [s * 0.066, yj, zb - 0.01], [s * 0.12, yj - 0.004, zl], [s * (xe - 0.03), yj - 0.012, zl], [s * xe, yj - 0.06, zl],
            [s * xe, -0.05, zl], [s * xe, -0.2, zl],
          ]} />
          <group position={[s * xe, -0.2, zl]} rotation={[0, 0, -Math.PI / 2]}><Mc4Half female={s < 0} /></group>
          {/* cable clip on the frame */}
          <mesh position={[s * xe, 0.25, zl]} rotation={[Math.PI / 2, 0, 0]} material={M.plastic}><torusGeometry args={[0.0045, 0.0015, 6, 12]} /></mesh>
        </group>
      ))}
    </group>
  );
}

function Panel() {
  // Generic 60-cell module (1.0 x 1.7 m) on a tilted, galvanised ground stand behind it.
  const w = 1.0, h = 1.7, tilt = 0.45, cy = 0.95;
  const up = new THREE.Vector3(0, Math.cos(tilt), -Math.sin(tilt)); // along the panel, bottom → top
  const back = new THREE.Vector3(0, -Math.sin(tilt), -Math.cos(tilt)); // out of the back face
  const c = new THREE.Vector3(0, cy, 0);
  const at = (x: number, along: number, behind: number): V3 => {
    const v = c.clone().addScaledVector(up, along).addScaledVector(back, behind);
    return [x, v.y, v.z];
  };
  const rail = 0.0175 + 0.02; // rail centre behind the module mid-plane (rail touches the frame back)
  return (
    <group>
      <group position={[0, cy, 0]} rotation={[-tilt, 0, 0]}>
        <PvModule w={w} h={h} />
        {/* end clamps holding the top and bottom frame edges onto the rails */}
        {[-0.38, 0.38].map((x) => [-1, 1].map((s) => (
          <group key={`${x}${s}`} position={[x, s * (h / 2 + 0.006), 0]}>
            <mesh position={[0, 0, -0.008]} material={M.aluMatt}><boxGeometry args={[0.04, 0.012, 0.05]} /></mesh>
            <mesh position={[0, -s * 0.009, 0.0195]} material={M.aluMatt}><boxGeometry args={[0.04, 0.03, 0.004]} /></mesh>
            <mesh position={[0, -s * 0.004, 0.0225]} rotation={[Math.PI / 2, 0, 0]} material={M.steel}><cylinderGeometry args={[0.0055, 0.0055, 0.003, 6]} /></mesh>
          </group>
        )))}
      </group>
      {[-0.38, 0.38].map((x) => {
        const lo = at(x, -h / 2 + 0.15, rail), hi = at(x, h / 2 - 0.15, rail);
        return (
          <group key={x}>
            <Bar a={at(x, -h / 2 - 0.03, rail)} b={at(x, h / 2 + 0.03, rail)} />
            <Bar a={[x, 0, lo[2]]} b={lo} />
            <Bar a={[x, 0, hi[2]]} b={hi} />
            <Bar a={[x, 0.02, lo[2] - 0.02]} b={[x, 0.02, hi[2] + 0.02]} />
            <Bar a={[x, 0.04, lo[2] - 0.02]} b={[x, hi[1] * 0.55, hi[2]]} w={0.03} />
            {/* base plates with anchor bolts */}
            {[lo[2], hi[2]].map((zz) => (
              <group key={zz} position={[x, 0, zz]}>
                <mesh position={[0, 0.003, 0]} material={galvMat()}><boxGeometry args={[0.1, 0.006, 0.1]} /></mesh>
                {[-1, 1].map((sx) => <mesh key={sx} position={[sx * 0.035, 0.01, 0]} material={M.steel}><cylinderGeometry args={[0.007, 0.007, 0.008, 6]} /></mesh>)}
              </group>
            ))}
          </group>
        );
      })}
      {/* cross brace between the two legs */}
      <Bar a={at(-0.38, -0.1, rail + 0.03)} b={at(0.38, 0.35, rail + 0.03)} w={0.025} t={0.006} />
      <Bar a={at(0.38, -0.1, rail + 0.03)} b={at(-0.38, 0.35, rail + 0.03)} w={0.025} t={0.006} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* MC4 connectors                                                      */
/* ------------------------------------------------------------------ */

const plasticDS = new THREE.MeshStandardMaterial({ color: '#1c1f23', roughness: 0.55, side: THREE.DoubleSide });
const rx = [0, 0, Math.PI / 2] as V3;     // turns a Y cylinder to lie along X
const faceX = [0, Math.PI / 2, 0] as V3;  // turns a disc to face +X

/** One PV connector half, MC4 type (real size: 19 mm across, 64 mm long), lying along +X from its cable gland. */
function Mc4Half({ female }: { female: boolean }) {
  return (
    <group>
      <mesh position={[0.008, 0, 0]} rotation={rx} material={ribbed}><cylinderGeometry args={[0.0095, 0.0095, 0.016, 12]} /></mesh>
      <mesh position={[0.031, 0, 0]} rotation={rx} material={M.plastic}><cylinderGeometry args={[0.0086, 0.0088, 0.03, 22]} /></mesh>
      <mesh position={[0.0165, 0, 0]} rotation={rx} material={M.plasticGrey}><cylinderGeometry args={[0.0089, 0.0089, 0.0015, 22]} /></mesh>
      {female ? (
        <group>
          <mesh position={[0.055, 0, 0]} rotation={rx} material={M.plastic}><cylinderGeometry args={[0.0082, 0.0082, 0.018, 22]} /></mesh>
          <mesh position={[0.0641, 0, 0]} rotation={faceX} material={M.panel}><circleGeometry args={[0.0045, 16]} /></mesh>
          {[-1, 1].map((s) => (
            <RoundedBox key={s} args={[0.022, 0.0028, 0.0075]} radius={0.001} smoothness={2} position={[0.054, s * 0.0093, 0]} material={M.plastic} />
          ))}
        </group>
      ) : (
        <group>
          <mesh position={[0.056, 0, 0]} rotation={rx} material={plasticDS}><cylinderGeometry args={[0.0066, 0.0066, 0.02, 20, 1, true]} /></mesh>
          <mesh position={[0.0465, 0, 0]} rotation={faceX} material={M.panel}><circleGeometry args={[0.0066, 16]} /></mesh>
          <mesh position={[0.056, 0, 0]} rotation={rx} material={M.steel}><cylinderGeometry args={[0.0019, 0.0019, 0.018, 10]} /></mesh>
          {[-1, 1].map((s) => <mesh key={s} position={[0.04, s * 0.0089, 0]} material={M.panel}><boxGeometry args={[0.008, 0.0004, 0.005]} /></mesh>)}
        </group>
      )}
    </group>
  );
}

/** A mated pair (red, positive string) and an open pair (black) clipped on a display card. */
function Mc4() {
  const card = useCanvasTexture(512, 80, (ctx, w, h) => {
    text(ctx, 'PV CONNECTOR  ·  1500 V DC  ·  30 A  ·  IP68  ·  4–6 mm²', w / 2, h / 2, 20, { color: '#3a4148', weight: 700, align: 'center' });
  }, []);
  const tail = 0.045, rc = 0.003;
  const pair = (y: number, gap: number, mat: THREE.Material) => {
    const xf = -0.055 - gap / 2, xm = 0.055 + gap / 2;
    return (
      <group position={[0, y, 0]}>
        <group position={[xf, 0, 0]}><Mc4Half female /></group>
        <group position={[xm, 0, 0]} rotation={[0, Math.PI, 0]}><Mc4Half female={false} /></group>
        <Cable r={rc} mat={mat} seg={2} ends pts={[[xf, 0, 0], [xf - tail, 0, 0]]} />
        <Cable r={rc} mat={mat} seg={2} ends pts={[[xm, 0, 0], [xm + tail, 0, 0]]} />
        {[xf - tail * 0.55, xm + tail * 0.55].map((x) => <mesh key={x} position={[x, 0, -0.003]} material={M.clear}><boxGeometry args={[0.006, 0.0085, 0.007]} /></mesh>)}
      </group>
    );
  };
  return (
    <group>
      <RoundedBox args={[0.25, 0.13, 0.004]} radius={0.003} smoothness={2} position={[0, 0.072, -0.014]} material={M.white} />
      <Decal map={card} w={0.23} h={0.036} position={[0, 0.118, -0.0118]} />
      {pair(0.088, 0, M.red)}
      {pair(0.04, 0.02, M.plastic)}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* cables: DC on drums, AC in neat coils tied with cable ties          */
/* ------------------------------------------------------------------ */

const windMats = new Map<string, THREE.MeshStandardMaterial>();
const windMat = (color: string) => {
  let w = windMats.get(color);
  if (!w) { w = new THREE.MeshStandardMaterial({ color, map: windTex(), roughness: 0.45 }); windMats.set(color, w); }
  return w;
};

/** A cable drum (axis along X) standing on its flange rims, free end laid on the bench. */
function Drum({ color, cable, labelSide }: { color: string; cable: THREE.Material; labelSide: 1 | -1 }) {
  const R = 0.1, Rc = 0.072, L = 0.085, ft = 0.008, rc = 0.003;
  const label = useCanvasTexture(256, 256, (ctx, w) => {
    ctx.fillStyle = '#f4f4f1'; ctx.beginPath(); ctx.arc(w / 2, w / 2, w / 2 - 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color; ctx.fillRect(30, 62, w - 60, 10);
    text(ctx, 'SOLAR DC CABLE', w / 2, 100, 24, { color: '#20262c', weight: 700, align: 'center' });
    text(ctx, '1 × 6 mm²', w / 2, 140, 34, { color: '#20262c', weight: 700, align: 'center' });
    text(ctx, '1500 V DC  ·  UV', w / 2, 180, 22, { color: '#4a525a', weight: 600, align: 'center' });
  }, [color]);
  const x0 = 0.015;
  return (
    <group>
      <mesh position={[0, R, 0]} rotation={rx} material={windMat(color)}><cylinderGeometry args={[Rc, Rc, L, 40, 1, true]} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (L / 2 + ft / 2), R, 0]}>
          <mesh rotation={rx} material={M.plastic}><cylinderGeometry args={[R, R, ft, 40]} /></mesh>
          <mesh position={[s * (ft / 2 + 0.0004), 0, 0]} rotation={[0, (s * Math.PI) / 2, 0]} material={M.panel}><circleGeometry args={[0.016, 20]} /></mesh>
          {s === labelSide && <Decal map={label} w={0.1} h={0.1} position={[s * (ft / 2 + 0.0006), 0, 0]} rotation={[0, (s * Math.PI) / 2, 0]} />}
        </group>
      ))}
      <Cable r={rc} mat={cable} ends seg={36} pts={[
        [x0, R + Rc + rc * 0.6, -0.01], [x0, R + Rc - 0.002, 0.04], [x0, R + 0.03, Rc + 0.02], [x0, rc + 0.012, R + 0.035], [x0, rc, R + 0.08], [x0, rc, R + 0.15],
      ]} />
    </group>
  );
}

function DcCables() {
  return (
    <group>
      <group position={[-0.14, 0, -0.04]} rotation={[0, 0.45, 0]}><Drum color="#b3261e" cable={M.red} labelSide={-1} /></group>
      <group position={[0.14, 0, -0.04]} rotation={[0, -0.45, 0]}><Drum color="#2a2d31" cable={M.plastic} labelSide={1} /></group>
    </group>
  );
}

/** A flat coil of single-core cable: loops packed in a small bundle, two short tails. */
class CoilCurve extends THREE.Curve<THREE.Vector3> {
  constructor(private R: number, private rc: number, private offs: [number, number][], private tail: number) { super(); }
  override getPoint(t: number, target = new THREE.Vector3()) {
    const { R, rc, offs, tail } = this;
    const K = offs.length, total = K * Math.PI * 2 - 0.7, ta = tail / R;
    const a = -ta + t * (total + 2 * ta);
    const at = (ang: number): [number, number] => {
      const aa = Math.min(Math.max(ang, 0), total);
      const k = Math.min(K - 1, Math.floor(aa / (Math.PI * 2)));
      const f = aa / (Math.PI * 2) - k;
      const n = Math.min(K - 1, k + 1);
      const s = THREE.MathUtils.smoothstep(f, 0.7, 1);
      const o = offs[k]!, p = offs[n]!;
      return [R + THREE.MathUtils.lerp(o[0], p[0], s) * rc, THREE.MathUtils.lerp(o[1], p[1], s) * rc];
    };
    if (a < 0) { const [r, y] = at(0); return target.set(r, y, a * R); }
    if (a > total) {
      const [r, y] = at(total), e = (a - total) * R;
      return target.set(r * Math.cos(total) - Math.sin(total) * e, y, r * Math.sin(total) + Math.cos(total) * e);
    }
    const [r, y] = at(a);
    return target.set(r * Math.cos(a), y, r * Math.sin(a));
  }
}
const COIL_OFFS: [number, number][] = [[-3, 1], [-1, 1], [1, 1], [3, 1], [2, 2.73], [0, 2.73], [-2, 2.73], [-1, 4.46], [1, 4.46], [0, 6.2]];

function Coil({ mat, R = 0.095, rc = 0.0028 }: { mat: THREE.Material; R?: number; rc?: number }) {
  const { g, ends } = useMemo(() => {
    const curve = new CoilCurve(R, rc, COIL_OFFS, 0.035);
    const g = new THREE.TubeGeometry(curve, 440, rc, 6, false);
    const up = new THREE.Vector3(0, 1, 0);
    const ends = [0, 1].map((t) => ({ p: curve.getPoint(t), q: new THREE.Quaternion().setFromUnitVectors(up, curve.getTangent(t).multiplyScalar(t ? 1 : -1)) }));
    return { g, ends };
  }, [R, rc]);
  useEffect(() => () => g.dispose(), [g]);
  return (
    <group>
      <mesh geometry={g} material={mat} />
      {ends.map((e, i) => (
        <group key={i} position={e.p} quaternion={e.q}>
          <mesh material={mat}><cylinderGeometry args={[rc, rc, 0.0004, 8]} /></mesh>
          <mesh position={[0, rc, 0]} material={M.copper}><cylinderGeometry args={[rc * 0.62, rc * 0.62, rc * 2, 8]} /></mesh>
        </group>
      ))}
      {/* three black cable ties around the bundle */}
      {[1.3, 3.4, 5.4].map((a) => (
        <group key={a} position={[R * Math.cos(a), 3.6 * rc, R * Math.sin(a)]} rotation={[0, -a, 0]}>
          <mesh scale={[1, 0.86, 1]} material={M.plastic}><torusGeometry args={[4.4 * rc, 0.0012, 5, 20]} /></mesh>
          <mesh position={[4.4 * rc + 0.0015, 0, 0]} material={M.plastic}><boxGeometry args={[0.004, 0.005, 0.005]} /></mesh>
        </group>
      ))}
    </group>
  );
}

function AcCables() {
  return (
    <group>
      <group position={[-0.215, 0, 0.0]} rotation={[0, 0.4, 0]}><Coil mat={M.brown} /></group>
      <group position={[0, 0, -0.03]} rotation={[0, 2.2, 0]}><Coil mat={M.blue} /></group>
      <group position={[0.215, 0, 0.0]} rotation={[0, 4.1, 0]}><Coil mat={earthMat()} /></group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* hand tools in a foam tray                                           */
/* ------------------------------------------------------------------ */

const sdHandle = once(() => new THREE.LatheGeometry(
  ([[0, 0], [0.0095, 0.001], [0.013, 0.008], [0.0138, 0.03], [0.013, 0.07], [0.0112, 0.09], [0.0075, 0.1], [0.0052, 0.104], [0, 0.104]] as const)
    .map(([x, y]) => new THREE.Vector2(x, y)), 18,
));

/** Insulated 1000 V screwdriver lying on its side along +X. */
function Screwdriver({ ph }: { ph?: boolean }) {
  return (
    <group rotation={[0, 0, -Math.PI / 2]}>
      <mesh geometry={sdHandle()} material={M.gripRed} />
      <mesh position={[0, 0.05, 0]} material={M.gripYellow}><cylinderGeometry args={[0.0139, 0.0139, 0.014, 18]} /></mesh>
      <mesh position={[0, 0.1415, 0]} material={M.gripRed}><cylinderGeometry args={[0.0033, 0.0036, 0.075, 10]} /></mesh>
      <mesh position={[0, 0.186, 0]} material={M.steel}><cylinderGeometry args={[0.0027, 0.0027, 0.014, 10]} /></mesh>
      {ph
        ? <mesh position={[0, 0.197, 0]} material={M.steel}><coneGeometry args={[0.0027, 0.008, 4]} /></mesh>
        : <mesh position={[0, 0.196, 0]} material={M.steel}><boxGeometry args={[0.0058, 0.008, 0.0011]} /></mesh>}
    </group>
  );
}

/** Plier-type tool (crimper or stripper) lying flat, jaws toward +X. */
function PlierTool({ grip, len, head, crimp }: { grip: THREE.Material; len: number; head: number; crimp?: boolean }) {
  const hl = len - head, ang = 0.085;
  return (
    <group position={[0, 0.008, 0]}>
      {[-1, 1].map((s) => (
        <group key={s} rotation={[0, s * ang, 0]}>
          <mesh position={[-0.02, s * 0.0015, 0]} material={M.steel}><boxGeometry args={[0.04, 0.006, 0.012]} /></mesh>
          <RoundedBox args={[hl - 0.035, 0.015, 0.016]} radius={0.006} smoothness={3} position={[-(hl + 0.035) / 2, 0, 0]} material={grip} />
        </group>
      ))}
      <RoundedBox args={[head, 0.012, crimp ? 0.034 : 0.022]} radius={0.004} smoothness={2} position={[head / 2 - 0.004, 0, 0]} material={M.steel} />
      <mesh position={[head / 2, 0.0061, 0]} material={M.panel}><boxGeometry args={[head * 0.8, 0.0004, 0.0016]} /></mesh>
      {crimp
        ? [0.3, 0.5, 0.7].map((f) => <mesh key={f} position={[head * f, 0.0062, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.panel}><circleGeometry args={[0.0028 + f * 0.002, 14]} /></mesh>)
        : [0.35, 0.55, 0.75].map((f) => <mesh key={f} position={[head * f, 0.0062, 0]} rotation={[-Math.PI / 2, 0, 0]} material={M.panel}><circleGeometry args={[0.0012 + f * 0.0012, 10]} /></mesh>)}
      <mesh position={[0, 0.002, 0]} material={M.steel}><cylinderGeometry args={[0.0065, 0.0065, 0.014, 14]} /></mesh>
    </group>
  );
}

const spannerGeo = once(() => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.011); s.lineTo(0.085, -0.011); s.lineTo(0.1, -0.017); s.lineTo(0.118, -0.017); s.lineTo(0.118, -0.0065);
  s.lineTo(0.1, -0.0065); s.absarc(0.1, 0, 0.0065, -Math.PI / 2, Math.PI / 2, false); s.lineTo(0.118, 0.0065);
  s.lineTo(0.118, 0.017); s.lineTo(0.1, 0.017); s.lineTo(0.085, 0.011); s.lineTo(0, 0.011);
  s.absarc(0, 0, 0.011, Math.PI / 2, Math.PI * 1.5, false);
  const hole = new THREE.Path(); hole.absarc(0.004, 0, 0.004, 0, Math.PI * 2, true); s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.005, bevelEnabled: true, bevelSize: 0.0008, bevelThickness: 0.0008, bevelSegments: 1, curveSegments: 10 });
  g.rotateX(-Math.PI / 2);
  return g;
});

/** Torque wrench lying flat, head toward +X. */
function TorqueWrench() {
  const scale = useCanvasTexture(256, 48, (ctx, w, h) => {
    ctx.fillStyle = '#e9ecef'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#20262c';
    for (let i = 0; i <= 20; i++) ctx.fillRect(10 + i * 11.6, 0, 2, i % 5 ? h * 0.35 : h * 0.6);
    text(ctx, 'N·m', w - 26, h * 0.72, 18, { color: '#20262c', weight: 700, align: 'center' });
  }, []);
  return (
    <group position={[0, 0.013, 0]}>
      <mesh position={[-0.15, 0, 0]} rotation={rx} material={ribbed}><cylinderGeometry args={[0.013, 0.012, 0.11, 14]} /></mesh>
      <mesh position={[-0.209, 0, 0]} rotation={rx} material={M.plastic}><cylinderGeometry args={[0.009, 0.013, 0.008, 14]} /></mesh>
      <mesh position={[-0.02, -0.003, 0]} rotation={rx} material={M.steel}><cylinderGeometry args={[0.0095, 0.0095, 0.15, 16]} /></mesh>
      <mesh position={[-0.04, 0.0066, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.07, 0.012]} /><meshStandardMaterial map={scale} roughness={0.4} /></mesh>
      <mesh position={[0.075, -0.004, 0]} material={M.steel}><boxGeometry args={[0.05, 0.01, 0.014]} /></mesh>
      <mesh position={[0.105, -0.004, 0]} material={M.steel}><cylinderGeometry args={[0.017, 0.017, 0.016, 24]} /></mesh>
      <mesh position={[0.105, 0.0045, 0]} material={M.plasticGrey}><boxGeometry args={[0.006, 0.002, 0.018]} /></mesh>
    </group>
  );
}

function Tools() {
  return (
    <group>
      <RoundedBox args={[0.64, 0.024, 0.36]} radius={0.008} smoothness={2} position={[0, 0.012, 0]} material={M.foam} />
      <group position={[0, 0.024, 0]}>
        <group position={[0.06, 0, -0.125]}><TorqueWrench /></group>
        <group position={[-0.05, 0, -0.045]}><PlierTool grip={M.gripRed} len={0.25} head={0.065} crimp /></group>
        <group position={[0.21, 0, -0.045]}><PlierTool grip={M.toolBlue} len={0.19} head={0.05} /></group>
        <group position={[-0.29, 0.0138, 0.045]}><Screwdriver /></group>
        <group position={[-0.29, 0.0138, 0.11]}><Screwdriver ph /></group>
        <mesh geometry={spannerGeo()} position={[0.02, 0.0008, 0.055]} material={M.toolBlue} />
        <mesh geometry={spannerGeo()} position={[0.02, 0.0008, 0.115]} material={M.toolBlue} />
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* mounting structure                                                  */
/* ------------------------------------------------------------------ */

/** Hex bolt with washer and nut, lying along X. */
function Bolt({ mat = galvMat() }: { mat?: THREE.Material }) {
  return (
    <group position={[0, 0.0085, 0]}>
      <mesh rotation={rx} material={mat}><cylinderGeometry args={[0.0085, 0.0085, 0.006, 6]} /></mesh>
      <mesh position={[0.025, 0, 0]} rotation={rx} material={mat}><cylinderGeometry args={[0.004, 0.004, 0.044, 10]} /></mesh>
      <mesh position={[0.026, 0, 0]} rotation={rx} material={mat}><cylinderGeometry args={[0.0085, 0.0085, 0.0015, 18]} /></mesh>
      <mesh position={[0.032, 0, 0]} rotation={rx} material={mat}><cylinderGeometry args={[0.0078, 0.0078, 0.0065, 6]} /></mesh>
    </group>
  );
}

const strutGeo = once(() => {
  const a = 0.0205, h = 0.041, t = 0.0025, l = 0.011, lip = 0.007;
  return extrudeX([
    [-a, 0], [a, 0], [a, h], [l, h], [l, h - lip], [l + t, h - lip], [l + t, h - t], [a - t, h - t], [a - t, t],
    [-a + t, t], [-a + t, h - t], [-l - t, h - t], [-l - t, h - lip], [-l, h - lip], [-l, h], [-a, h],
  ], 0.9, 0.0004);
});
const angleGeo = once(() => extrudeX([[-0.02, 0], [0.02, 0], [0.02, 0.004], [-0.016, 0.004], [-0.016, 0.04], [-0.02, 0.04]], 0.7, 0.0004));

/** Hot-dip galvanised strut channel (41 x 41 mm), equal angle (40 x 40 x 4 mm) and fixings. */
function Galvanized() {
  return (
    <group>
      <mesh geometry={strutGeo()} position={[0, 0, -0.07]} material={galvMat()} />
      <mesh geometry={angleGeo()} position={[-0.05, 0, 0.03]} material={galvMat()} />
      {[0.16, 0.24].map((x) => <group key={x} position={[x, 0, 0.12]}><Bolt /></group>)}
      <mesh position={[-0.25, 0.005, 0.12]} material={galvMat()}><boxGeometry args={[0.04, 0.01, 0.02]} /></mesh>
    </group>
  );
}

/** Slotted (perforated) steel angle: long slot + round hole repeating every 45 mm (alpha-cut, no extra polygons). */
const slotMats = new Map<number, THREE.MeshStandardMaterial>();
function slotMat(len: number) {
  const rep = Math.round(len / 0.045);
  let mt = slotMats.get(rep);
  if (!mt) {
    const alphaMap = canvasTex(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.roundRect(10, h / 2 - 14, 62, 28, 14); ctx.fill();
      ctx.beginPath(); ctx.arc(100, h / 2, 12, 0, Math.PI * 2); ctx.fill();
    }, { color: false, repeat: [rep, 1] });
    mt = new THREE.MeshStandardMaterial({ color: '#a7b0b8', roughness: 0.42, metalness: 0.6, alphaMap, alphaTest: 0.5, side: THREE.DoubleSide });
    slotMats.set(rep, mt);
  }
  return mt;
}
function SlottedAngle({ len }: { len: number }) {
  const mt = slotMat(len);
  return (
    <group>
      <mesh position={[0, 0.001, 0]} material={mt}><boxGeometry args={[len, 0.002, 0.04]} /></mesh>
      <mesh position={[0, 0.021, -0.019]} material={mt}><boxGeometry args={[len, 0.04, 0.002]} /></mesh>
    </group>
  );
}
function SlottedSteel() {
  return (
    <group>
      <group position={[0, 0, -0.07]}><SlottedAngle len={0.9} /></group>
      <group position={[-0.2, 0, 0.02]}><SlottedAngle len={0.45} /></group>
      <mesh position={[0.2, 0.001, 0.035]} material={slotMat(0.45)}><boxGeometry args={[0.45, 0.002, 0.035]} /></mesh>
      {[0.12, 0.2].map((x) => <group key={x} position={[x, 0, 0.12]}><Bolt mat={M.zinc} /></group>)}
    </group>
  );
}

const railGeo = once(() => extrudeX([
  [-0.02, 0], [0.02, 0], [0.02, 0.04], [0.007, 0.04], [0.007, 0.036], [0.012, 0.036], [0.012, 0.03],
  [-0.012, 0.03], [-0.012, 0.036], [-0.007, 0.036], [-0.007, 0.04], [-0.02, 0.04],
], 0.42, 0.0004));
const midClampGeo = once(() => extrudeZ(shape([[-0.016, 0.081], [0.016, 0.081], [0.016, 0.075], [0.0045, 0.075], [0.0045, 0.045], [-0.0045, 0.045], [-0.0045, 0.075], [-0.016, 0.075]]), 0.045, 0.0006));
const endClampGeo = once(() => extrudeZ(shape([[-0.17, 0.04], [-0.151, 0.04], [-0.151, 0.075], [-0.141, 0.075], [-0.141, 0.081], [-0.17, 0.081]]), 0.045, 0.0006));

function SocketBolt({ position }: { position: V3 }) {
  return (
    <group position={position}>
      <mesh material={M.steel}><cylinderGeometry args={[0.0065, 0.0065, 0.005, 18]} /></mesh>
      <mesh position={[0, 0.0026, 0]} rotation={[-Math.PI / 2, 0, 0]} material={M.panel}><circleGeometry args={[0.003, 6]} /></mesh>
    </group>
  );
}

/** Aluminium rail with two framed module edges held by one mid clamp and two end clamps; a spare pair in front. */
function Clamps() {
  const stub = (x0: number, x1: number) => (
    <group position={[(x0 + x1) / 2, 0.0575, 0]}>
      <RoundedBox args={[x1 - x0, 0.035, 0.16]} radius={0.002} smoothness={2} material={M.alu} />
      <mesh position={[0, 0.0176, 0]} rotation={[-Math.PI / 2, 0, 0]} material={cellsMat()}><planeGeometry args={[x1 - x0 - 0.03, 0.15]} /></mesh>
    </group>
  );
  return (
    <group>
      <mesh geometry={railGeo()} material={M.alu} />
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.2115, 0.02, 0]} material={M.plastic}><boxGeometry args={[0.003, 0.04, 0.04]} /></mesh>)}
      {stub(-0.151, -0.011)}
      {stub(0.011, 0.151)}
      <mesh geometry={midClampGeo()} material={M.aluMatt} />
      <SocketBolt position={[0, 0.0835, 0]} />
      <mesh geometry={endClampGeo()} material={M.aluMatt} />
      <SocketBolt position={[-0.1605, 0.0835, 0]} />
      <group scale={[-1, 1, 1]}><mesh geometry={endClampGeo()} material={M.aluMatt} /></group>
      <SocketBolt position={[0.1605, 0.0835, 0]} />
      {/* spare clamps */}
      <group position={[0.09, -0.045, 0.12]}><mesh geometry={midClampGeo()} material={M.aluMatt} /><SocketBolt position={[0, 0.0835, 0]} /></group>
      <group position={[0.08, -0.04, 0.12]}><mesh geometry={endClampGeo()} material={M.aluMatt} /><SocketBolt position={[-0.1605, 0.0835, 0]} /></group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* DIN-rail devices (real size, enlarged with SCALE like the photo models) */
/* ------------------------------------------------------------------ */

/** Standard modular profile: 18 mm per module, 88 mm tall, 46 mm rear body, 45 mm front shoulder, 68 mm deep. */
const DINP = { mw: 0.018, H: 0.088, Dr: 0.046, D: 0.068, sh: 0.045 };

/** Rear body + front shoulder for `n` modules, on a short DIN rail; children are placed in the same frame. */
function DinBody({ n, body, shoulder = body, children }: { n: number; body: THREE.Material; shoulder?: THREE.Material; children?: ReactNode }) {
  const { mw, H, Dr, D, sh } = DINP;
  const W = n * mw, zb = -D / 2;
  return (
    <group>
      <group position={[0, H / 2, zb]}><DinRail length={W + 0.012} /></group>
      {Array.from({ length: n }, (_, i) => (
        <group key={i} position={[(i - (n - 1) / 2) * mw, 0, 0]}>
          <RoundedBox args={[mw - 0.0004, H, Dr]} radius={0.0012} smoothness={2} position={[0, H / 2, zb + Dr / 2]} material={body} />
          <RoundedBox args={[mw - 0.0004, sh, D - Dr + 0.002]} radius={0.0012} smoothness={2} position={[0, H / 2, zb + Dr + (D - Dr) / 2 - 0.001]} material={shoulder} />
          {/* cable entry openings on top and bottom */}
          {[H + 0.0002, -0.0002].map((y) => (
            <mesh key={y} position={[0, y, zb + Dr * 0.62]} rotation={[y > 0 ? -Math.PI / 2 : Math.PI / 2, 0, 0]} material={DIN_HOLE}><planeGeometry args={[mw * 0.62, 0.012]} /></mesh>
          ))}
        </group>
      ))}
      {children}
    </group>
  );
}
const DIN_HOLE = new THREE.MeshStandardMaterial({ color: '#151719', roughness: 0.9 });

/** Terminal screws on the upper and lower tiers of every module. */
function DinScrews({ n, rows = ['top', 'bottom'] }: { n: number; rows?: ('top' | 'bottom')[] }) {
  const { mw, H, Dr, D, sh } = DINP;
  const zr = -D / 2 + Dr + 0.0002, tier = (H - sh) / 2;
  return (
    <group>
      {Array.from({ length: n }, (_, i) => rows.map((r) => (
        <group key={`${i}${r}`} position={[(i - (n - 1) / 2) * mw, r === 'top' ? H - tier * 0.52 : tier * 0.52, zr]}>
          <TerminalScrew r={0.0032} hole={0.0042} />
        </group>
      )))}
    </group>
  );
}

/** Two-pole AC miniature circuit breaker, C32, 6 kA. Real size 36 x 88 x 68 mm. */
function AcBreaker() {
  const { mw, H, D, sh } = DINP;
  const W = 2 * mw, zf = D / 2 + 0.0002;
  const face = useCanvasTexture(320, 400, (ctx, w, h) => {
    const X = (x: number) => (x / W + 0.5) * w, Y = (y: number) => (0.5 - (y - H / 2) / sh) * h;
    [-1, 1].forEach((s) => {
      const cx = X((s * mw) / 2);
      ctx.fillStyle = '#26292d'; ctx.beginPath(); ctx.roundRect(cx - 26, Y(H / 2 + 0.008), 52, 0.018 * (h / sh), 6); ctx.fill();   // toggle slot
      text(ctx, 'I ON', cx, Y(H / 2 + 0.0168), 15, { color: '#3a3f45', weight: 700, align: 'center' });
      text(ctx, 'O OFF', cx, Y(H / 2 - 0.0125), 15, { color: '#3a3f45', weight: 700, align: 'center' });
      ctx.fillStyle = '#c4261d'; ctx.fillRect(cx - 16, Y(H / 2 + 0.0205), 32, 10);                                         // contact indicator: red = closed
    });
    text(ctx, 'C32', X(-mw / 2), Y(H / 2 - 0.0175), 40, { color: '#1d2125', weight: 700, align: 'center' });
    ctx.strokeStyle = '#1d2125'; ctx.lineWidth = 3; ctx.strokeRect(X(mw / 2) - 40, Y(H / 2 - 0.0175) - 17, 80, 34);
    text(ctx, '6000', X(mw / 2), Y(H / 2 - 0.0175), 24, { color: '#1d2125', weight: 700, align: 'center' });
    text(ctx, '230/400 V~', w / 2, Y(H / 2 - 0.0212), 15, { color: '#4a5058', weight: 600, align: 'center' });
  }, []);
  const tiers = useCanvasTexture(256, 64, (ctx, w, h) => {
    text(ctx, '1', w * 0.25, h / 2, 30, { color: '#4a5058', weight: 700, align: 'center' });
    text(ctx, '3', w * 0.75, h / 2, 30, { color: '#4a5058', weight: 700, align: 'center' });
  }, []);
  const zr = -D / 2 + DINP.Dr + 0.0003;
  return (
    <DinBody n={2} body={M.din}>
      <DinScrews n={2} />
      <Decal map={face} w={W - 0.001} h={sh - 0.001} position={[0, H / 2, zf]} />
      <Decal map={tiers} w={W - 0.002} h={0.008} position={[0, H - 0.0045, zr]} />
      {/* toggles (ON = up) joined by a handle tie */}
      {[-1, 1].map((s) => (
        <group key={s} position={[(s * mw) / 2, H / 2 + 0.003, zf - 0.002]} rotation={[-0.45, 0, 0]}>
          <RoundedBox args={[0.0085, 0.011, 0.009]} radius={0.0018} smoothness={2} position={[0, 0.002, 0.0035]} material={M.plasticGrey} />
        </group>
      ))}
      <mesh position={[0, H / 2 + 0.0075, zf + 0.0045]} rotation={rx} material={M.plasticGrey}><cylinderGeometry args={[0.0014, 0.0014, mw - 0.004, 10]} /></mesh>
    </DinBody>
  );
}

/** DC surge protective device, Type 2, 1000 V DC: three plug-in modules (+, PE, −). Real size 54 x 88 x 68 mm. */
function Spd() {
  const { mw, H, D, sh } = DINP;
  const W = 3 * mw, zf = D / 2 + 0.0002, zr = -D / 2 + DINP.Dr + 0.0003;
  const face = useCanvasTexture(420, 360, (ctx, w, h) => {
    const cw = w / 3;
    for (let i = 0; i < 3; i++) {
      const cx = cw * (i + 0.5);
      ctx.fillStyle = '#7a8088'; ctx.fillRect(cw * i + cw * 0.12, h * 0.07, cw * 0.76, 3);
      ctx.fillStyle = '#1f2327'; ctx.beginPath(); ctx.roundRect(cx - 30, h * 0.13, 60, 40, 6); ctx.fill();   // status window
      ctx.fillStyle = '#3fbf4f'; ctx.beginPath(); ctx.roundRect(cx - 24, h * 0.13 + 6, 48, 28, 4); ctx.fill();
      text(ctx, 'Type 2', cx, h * 0.42, 22, { color: '#1d2125', weight: 700, align: 'center' });
      text(ctx, 'Uc 1000V', cx, h * 0.56, 16, { color: '#1d2125', weight: 700, align: 'center' });
      dcSym(ctx, cx - 14, h * 0.64, 28, '#1d2125');
      text(ctx, 'In 20kA', cx, h * 0.75, 15, { color: '#4a5058', weight: 600, align: 'center' });
      text(ctx, 'Imax 40kA', cx, h * 0.86, 15, { color: '#4a5058', weight: 600, align: 'center' });
    }
  }, []);
  const tiers = useCanvasTexture(384, 64, (ctx, w, h) => {
    text(ctx, '+', w / 6, h / 2, 40, { color: '#c4261d', weight: 700, align: 'center' });
    text(ctx, 'PE', w / 2, h / 2, 30, { color: '#2f8a3d', weight: 700, align: 'center' });
    text(ctx, '−', (w * 5) / 6, h / 2, 40, { color: '#1d2125', weight: 700, align: 'center' });
  }, []);
  return (
    <DinBody n={3} body={M.dinGrey} shoulder={M.din}>
      <DinScrews n={3} rows={['top']} />
      <DinScrews n={1} rows={['bottom']} />
      <Decal map={face} w={W - 0.001} h={sh - 0.001} position={[0, H / 2, zf]} />
      <Decal map={tiers} w={W - 0.002} h={0.009} position={[0, H - 0.0048, zr]} />
      {/* grip grooves on top of each plug-in module */}
      {[-1, 0, 1].map((i) => <mesh key={i} position={[i * mw, H / 2 + sh / 2 + 0.0003, D / 2 - 0.006]} rotation={[-Math.PI / 2, 0, 0]} material={M.dinGrey}><planeGeometry args={[mw * 0.7, 0.004]} /></mesh>)}
    </DinBody>
  );
}

/** Two-pole 10 x 38 mm PV fuse holder, 1000 V DC, 25 A gPV fuses. Pole 2 is swung open to show its fuse. */
function FuseHolder() {
  const { mw, H, Dr, D, sh } = DINP;
  const zb = -D / 2, zr = zb + Dr, zf = D / 2;
  const front = useCanvasTexture(128, 320, (ctx, w) => {
    ctx.fillStyle = '#2a2f35'; ctx.beginPath(); ctx.roundRect(14, 22, w - 28, 60, 8); ctx.fill();
    text(ctx, '1000V', w / 2, 44, 20, { color: '#e9ecef', weight: 700, align: 'center' });
    dcSym(ctx, w / 2 - 14, 66, 28, '#e9ecef');
    text(ctx, 'gPV', w / 2, 130, 24, { color: '#2a2f35', weight: 700, align: 'center' });
    text(ctx, '10×38', w / 2, 162, 20, { color: '#4a5058', weight: 600, align: 'center' });
    ctx.fillStyle = '#3a3f45';
    for (let i = 0; i < 5; i++) ctx.fillRect(22, 220 + i * 16, w - 44, 6);           // finger grip ribs
  }, []);
  const fuseTex = useCanvasTexture(128, 128, (ctx, w, h) => {
    // print runs along the cartridge (canvas Y = cartridge length), on the side that faces out
    ctx.fillStyle = '#f0ece2'; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate(w * 0.25, h / 2); ctx.rotate(-Math.PI / 2);
    text(ctx, 'gPV 25A', 0, -9, 17, { color: '#2a2f35', weight: 700, align: 'center' });
    text(ctx, '1000V DC', 0, 10, 13, { color: '#2a2f35', weight: 600, align: 'center' });
    ctx.restore();
  }, []);
  const carrier = (open: boolean) => (
    // hinge at the bottom front edge of the shoulder; opening swings the top forward and down
    <group position={[0, H / 2 - sh / 2, zf]} rotation={[open ? 1.05 : 0, 0, 0]}>
      <RoundedBox args={[mw - 0.0006, sh, 0.004]} radius={0.0012} smoothness={2} position={[0, sh / 2, -0.002]} material={M.dinGrey} />
      <Decal map={front} w={mw - 0.002} h={sh - 0.002} position={[0, sh / 2, 0.0003]} />
      {[-1, 1].map((s) => <mesh key={s} position={[s * (mw / 2 - 0.0012), sh / 2, -0.008]} material={M.dinGrey}><boxGeometry args={[0.0014, sh - 0.002, 0.009]} /></mesh>)}
      {!open && <mesh position={[0, sh - 0.001, -0.012]} material={M.dinGrey}><boxGeometry args={[mw - 0.0006, 0.002, 0.018]} /></mesh>}
      {/* the fuse cartridge clipped inside */}
      <group position={[0, sh / 2, -0.0105]}>
        <mesh>
          <cylinderGeometry args={[0.005, 0.005, 0.026, 18]} />
          <meshStandardMaterial map={fuseTex} roughness={0.65} />
        </mesh>
        {[-1, 1].map((s) => <mesh key={s} position={[0, s * 0.016, 0]} material={M.steel}><cylinderGeometry args={[0.0052, 0.0052, 0.007, 18]} /></mesh>)}
      </group>
    </group>
  );
  return (
    <group>
      <group position={[0, H / 2, zb]}><DinRail length={2 * mw + 0.012} /></group>
      {[-1, 1].map((s) => (
        <group key={s} position={[(s * mw) / 2, 0, 0]}>
          <RoundedBox args={[mw - 0.0004, H, Dr]} radius={0.0012} smoothness={2} position={[0, H / 2, zb + Dr / 2]} material={M.dinGrey} />
          {/* fuse clips in the open bay */}
          {[-1, 1].map((k) => <mesh key={k} position={[0, H / 2 + k * 0.016, zr + 0.003]} material={M.steel}><boxGeometry args={[0.008, 0.004, 0.006]} /></mesh>)}
          {carrier(s > 0)}
        </group>
      ))}
      <DinScrews n={2} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* measuring instruments                                               */
/* ------------------------------------------------------------------ */

/** Reflective segment-style LCD: big reading, unit, small annunciators. */
function MeterLcd({ w, h, main, unit, tag, bg = '#b9c4ab' }: { w: number; h: number; main: string; unit: string; tag?: string; bg?: string }) {
  const tex = useCanvasTexture(256, Math.round((256 * h) / w), (ctx, cw, ch) => {
    const g = ctx.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, bg); g.addColorStop(1, '#a3ae95');
    ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    const c = '#1a2112';
    text(ctx, main, cw * 0.74, ch * 0.58, ch * 0.62, { color: c, weight: 700, align: 'right', max: cw * 0.66 });
    text(ctx, unit, cw * 0.77, ch * 0.62, ch * 0.26, { color: c, weight: 700, align: 'left' });
    if (tag) text(ctx, tag, cw * 0.05, ch * 0.18, ch * 0.16, { color: c, weight: 700, align: 'left' });
  }, [main, unit, tag, bg]);
  return <mesh><planeGeometry args={[w, h]} /><meshStandardMaterial map={tex} roughness={0.25} /></mesh>;
}

/** Labels arranged around a rotary selector. */
function drawDial(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, labels: string[], from: number, to: number, size: number, color = '#e9ecef') {
  labels.forEach((t, i) => {
    const a = ((from + ((to - from) * i) / Math.max(1, labels.length - 1)) * Math.PI) / 180;
    dialLabel(ctx, t, cx + Math.cos(a) * r, cy - Math.sin(a) * r, size, color);
  });
}

/** Lean a handheld meter back on its tilt stand; returns the group props that rest it on the bench. */
const leanOn = (L: number, T: number, lean: number) => ({ rotation: [-lean, 0, 0] as V3, position: [0, (L / 2) * Math.cos(lean) + (T / 2) * Math.sin(lean), 0] as V3 });

/** Handheld digital multimeter in a rubber holster with its two test leads. Real size 92 x 188 x 46 mm. */
function Multimeter() {
  const Wb = 0.092, L = 0.188, T = 0.046, lean = 1.12, FW = 0.074, FH = 0.164;
  const dialY = -0.022, ptr = 2;               // pointer on the 3rd label (V DC)
  const labels = ['OFF', 'V~', 'V=', 'mV', 'Ω', 'Hz', 'µA', 'mA', 'A'];
  const face = useCanvasTexture(256, 568, (ctx, w, h) => {
    const X = (x: number) => (x / FW + 0.5) * w, Y = (y: number) => (0.5 - y / FH) * h, k = w / FW;
    ctx.fillStyle = '#2c3136'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#15181b'; ctx.beginPath(); ctx.roundRect(X(-0.034), Y(0.067), 0.068 * k, 0.04 * k, 10); ctx.fill();
    ['HOLD', 'RANGE', 'SEL', 'LIGHT'].forEach((t, i) => text(ctx, t, X(-0.027 + i * 0.018), Y(0.0105), 12, { color: '#cfd4d9', weight: 700, align: 'center' }));
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(0), Y(dialY), 0.0205 * k, 0, Math.PI * 2); ctx.stroke();
    drawDial(ctx, X(0), Y(dialY), 0.0285 * k, labels, 210, -30, 14);
    ['A', 'mA µA', 'COM', 'VΩ'].forEach((t, i) => text(ctx, t, X(-0.027 + i * 0.018), Y(-0.0535), 11, { color: i === 3 ? '#ff8a80' : '#e9ecef', weight: 700, align: 'center' }));
    text(ctx, 'CAT III 1000V', X(0), Y(-0.076), 12, { color: '#f0c419', weight: 700, align: 'center' });
  }, []);
  const ang = ((210 - (240 * ptr) / (labels.length - 1)) * Math.PI) / 180 - Math.PI / 2;
  const jacks = [-0.027, -0.009, 0.009, 0.027];
  const { rotation, position } = leanOn(L, T, lean);
  // world position of a point on the face (for the test leads)
  const onFace = (x: number, y: number, z: number): V3 => {
    const v = new THREE.Vector3(x, y, z).applyEuler(new THREE.Euler(...rotation)).add(new THREE.Vector3(...position));
    return [v.x, v.y, v.z];
  };
  const com = onFace(0.009, -0.064, T / 2 + 0.004), vo = onFace(0.027, -0.064, T / 2 + 0.004);
  const rl = 0.0022;
  return (
    <group>
      <group rotation={rotation} position={position}>
        <RoundedBox args={[Wb, L, T]} radius={0.013} smoothness={3} material={M.orangeRubber} />
        <RoundedBox args={[FW + 0.004, FH + 0.004, 0.004]} radius={0.004} smoothness={2} position={[0, 0, T / 2 - 0.0005]} material={M.meterBody} />
        <mesh position={[0, 0, T / 2 + 0.0016]}><planeGeometry args={[FW, FH]} /><meshStandardMaterial map={face} roughness={0.55} /></mesh>
        <group position={[0, 0.047, T / 2 + 0.0019]}><MeterLcd w={0.062} h={0.034} main="24.71" unit="V" tag="AUTO  DC" /></group>
        {[0, 1, 2, 3].map((i) => <RoundedBox key={i} args={[0.013, 0.0065, 0.003]} radius={0.0012} smoothness={2} position={[-0.027 + i * 0.018, 0.0175, T / 2 + 0.0025]} material={M.key} />)}
        <group position={[0, dialY, T / 2 + 0.0016]}>
          <mesh position={[0, 0, 0.0035]} rotation={[Math.PI / 2, 0, 0]} material={M.plastic}><cylinderGeometry args={[0.019, 0.0195, 0.007, 32]} /></mesh>
          <group rotation={[0, 0, ang]}>
            <RoundedBox args={[0.0075, 0.034, 0.006]} radius={0.002} smoothness={2} position={[0, 0, 0.009]} material={M.plasticGrey} />
            <mesh position={[0, 0.0135, 0.0121]} material={M.white}><boxGeometry args={[0.0018, 0.006, 0.0003]} /></mesh>
          </group>
        </group>
        {jacks.map((x, i) => (
          <group key={x} position={[x, -0.064, T / 2 + 0.0016]}>
            <mesh position={[0, 0, 0.0012]} rotation={[Math.PI / 2, 0, 0]} material={i === 3 ? M.red : M.plastic}><cylinderGeometry args={[0.0048, 0.0048, 0.0024, 16]} /></mesh>
            <mesh position={[0, 0, 0.0025]} material={M.panel}><circleGeometry args={[0.0024, 12]} /></mesh>
          </group>
        ))}
        {/* tilt stand behind */}
        <mesh position={[0, -0.005, -T / 2 - 0.001]} rotation={[-0.55, 0, 0]} material={M.plasticGrey}><boxGeometry args={[0.06, 0.11, 0.003]} /></mesh>
      </group>
      {/* test leads: plugged in, one gentle loop each, probes lying beside the meter */}
      {([[com, M.plastic, -0.078], [vo, M.red, 0.078]] as const).map(([p, mat, x]) => (
        <group key={x}>
          <mesh position={[p[0], p[1] + 0.004, p[2] + 0.002]} rotation={[-0.45, 0, 0]} material={mat}><cylinderGeometry args={[0.0042, 0.0042, 0.014, 12]} /></mesh>
          <Cable r={rl} mat={mat} seg={48} pts={[
            [p[0], p[1] + 0.01, p[2] + 0.005], [p[0], p[1] + 0.016, p[2] + 0.022], [p[0] + (x - p[0]) * 0.35, 0.012, 0.105],
            [p[0] + (x - p[0]) * 0.8, rl, 0.112], [x, rl, 0.096],
          ]} />
          <group position={[x, 0.0062, 0.09]}>
            <mesh position={[0, 0, -0.055]} rotation={[Math.PI / 2, 0, 0]} material={mat}><cylinderGeometry args={[0.0042, 0.0058, 0.11, 14]} /></mesh>
            <mesh position={[0, 0, -0.088]} rotation={[Math.PI / 2, 0, 0]} material={mat}><cylinderGeometry args={[0.0082, 0.0082, 0.004, 16]} /></mesh>
            <mesh position={[0, 0, -0.118]} rotation={[Math.PI / 2, 0, 0]} material={M.steel}><cylinderGeometry args={[0.0016, 0.0011, 0.02, 8]} /></mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

const jawGeo = once(() => {
  const ro = 0.033, ri = 0.019, gap = 0.07;
  const s = new THREE.Shape();
  s.absarc(0, 0, ro, Math.PI / 2 + gap, Math.PI / 2 - gap + Math.PI * 2, false);
  s.absarc(0, 0, ri, Math.PI / 2 - gap + Math.PI * 2, Math.PI / 2 + gap, true);
  s.closePath();
  return extrudeZ(s, 0.022, 0.003, 24);
});

/** Clamp meter (AC/DC current), lying on the bench. Real size 76 x 240 x 40 mm. */
function ClampMeter() {
  const Wb = 0.072, Lb = 0.16, T = 0.036, FW = 0.056, FH = 0.118, dialY = -0.026;
  const labels = ['OFF', 'A~', 'A=', 'V~', 'V=', 'Ω'];
  const face = useCanvasTexture(220, 464, (ctx, w, h) => {
    const X = (x: number) => (x / FW + 0.5) * w, Y = (y: number) => (0.5 - y / FH) * h, k = w / FW;
    ctx.fillStyle = '#2c3136'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#15181b'; ctx.beginPath(); ctx.roundRect(X(-0.026), Y(0.044), 0.052 * k, 0.031 * k, 10); ctx.fill();
    ['HOLD', 'ZERO'].forEach((t, i) => text(ctx, t, X(-0.012 + i * 0.024), Y(-0.0002), 13, { color: '#cfd4d9', weight: 700, align: 'center' }));
    drawDial(ctx, X(0), Y(dialY), 0.0205 * k, labels, 180, 0, 14);
    ['COM', 'VΩ'].forEach((t, i) => text(ctx, t, X(-0.012 + i * 0.024), Y(-0.0455), 12, { color: i ? '#ff8a80' : '#e9ecef', weight: 700, align: 'center' }));
    text(ctx, 'CAT III 600V', X(0), Y(-0.055), 12, { color: '#f0c419', weight: 700, align: 'center' });
  }, []);
  const ang = ((180 - (180 * 2) / (labels.length - 1)) * Math.PI) / 180 - Math.PI / 2;
  return (
    <group rotation={[0, 0.25, 0]}>
      <group rotation={[-Math.PI / 2, 0, 0]} position={[0, T / 2, 0.02]}>
        <RoundedBox args={[Wb, Lb, T]} radius={0.012} smoothness={3} position={[0, -0.02, 0]} material={M.orangeRubber} />
        <RoundedBox args={[FW + 0.004, FH + 0.004, 0.004]} radius={0.004} smoothness={2} position={[0, -0.03, T / 2 - 0.0005]} material={M.meterBody} />
        <mesh position={[0, -0.03, T / 2 + 0.0016]}><planeGeometry args={[FW, FH]} /><meshStandardMaterial map={face} roughness={0.55} /></mesh>
        <group position={[0, -0.03 + 0.0285, T / 2 + 0.0019]}><MeterLcd w={0.048} h={0.027} main="128.4" unit="A" tag="DC" /></group>
        {[0, 1].map((i) => <RoundedBox key={i} args={[0.016, 0.0065, 0.003]} radius={0.0012} smoothness={2} position={[-0.012 + i * 0.024, -0.03 + 0.007, T / 2 + 0.0025]} material={M.key} />)}
        <group position={[0, -0.03 + dialY, T / 2 + 0.0016]}>
          <mesh position={[0, 0, 0.003]} rotation={[Math.PI / 2, 0, 0]} material={M.plastic}><cylinderGeometry args={[0.0135, 0.014, 0.006, 28]} /></mesh>
          <group rotation={[0, 0, ang]}><RoundedBox args={[0.006, 0.025, 0.005]} radius={0.0018} smoothness={2} position={[0, 0, 0.0075]} material={M.plasticGrey} /></group>
        </group>
        {[-0.012, 0.012].map((x, i) => (
          <group key={x} position={[x, -0.03 - 0.051, T / 2 + 0.0016]}>
            <mesh position={[0, 0, 0.0012]} rotation={[Math.PI / 2, 0, 0]} material={i ? M.red : M.plastic}><cylinderGeometry args={[0.0045, 0.0045, 0.0024, 16]} /></mesh>
            <mesh position={[0, 0, 0.0025]} material={M.panel}><circleGeometry args={[0.0022, 12]} /></mesh>
          </group>
        ))}
        {/* hand guard, jaw and opening trigger */}
        <RoundedBox args={[Wb + 0.008, 0.008, T + 0.004]} radius={0.003} smoothness={2} position={[0, Lb / 2 - 0.02 + 0.002, 0]} material={M.plastic} />
        <mesh geometry={jawGeo()} position={[0, Lb / 2 - 0.02 + 0.036, 0]} material={M.plastic} />
        <RoundedBox args={[0.012, 0.03, 0.02]} radius={0.004} smoothness={2} position={[Wb / 2 + 0.004, Lb / 2 - 0.045, 0]} material={M.plasticGrey} />
      </group>
    </group>
  );
}

/** Power quality analyzer with colour screen, keypad and three flexible current loops. Real size 130 x 240 x 60 mm. */
function PowerAnalyzer() {
  const Wb = 0.13, L = 0.24, T = 0.058, lean = 1.12, FW = 0.112, FH = 0.212;
  const tft = useCanvasTexture(320, 240, (ctx, w, h) => {
    ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1d3a66'; ctx.fillRect(0, 0, w, 24);
    text(ctx, 'L1  ·  50.0 Hz', 10, 12, 15, { color: '#e9ecef', weight: 700, align: 'left' });
    text(ctx, '12:40', w - 10, 12, 15, { color: '#e9ecef', weight: 700, align: 'right' });
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(0, 30 + i * 22); ctx.lineTo(w, 30 + i * 22); ctx.stroke(); }
    const wave = (amp: number, ph: number, color: string) => {
      ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.beginPath();
      for (let x = 0; x <= w; x += 4) { const y = 74 - amp * Math.sin((x / w) * Math.PI * 4 + ph); if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.stroke();
    };
    wave(36, 0, '#ffd24a'); wave(22, -0.3, '#4ad8ff');
    const rows: [string, string][] = [['V', '231.4'], ['A', '14.2'], ['kW', '3.21'], ['PF', '0.97'], ['THD', '3.8 %'], ['kWh', '182.6']];
    rows.forEach(([k2, v], i) => {
      const x = (i % 2) * (w / 2) + 10, y = 142 + Math.floor(i / 2) * 32;
      text(ctx, k2, x, y, 17, { color: '#8fa3bd', weight: 700, align: 'left' });
      text(ctx, v, x + w / 2 - 22, y, 20, { color: '#ffffff', weight: 700, align: 'right' });
    });
  }, []);
  const face = useCanvasTexture(256, 486, (ctx, w, h) => {
    const X = (x: number) => (x / FW + 0.5) * w, Y = (y: number) => (0.5 - y / FH) * h;
    ctx.fillStyle = '#2c3136'; ctx.fillRect(0, 0, w, h);
    ['F1', 'F2', 'F3', 'F4'].forEach((t, i) => text(ctx, t, X(-0.036 + i * 0.024), Y(-0.008), 13, { color: '#cfd4d9', weight: 700, align: 'center' }));
    text(ctx, 'CAT IV 600V', X(0), Y(-0.096), 13, { color: '#f0c419', weight: 700, align: 'center' });
  }, []);
  const { rotation, position } = leanOn(L, T, lean);
  const loopCols = [M.red, M.yellow, M.blue];
  return (
    <group>
      <group rotation={rotation} position={position}>
        <RoundedBox args={[Wb, L, T]} radius={0.016} smoothness={3} material={M.orangeRubber} />
        <RoundedBox args={[FW + 0.004, FH + 0.004, 0.004]} radius={0.005} smoothness={2} position={[0, 0, T / 2 - 0.0005]} material={M.meterBody} />
        <mesh position={[0, 0, T / 2 + 0.0016]}><planeGeometry args={[FW, FH]} /><meshStandardMaterial map={face} roughness={0.55} /></mesh>
        <mesh position={[0, 0.045, T / 2 + 0.0019]}><planeGeometry args={[0.094, 0.0705]} /><meshBasicMaterial map={tft} toneMapped={false} /></mesh>
        {Array.from({ length: 12 }, (_, i) => (
          <RoundedBox key={i} args={[0.018, 0.0115, 0.004]} radius={0.0018} smoothness={2}
            position={[-0.036 + (i % 4) * 0.024, -0.024 - Math.floor(i / 4) * 0.02, T / 2 + 0.0028]}
            material={i === 8 ? M.green : M.key} />
        ))}
        {/* measurement inputs on the top end */}
        {[-0.045, -0.027, -0.009, 0.009].map((x, i) => (
          <mesh key={x} position={[x, L / 2 + 0.001, 0]} material={[M.red, M.yellow, M.blue, M.plastic][i]}><cylinderGeometry args={[0.0048, 0.0048, 0.004, 14]} /></mesh>
        ))}
        {[0.026, 0.042].map((x) => <mesh key={x} position={[x, L / 2 + 0.001, 0]} material={M.plastic}><cylinderGeometry args={[0.0065, 0.0065, 0.004, 16]} /></mesh>)}
        <mesh position={[0, -0.01, -T / 2 - 0.001]} rotation={[-0.55, 0, 0]} material={M.plasticGrey}><boxGeometry args={[0.09, 0.14, 0.003]} /></mesh>
      </group>
      {/* flexible current loops laid out neatly beside the analyzer */}
      {([[-0.13, -0.06], [-0.13, 0.03], [0.13, -0.015]] as const).map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.0045, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.plastic}><torusGeometry args={[0.034, 0.0045, 8, 40]} /></mesh>
          <mesh position={[0, 0.0046, 0]} rotation={[Math.PI / 2, 0, 1.2]} material={loopCols[i]}><torusGeometry args={[0.034, 0.0048, 8, 6, 0.35]} /></mesh>
          <RoundedBox args={[0.016, 0.012, 0.02]} radius={0.003} smoothness={2} position={[0, 0.006, 0.042]} material={M.plasticGrey} />
          <Cable r={0.0022} mat={M.plastic} seg={2} pts={[[0, 0.004, 0.052], [0, 0.004, 0.072]]} />
          <mesh position={[0, 0.005, 0.078]} rotation={[Math.PI / 2, 0, 0]} material={loopCols[i]}><cylinderGeometry args={[0.0055, 0.0055, 0.012, 14]} /></mesh>
        </group>
      ))}
    </group>
  );
}

/** Insulation resistance tester (up to 1000 V) in a rugged case with carrying handle. Real size 220 x 110 x 160 mm. */
function InsulationTester() {
  const W = 0.22, H = 0.1, D = 0.16, PW = 0.196, PD = 0.136;
  const dial = { x: 0.055, z: -0.012 }, testBtn = { x: 0.055, z: 0.045 };
  const top = useCanvasTexture(512, 355, (ctx, w, h) => {
    const X = (x: number) => (x / PW + 0.5) * w, Z = (z: number) => (z / PD + 0.5) * h, k = w / PW;
    ctx.fillStyle = '#2c3136'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#15181b'; ctx.beginPath(); ctx.roundRect(X(-0.092), Z(-0.058), 0.096 * k, 0.058 * k, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(X(dial.x), Z(dial.z), 0.026 * k, 0, Math.PI * 2); ctx.stroke();
    drawDial(ctx, X(dial.x), Z(dial.z), 0.035 * k, ['OFF', 'V~', '250V', '500V', '1000V', 'Ω'], 200, -20, 17);
    ctx.fillStyle = '#f0c419'; ctx.beginPath(); ctx.arc(X(testBtn.x), Z(testBtn.z), 0.016 * k, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2c3136'; ctx.beginPath(); ctx.arc(X(testBtn.x), Z(testBtn.z), 0.0135 * k, 0, Math.PI * 2); ctx.fill();
    text(ctx, 'TEST', X(testBtn.x - 0.03), Z(testBtn.z), 18, { color: '#f0c419', weight: 700, align: 'center' });
    ['LINE', 'GUARD', 'EARTH'].forEach((t, i) => text(ctx, t, X(-0.08 + i * 0.03), Z(0.024), 15, { color: ['#ff8a80', '#8fdc9a', '#e9ecef'][i], weight: 700, align: 'center' }));
    warnTri(ctx, X(-0.002), Z(0.045), 34);
    text(ctx, 'CAT IV 600V', X(-0.05), Z(0.061), 14, { color: '#f0c419', weight: 700, align: 'center' });
  }, []);
  const lcd = useCanvasTexture(256, 154, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#bcc7ae'); g.addColorStop(1, '#a3ae95');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const c = '#1a2112';
    ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(w / 2, h * 1.05, h * 0.85, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * (1.15 + (0.7 * i) / 10);
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(w / 2 + Math.cos(a) * h * 0.85, h * 1.05 + Math.sin(a) * h * 0.85, i <= 7 ? 5 : 2, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, '550', w * 0.62, h * 0.62, 58, { color: c, weight: 700, align: 'right' });
    text(ctx, 'MΩ', w * 0.65, h * 0.68, 26, { color: c, weight: 700, align: 'left' });
    text(ctx, '1000V', w * 0.06, h * 0.88, 18, { color: c, weight: 700, align: 'left' });
  }, []);
  const yT = H + 0.0062;
  return (
    <group>
      <RoundedBox args={[W, H, D]} radius={0.012} smoothness={3} position={[0, H / 2, 0]} material={M.meterBody} />
      {/* orange bumpers round the top and bottom edges */}
      <RoundedBox args={[W + 0.006, 0.02, D + 0.006]} radius={0.009} smoothness={3} position={[0, H - 0.006, 0]} material={M.orangeRubber} />
      <RoundedBox args={[W + 0.006, 0.016, D + 0.006]} radius={0.008} smoothness={3} position={[0, 0.008, 0]} material={M.orangeRubber} />
      <RoundedBox args={[PW + 0.004, 0.006, PD + 0.004]} radius={0.003} smoothness={2} position={[0, yT - 0.003, 0]} material={M.meterBody} />
      <mesh position={[0, yT + 0.0002, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[PW, PD]} /><meshStandardMaterial map={top} roughness={0.55} /></mesh>
      <mesh position={[-0.044, yT + 0.0005, -0.029]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.088, 0.052]} /><meshStandardMaterial map={lcd} roughness={0.25} /></mesh>
      <group position={[dial.x, yT, dial.z]}>
        <mesh position={[0, 0.004, 0]} material={M.plastic}><cylinderGeometry args={[0.024, 0.025, 0.008, 32]} /></mesh>
        <group rotation={[0, 0.9, 0]}><RoundedBox args={[0.009, 0.008, 0.044]} radius={0.003} smoothness={2} position={[0, 0.011, 0]} material={M.plasticGrey} /></group>
      </group>
      <mesh position={[testBtn.x, yT + 0.003, testBtn.z]} material={M.gripYellow}><cylinderGeometry args={[0.0125, 0.0125, 0.006, 24]} /></mesh>
      {[M.red, M.green, M.plastic].map((mt, i) => (
        <group key={i} position={[-0.08 + i * 0.03, yT, 0.042]}>
          <mesh position={[0, 0.003, 0]} material={mt}><cylinderGeometry args={[0.0065, 0.0065, 0.006, 18]} /></mesh>
          <mesh position={[0, 0.0062, 0]} rotation={[-Math.PI / 2, 0, 0]} material={M.panel}><circleGeometry args={[0.0028, 12]} /></mesh>
        </group>
      ))}
      {/* carrying handle folded up at the back */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (W / 2 + 0.006), H * 0.55, -D / 2 + 0.03]}>
          <mesh rotation={rx} material={M.plastic}><cylinderGeometry args={[0.012, 0.012, 0.008, 18]} /></mesh>
          <mesh position={[0, 0.04, -0.008]} rotation={[-0.2, 0, 0]} material={M.plastic}><boxGeometry args={[0.007, 0.085, 0.018]} /></mesh>
        </group>
      ))}
      <mesh position={[0, H * 0.55 + 0.082, -D / 2 + 0.013]} rotation={rx} material={ribbed}><cylinderGeometry args={[0.011, 0.011, W + 0.02, 14]} /></mesh>
    </group>
  );
}

/** Small devices are shown larger than life so they read well on the display (models are real size). */
const SCALE: Partial<Record<ModelKind, number>> = {
  hybrid: 1.2, hybrid2: 1.7, offgrid: 1.45, ongrid: 1.4, tools: 1.3,
  mc4: 2.8, dcCable: 1.5, acCable: 1.6, galvanized: 1.1, meccano: 1.1, clamps: 2,
  spd: 5.5, dcBreaker: 5.5, acBreaker: 5.5, fuseHolder: 5.5, ats: 5.5, changeover: 3,
  multimeter: 2.2, clampMeter: 2.2, powerAnalyzer: 1.8, megger: 1.7,
};

export function ItemModel({ kind }: { kind: ModelKind }) {
  return <group scale={SCALE[kind] ?? 1}><Model kind={kind} /></group>;
}

function Model({ kind }: { kind: ModelKind }) {
  switch (kind) {
    case 'hybrid': return <HybridReal />;
    case 'hybrid2': return <HybridInverter2 />;
    case 'offgrid': return <OffGridInverter />;
    case 'ongrid': return <OnGridInverter />;
    case 'lfp': return <BatteryReal />;
    case 'tubular': return <Tubular />;
    case 'pv': return <Panel />;
    case 'mc4': return <Mc4 />;
    case 'dcCable': return <DcCables />;
    case 'acCable': return <AcCables />;
    case 'tools': return <Tools />;
    case 'galvanized': return <Galvanized />;
    case 'meccano': return <SlottedSteel />;
    case 'clamps': return <Clamps />;
    case 'spd': return <Spd />;
    case 'dcBreaker': return <DcBreakerReal />;
    case 'fuseHolder': return <FuseHolder />;
    case 'acBreaker': return <AcBreaker />;
    case 'ats': return <AtsReal />;
    case 'changeover': return <ChangeoverReal />;
    case 'multimeter': return <Multimeter />;
    case 'clampMeter': return <ClampMeter />;
    case 'powerAnalyzer': return <PowerAnalyzer />;
    case 'megger': return <InsulationTester />;
    case 'bms': return <Bms />;
    case 'vfd': return <Vfd />;
  }
}

export { Inverter as InverterBody, M as materials };
