import { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { text, useCanvasTexture } from '../canvasText';

/**
 * Battery management system (BMS) board for a 16S LiFePO4 pack, built in code like the other small
 * models in Models.tsx. Convention: metres, origin = bottom centre, front faces +Z, up is +Y.
 * Real size (board about 17 x 7.5 cm on a finned aluminium heat sink) is enlarged by DISPLAY_SCALE
 * so it reads well on the battery stand. Generic markings only: no maker name, no model number.
 */
type V3 = [number, number, number];

const DISPLAY_SCALE = 2.6;
const L = 0.17, Wd = 0.075;                 // board length (x) and width (z)
const HS = 0.016, PCB_T = 0.0016;           // heat-sink height, board thickness
const TILT = 0.42;                           // board tilted towards the viewer so its face is visible

const m = (color: string, roughness = 0.5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const MAT = {
  alu: m('#c9cfd5', 0.35, 0.85), pcb: m('#1f7a46', 0.45), chip: m('#17191c', 0.4), mosfet: m('#1d2024', 0.35),
  tab: m('#b8bec4', 0.3, 0.9), header: m('#ece9e2', 0.5), copper: m('#c8743c', 0.3, 1), black: m('#161819', 0.55),
  red: m('#c4261d', 0.5), lug: m('#d8b26a', 0.3, 0.9), base: m('#3a3f45', 0.6), rj: m('#d9dcdf', 0.45),
  thermo: m('#e8e4da', 0.5), yellow: m('#e8c12c', 0.5),
};
/** Sense-lead colours: black for B0 (pack negative) then a repeating colour band, as on real harnesses. */
const LEAD_COLOURS = ['#151617', '#c4261d', '#e07b1f', '#e8c12c', '#2f9e55', '#2563c9', '#7b4bb3', '#8a8f96', '#f2f2f0'];
const leadMats = LEAD_COLOURS.map((c) => m(c, 0.55));

function Wire({ pts, r, mat }: { pts: V3[]; r: number; mat: THREE.Material }) {
  const geo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    return new THREE.TubeGeometry(curve, 24, r, 8, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(pts), r]);
  return <mesh geometry={geo} material={mat} castShadow />;
}

function Board() {
  const face = useCanvasTexture(1024, 452, (ctx, w, h) => {
    // silkscreen on the solder mask: generic ratings and pad names only
    ctx.strokeStyle = 'rgba(235,240,236,0.85)'; ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    text(ctx, 'BMS  16S  LiFePO4', w * 0.5, h * 0.1, 34, { color: '#eef3ef', weight: 700, align: 'center' });
    text(ctx, '51.2 V   100 A', w * 0.5, h * 0.19, 28, { color: '#eef3ef', weight: 700, align: 'center' });
    text(ctx, 'B0 … B16', w * 0.08, h * 0.5, 22, { color: '#eef3ef', weight: 700, align: 'left' });
    text(ctx, 'B−', w * 0.9, h * 0.9, 34, { color: '#eef3ef', weight: 700, align: 'center' });
    text(ctx, 'P−', w * 0.9, h * 0.12, 34, { color: '#eef3ef', weight: 700, align: 'center' });
    text(ctx, 'CAN', w * 0.3, h * 0.92, 22, { color: '#eef3ef', weight: 700, align: 'center' });
    text(ctx, 'RS485', w * 0.45, h * 0.92, 22, { color: '#eef3ef', weight: 700, align: 'center' });
    text(ctx, 'NTC', w * 0.08, h * 0.88, 22, { color: '#eef3ef', weight: 700, align: 'left' });
    // copper traces
    ctx.strokeStyle = 'rgba(120,200,140,0.35)'; ctx.lineWidth = 5;
    for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(w * 0.14, h * (0.3 + i * 0.05)); ctx.lineTo(w * 0.3, h * (0.3 + i * 0.05)); ctx.lineTo(w * 0.36, h * 0.5); ctx.stroke(); }
    // balancing resistors (passive balancing): a row of small pads
    for (let i = 0; i < 16; i++) { ctx.fillStyle = '#20242a'; ctx.fillRect(w * 0.16 + (i % 8) * 22, h * (i < 8 ? 0.62 : 0.7), 14, 8); }
    // wide copper bus under the MOSFET row
    ctx.fillStyle = 'rgba(210,150,80,0.55)'; ctx.fillRect(w * 0.56, h * 0.28, w * 0.36, h * 0.44);
  }, []);
  const yTop = PCB_T / 2 + 0.0002;
  return (
    <group>
      <mesh material={MAT.pcb} castShadow><boxGeometry args={[L, PCB_T, Wd]} /></mesh>
      <mesh position={[0, yTop, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[L - 0.001, Wd - 0.001]} />
        <meshStandardMaterial map={face} transparent depthWrite={false} roughness={0.45} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      {/* controller and analogue front-end chips */}
      <mesh position={[-0.018, 0.0016, -0.002]} material={MAT.chip}><boxGeometry args={[0.014, 0.0018, 0.014]} /></mesh>
      <mesh position={[0.004, 0.0014, 0.012]} material={MAT.chip}><boxGeometry args={[0.009, 0.0014, 0.006]} /></mesh>
      {/* power MOSFET row: charge and discharge switches */}
      {Array.from({ length: 2 }, (_, r) => Array.from({ length: 6 }, (_, i) => (
        <group key={`${r}-${i}`} position={[0.02 + i * 0.0105, 0, -0.016 + r * 0.03]}>
          <mesh position={[0, 0.0022, 0]} material={MAT.mosfet}><boxGeometry args={[0.0085, 0.0028, 0.0095]} /></mesh>
          <mesh position={[0, 0.0011, -0.0062]} material={MAT.tab}><boxGeometry args={[0.0075, 0.0006, 0.003]} /></mesh>
        </group>
      )))}
      {/* sense-lead header (17 pins) */}
      <mesh position={[-L / 2 + 0.012, 0.004, 0]} material={MAT.header}><boxGeometry args={[0.009, 0.0065, 0.052]} /></mesh>
      {/* CAN and RS485 sockets */}
      {[-0.03, -0.006].map((x) => (
        <group key={x} position={[x, 0.006, Wd / 2 - 0.009]}>
          <mesh material={MAT.rj}><boxGeometry args={[0.016, 0.012, 0.018]} /></mesh>
          <mesh position={[0, 0, 0.0091]} material={MAT.chip}><planeGeometry args={[0.011, 0.007]} /></mesh>
        </group>
      ))}
      {/* B− and P− power studs */}
      {[-1, 1].map((s) => (
        <group key={s} position={[L / 2 - 0.016, 0, s * 0.026]}>
          <mesh position={[0, 0.003, 0]} material={MAT.copper}><cylinderGeometry args={[0.0075, 0.0075, 0.004, 20]} /></mesh>
          <mesh position={[0, 0.0075, 0]} material={MAT.tab}><cylinderGeometry args={[0.0042, 0.0042, 0.006, 6]} /></mesh>
        </group>
      ))}
    </group>
  );
}

function HeatSink() {
  const fins = 9;
  return (
    <group>
      <RoundedBox args={[L + 0.004, 0.004, Wd + 0.004]} radius={0.0015} smoothness={2} position={[0, HS - 0.002, 0]} material={MAT.alu} />
      {Array.from({ length: fins }, (_, i) => (
        <mesh key={i} position={[0, (HS - 0.004) / 2, -Wd / 2 + 0.004 + (i * (Wd - 0.008)) / (fins - 1)]} material={MAT.alu} castShadow>
          <boxGeometry args={[L, HS - 0.004, 0.0018]} />
        </mesh>
      ))}
    </group>
  );
}

export function Bms() {
  // the tilted board sits on a small dark plinth; cables run from it down onto the plinth
  const lift = 0.03;
  const leads = useMemo(() => Array.from({ length: 17 }, (_, i) => i), []);
  return (
    <group scale={DISPLAY_SCALE}>
      <RoundedBox args={[0.26, 0.012, 0.15]} radius={0.004} smoothness={3} position={[0, 0.006, 0]} material={MAT.base} receiveShadow />
      <mesh position={[0, 0.012 + lift / 2, -0.03]} material={MAT.base}><boxGeometry args={[0.18, lift, 0.02]} /></mesh>
      <group position={[0, 0.012 + lift * 0.55, -0.005]} rotation={[TILT, 0, 0]}>
        <HeatSink />
        <group position={[0, HS + PCB_T / 2, 0]}><Board /></group>
        {/* sense leads leave the header and fall onto the plinth (to the 16 cells) */}
        {leads.map((i) => {
          const z = -0.024 + i * 0.003;
          const x0 = -L / 2 + 0.008, y0 = HS + 0.006;
          return <Wire key={i} r={0.0009} mat={leadMats[i % leadMats.length]!}
            pts={[[x0, y0, z], [x0 - 0.012, y0 + 0.004, z], [x0 - 0.026, y0 - 0.008, z * 1.4], [x0 - 0.035, -0.02, z * 1.9 + 0.01]]} />;
        })}
        {/* temperature sensor (NTC) lead with its bead */}
        <Wire r={0.0011} mat={MAT.thermo} pts={[[-0.06, HS + 0.004, Wd / 2 - 0.004], [-0.07, HS + 0.01, Wd / 2 + 0.012], [-0.09, 0.0, Wd / 2 + 0.03]]} />
        <mesh position={[-0.09, 0.0, Wd / 2 + 0.03]} material={MAT.black}><sphereGeometry args={[0.0035, 12, 8]} /></mesh>
      </group>
      {/* two thick power cables with ring lugs: B− to the cells, P− to the inverter */}
      {[-1, 1].map((s) => {
        const sx = L / 2 - 0.016, sz = s * 0.026;
        // stud position after the tilt (approximate world offset of the tilted group)
        const c = Math.cos(TILT), sn = Math.sin(TILT);
        const top = HS + PCB_T + 0.008;
        const wy = 0.012 + lift * 0.55 + top * c - sz * sn, wz = -0.005 + sz * c + top * sn;
        return (
          <group key={s}>
            <mesh position={[sx, wy, wz]} rotation={[TILT, 0, 0]} material={MAT.lug}><cylinderGeometry args={[0.009, 0.009, 0.0015, 20]} /></mesh>
            <Wire r={0.0055} mat={MAT.black}
              pts={[[sx, wy + 0.004, wz], [sx + 0.03, wy + 0.012, wz + 0.004], [sx + 0.055, 0.03, wz + s * 0.01], [sx + 0.06, 0.018, wz + s * 0.03]]} />
            <mesh position={[sx + 0.06, 0.018, wz + s * 0.03]} rotation={[0, 0, Math.PI / 2]} material={s < 0 ? MAT.black : MAT.yellow}>
              <cylinderGeometry args={[0.0062, 0.0062, 0.01, 12]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
