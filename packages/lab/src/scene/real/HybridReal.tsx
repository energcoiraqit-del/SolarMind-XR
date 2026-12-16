import { useEffect, useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { text, useCanvasTexture } from '../canvasText';
import { usePhotoTexture } from './usePhotoTexture';

/**
 * Photo-real 6 kW hybrid inverter (lab item `hybrid`), built from the team's own photos (9/12/2026).
 * Real size about 0.42 W x 0.66 H x 0.20 D m. Units metres, origin bottom centre, front +Z.
 * Upper white shell with a raised square display bezel (photo texture, brand removed), a small LCD
 * with generic readings, a glowing red status LED, a separate lower wiring cover, an aluminium
 * back chassis with handle slots, a steel wall bracket, a DC switch knob on the left side and
 * cable glands / PV connectors underneath. Labels are generic (no maker, no QR).
 */

// ---- real dimensions (m) ----
const W = 0.42; // body width
const H = 0.66; // total height of the white shell
const SEAM = 0.196; // top of the lower wiring cover
const SHELL_Z0 = -0.03; // back of the white shell
const SHELL_Z1 = 0.095; // front of the white shell
const SHELL_D = SHELL_Z1 - SHELL_Z0;
const COVER_D = 0.03; // depth of the lower cover side flanges
const COVER_PROUD = 0.004; // the cover stands slightly in front of the shell
const CH_W = 0.404, CH_Z0 = -0.097, CH_Y0 = 0.015, CH_H = 0.63; // aluminium back chassis
const R = 0.006; // shell edge radius

// ---- fractions measured on textures/hybrid/front.jpg (x from left, y from top) ----
const BEZEL = { x0: 0.327, x1: 0.672, y0: 0.285, y1: 0.498 };
const LCD = { x0: 0.391, x1: 0.606, y0: 0.338, y1: 0.426 };
const LED = { x: 0.67, y: 0.283 };
const fx = (f: number) => (f - 0.5) * W; // texture x fraction -> metres
const fy = (f: number) => (1 - f) * H; // texture y fraction (from top) -> metres from bottom

const mat = (color: string, roughness = 0.5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const MAT = {
  white: mat('#e6e7e3', 0.5),
  alu: mat('#b8bcbf', 0.45, 0.6),
  steel: mat('#c3cad1', 0.3, 0.8),
  black: mat('#16181a', 0.55),
  knob: mat('#1b1d1f', 0.4),
  dark: mat('#2a2d31', 0.6),
  slot: mat('#4a4e52', 0.8),
  screw: mat('#9da3a8', 0.3, 0.9),
  red: mat('#b8261c', 0.5),
  blueRing: mat('#2a5fb8', 0.5),
  led: new THREE.MeshStandardMaterial({ color: '#ff2a1a', emissive: '#ff2a1a', emissiveIntensity: 2.5, toneMapped: false }),
};

/** A plane whose UVs show only the sub-rectangle [u0,u1]x[v0,v1] of a texture. */
function uvPlane(w: number, h: number, u0: number, v0: number, u1: number, v1: number) {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
  return g;
}

/** A flat rounded rectangle whose UVs map to [u0,u1]x[v0,v1]. */
function uvRoundedRect(w: number, h: number, r: number, u0: number, v0: number, u1: number, v1: number) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ShapeGeometry(s, 6);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, u0 + ((pos.getX(i) - x) / w) * (u1 - u0), v0 + ((pos.getY(i) - y) / h) * (v1 - v0));
  }
  return g;
}

/** Photo material: plain colour until the texture arrives. */
function usePhotoMaterial(path: string, color = '#ffffff', roughness = 0.5, fallback = '#e6e7e3') {
  const tex = usePhotoTexture(path);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: tex ? color : fallback, map: tex, roughness }), [tex, color, roughness, fallback]);
  useEffect(() => () => m.dispose(), [m]);
  return m;
}

/** Small colour LCD with generic readings (no brand). */
function LcdScreen({ w, h }: { w: number; h: number }) {
  const tex = useCanvasTexture(320, Math.round((320 * h) / w), (ctx, cw, ch) => {
    ctx.fillStyle = '#0a2236'; ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#16507a'; ctx.fillRect(0, 0, cw, ch * 0.2);
    text(ctx, 'HYBRID 6 kW', 12, ch * 0.1, ch * 0.13, { color: '#ffffff', weight: 700, align: 'left' });
    // Mode: grid present, the hybrid runs in "line mode" (battery still backs up). Not "ON-GRID",
    // which is the name of the separate battery-less on-grid inverter.
    text(ctx, 'LINE MODE', cw - 12, ch * 0.1, ch * 0.11, { color: '#9fe870', weight: 700, align: 'right', max: cw * 0.42 });
    const rows: [string, string, string][] = [
      ['PV', '3.4 kW', '#ffd24a'],
      ['BAT', '51.2 V  87%', '#9fe870'],
      ['GRID', '230 V  50 Hz', '#7fd0ff'],
      ['LOAD', '2.6 kW', '#ffffff'],
    ];
    rows.forEach(([k, v, c], i) => {
      const y = ch * (0.32 + i * 0.19);
      text(ctx, k, 14, y, ch * 0.13, { color: '#a9bccb', weight: 600, align: 'left' });
      text(ctx, v, cw - 14, y, ch * 0.14, { color: c, weight: 700, align: 'right' });
    });
  }, []);
  return <mesh><planeGeometry args={[w, h]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>;
}

/** Soft additive halo around the LED so it reads as lit. */
function LedHalo({ size }: { size: number }) {
  const tex = useCanvasTexture(64, 64, (ctx, cw, ch) => {
    const g = ctx.createRadialGradient(cw / 2, ch / 2, 0, cw / 2, ch / 2, cw / 2);
    g.addColorStop(0, 'rgba(255,60,40,0.9)');
    g.addColorStop(0.35, 'rgba(255,40,20,0.35)');
    g.addColorStop(1, 'rgba(255,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
  }, []);
  return (
    <mesh>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </mesh>
  );
}

/** Rotary DC isolator knob: round base plus a long wing grip (OFF = vertical). Front of knob faces local +Z. */
function DcKnob() {
  return (
    <group>
      <mesh position={[0, 0, 0.002]} rotation={[Math.PI / 2, 0, 0]} material={MAT.knob}><cylinderGeometry args={[0.019, 0.02, 0.004, 32]} /></mesh>
      <mesh position={[0, 0, 0.009]} rotation={[Math.PI / 2, 0, 0]} material={MAT.knob}><cylinderGeometry args={[0.0175, 0.0185, 0.01, 32]} /></mesh>
      {/* wing grip, longer towards the bottom like the photo */}
      <RoundedBox args={[0.012, 0.05, 0.016]} radius={0.003} smoothness={2} position={[0, -0.006, 0.019]} material={MAT.knob} />
      <mesh position={[0, -0.025, 0.0275]} material={MAT.dark}><boxGeometry args={[0.004, 0.012, 0.001]} /></mesh>
      <mesh position={[0, 0.002, 0.0275]} rotation={[Math.PI / 2, 0, 0]} material={MAT.screw}><cylinderGeometry args={[0.0028, 0.0028, 0.001, 12]} /></mesh>
    </group>
  );
}

function Screw({ r = 0.0038 }: { r?: number }) {
  return <mesh rotation={[Math.PI / 2, 0, 0]} material={MAT.screw}><cylinderGeometry args={[r, r, 0.002, 14]} /></mesh>;
}

/** Cable gland hanging down from y=0: hex body, dome nut and rubber seal. */
function Gland({ r, cap = MAT.black }: { r: number; cap?: THREE.Material }) {
  return (
    <group>
      <mesh position={[0, -0.004, 0]} material={MAT.black}><cylinderGeometry args={[r * 1.15, r * 1.15, 0.008, 6]} /></mesh>
      <mesh position={[0, -0.015, 0]} material={cap}><cylinderGeometry args={[r * 0.95, r, 0.014, 20]} /></mesh>
      <mesh position={[0, -0.024, 0]} material={MAT.dark}><cylinderGeometry args={[r * 0.55, r * 0.7, 0.005, 16]} /></mesh>
    </group>
  );
}

/** Panel-mount PV connector hanging down from y=0. */
function PvConnector({ male }: { male: boolean }) {
  return (
    <group>
      <mesh position={[0, -0.003, 0]} material={MAT.black}><cylinderGeometry args={[0.011, 0.011, 0.006, 6]} /></mesh>
      <mesh position={[0, -0.02, 0]} material={MAT.black}><cylinderGeometry args={[0.0075, 0.0085, 0.028, 16]} /></mesh>
      {male
        ? <mesh position={[0, -0.0365, 0]} material={MAT.dark}><cylinderGeometry args={[0.005, 0.005, 0.006, 12]} /></mesh>
        : <mesh position={[0, -0.012, 0]} material={MAT.black}><boxGeometry args={[0.02, 0.006, 0.006]} /></mesh>}
      <mesh position={[0, -0.009, 0]} material={MAT.blueRing}><cylinderGeometry args={[0.0088, 0.0088, 0.0015, 16]} /></mesh>
    </group>
  );
}

export function HybridReal() {
  const front = usePhotoMaterial('textures/hybrid/front.jpg', '#ffffff', 0.45);
  const label = usePhotoMaterial('textures/hybrid/label.jpg', '#ffffff', 0.6);
  const warning = usePhotoMaterial('textures/hybrid/warning.jpg', '#ffffff', 0.6);
  const dcPrint = usePhotoMaterial('textures/hybrid/dcswitch.jpg', '#ffffff', 0.5);

  const metalTex = usePhotoTexture('textures/hybrid/metal.jpg');
  const metal = useMemo(() => {
    if (metalTex) {
      metalTex.wrapS = metalTex.wrapT = THREE.MirroredRepeatWrapping;
      metalTex.repeat.set(1.3, 8);
      metalTex.needsUpdate = true;
    }
    return new THREE.MeshStandardMaterial({ color: metalTex ? '#ffffff' : '#b8bcbf', map: metalTex, roughness: 0.45, metalness: 0.55 });
  }, [metalTex]);
  useEffect(() => () => metal.dispose(), [metal]);

  const geo = useMemo(() => {
    const inset = R / 2;
    const upperH = H - inset - SEAM;
    const upper = uvPlane(W - 2 * inset, upperH, inset / W, (SEAM) / H, 1 - inset / W, (H - inset) / H);
    const lower = uvPlane(W, SEAM - 0.002, 0, 0.002 / H, 1, (SEAM - 0.002) / H);
    const bw = (BEZEL.x1 - BEZEL.x0) * W, bh = (BEZEL.y1 - BEZEL.y0) * H;
    const bezel = uvRoundedRect(bw, bh, 0.011, BEZEL.x0, 1 - BEZEL.y1, BEZEL.x1, 1 - BEZEL.y0);
    return { upper, upperH, lower, bezel, bw, bh };
  }, []);
  useEffect(() => () => { geo.upper.dispose(); geo.lower.dispose(); geo.bezel.dispose(); }, [geo]);

  const bezelX = fx((BEZEL.x0 + BEZEL.x1) / 2), bezelY = fy((BEZEL.y0 + BEZEL.y1) / 2);
  const lcdW = (LCD.x1 - LCD.x0) * W, lcdH = (LCD.y1 - LCD.y0) * H;
  const lcdX = fx((LCD.x0 + LCD.x1) / 2), lcdY = fy((LCD.y0 + LCD.y1) / 2);
  const bezelT = 0.004; // bezel stands out from the front
  const shellZc = (SHELL_Z0 + SHELL_Z1) / 2;
  const coverW = W + 0.006, coverZ1 = SHELL_Z1 + COVER_PROUD;
  const knob = { y: 0.25, z: 0.035 };

  return (
    <group>
      {/* ---- steel wall bracket behind everything ---- */}
      <mesh position={[0, 0.47, CH_Z0 - 0.0015]} material={MAT.steel}><boxGeometry args={[0.36, 0.32, 0.003]} /></mesh>
      {[-1, 1].map((s) => (
        <group key={`hook${s}`}>
          {/* bent hook tab that comes forward along the chassis side */}
          <mesh position={[s * (CH_W / 2 + 0.0035), 0.53, CH_Z0 + 0.014]} material={MAT.steel}><boxGeometry args={[0.003, 0.05, 0.028]} /></mesh>
          <mesh position={[s * (CH_W / 2 + 0.0052), 0.53, CH_Z0 + 0.024]} rotation={[0, 0, Math.PI / 2]} material={MAT.screw}><cylinderGeometry args={[0.004, 0.004, 0.002, 12]} /></mesh>
        </group>
      ))}

      {/* ---- aluminium back chassis / heat-sink ---- */}
      <mesh position={[0, CH_Y0 + CH_H / 2, (CH_Z0 + SHELL_Z0) / 2]} material={MAT.alu}><boxGeometry args={[CH_W, CH_H, SHELL_Z0 - CH_Z0]} /></mesh>
      {[-1, 1].map((s) => (
        <group key={`ch${s}`} position={[s * (CH_W / 2 + 0.0004), 0, (CH_Z0 + SHELL_Z0) / 2]} rotation={[0, (s * Math.PI) / 2, 0]}>
          <mesh position={[0, CH_Y0 + CH_H / 2, 0]} material={metal}><planeGeometry args={[SHELL_Z0 - CH_Z0, CH_H]} /></mesh>
          {/* carrying slot */}
          <mesh position={[0, 0.39, 0.0004]} material={MAT.slot}><planeGeometry args={[0.026, 0.1]} /></mesh>
          {[0.12, 0.19].map((y) => <group key={y} position={[-s * 0.02, y, 0.001]}><Screw r={0.0032} /></group>)}
        </group>
      ))}
      {/* white bottom block over the lower part of the chassis */}
      <RoundedBox args={[CH_W + 0.006, 0.1, SHELL_Z0 - CH_Z0]} radius={0.003} smoothness={2} position={[0, 0.05, (CH_Z0 + SHELL_Z0) / 2]} material={MAT.white} />

      {/* ---- white shell (full height side panels) ---- */}
      <RoundedBox args={[W, H, SHELL_D]} radius={R} smoothness={3} position={[0, H / 2, shellZc]} material={MAT.white} />
      {/* upper front: photo, brand removed */}
      <mesh geometry={geo.upper} material={front} position={[0, SEAM + geo.upperH / 2, SHELL_Z1 + 0.0005]} />

      {/* display bezel: raised, photo on its face, generic LCD on top */}
      <group position={[bezelX, bezelY, SHELL_Z1]}>
        <RoundedBox args={[geo.bw - 0.002, geo.bh - 0.002, bezelT * 2]} radius={0.004} smoothness={2} material={MAT.black} />
        <mesh geometry={geo.bezel} material={front} position={[0, 0, bezelT + 0.0003]} />
      </group>
      <group position={[lcdX, lcdY, SHELL_Z1 + bezelT + 0.0008]}><LcdScreen w={lcdW} h={lcdH} /></group>

      {/* red status LED (glowing) at the bezel corner */}
      <group position={[fx(LED.x), fy(LED.y), SHELL_Z1]}>
        <mesh position={[0, 0, 0.003]} rotation={[0, 0, Math.PI / 4]} material={MAT.led}><boxGeometry args={[0.0062, 0.0062, 0.003]} /></mesh>
        <group position={[0, 0, 0.0052]}><LedHalo size={0.03} /></group>
      </group>

      {/* ---- lower wiring cover with side flanges ---- */}
      <RoundedBox args={[coverW, SEAM, COVER_D]} radius={0.004} smoothness={2} position={[0, SEAM / 2, coverZ1 - COVER_D / 2]} material={MAT.white} />
      <mesh geometry={geo.lower} material={front} position={[0, SEAM / 2, coverZ1 + 0.0005]} />
      {[-1, 1].map((s) => [0.045, 0.155].map((y) => (
        <group key={`cs${s}${y}`} position={[s * (coverW / 2 + 0.001), y, coverZ1 - COVER_D / 2]} rotation={[0, Math.PI / 2, 0]}><Screw /></group>
      )))}

      {/* ---- right side (+X): generic rating label and warning label ---- */}
      <group position={[W / 2 + 0.0006, 0, 0.018]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0.355, 0]} material={label}><planeGeometry args={[0.09, 0.166]} /></mesh>
        <mesh position={[0, 0.2, 0]} material={warning}><planeGeometry args={[0.09, 0.1125]} /></mesh>
      </group>

      {/* ---- left side (-X): DC switch print and knob ---- */}
      <group position={[-W / 2 - 0.0006, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[knob.z + 0.005, knob.y + 0.006, 0]} material={dcPrint}><planeGeometry args={[0.07, 0.07]} /></mesh>
        <group position={[knob.z, knob.y, 0]}><DcKnob /></group>
      </group>

      {/* ---- underside: PV connectors, battery, comms and AC glands ---- */}
      <group position={[0, 0, 0.03]}>
        {[-0.172, -0.148, -0.118, -0.094].map((x, i) => <group key={x} position={[x, 0, 0]}><PvConnector male={i % 2 === 0} /></group>)}
        <group position={[-0.05, 0, 0]}><Gland r={0.012} cap={MAT.red} /></group>
        <group position={[-0.015, 0, 0]}><Gland r={0.012} /></group>
        <group position={[0.025, 0, 0]}><Gland r={0.007} /></group>
        <group position={[0.05, 0, 0]}><Gland r={0.007} /></group>
        <group position={[0.105, 0, 0]}><Gland r={0.014} /></group>
        <group position={[0.155, 0, 0]}><Gland r={0.014} /></group>
      </group>
    </group>
  );
}
