import { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { text, useCanvasTexture } from '../canvasText';

/**
 * Solar pump inverter (VFD), wall-mounted, built in code like the inverter models in Models.tsx.
 * Convention: metres, origin = bottom centre, front faces +Z, up is +Y. The drive body is real size
 * (about 220 x 360 x 180 mm for 7.5 kW): a keypad with a small display, aluminium heat-sink fins on
 * the right side, cable glands underneath (PV+, PV−, optional AC in, motor U V W, sensors). Beside it a
 * small demonstration pump motor sits on a wall shelf (not to scale), fed by the three-phase cable.
 * Generic markings only: no maker name, no model number.
 */
type V3 = [number, number, number];

const W = 0.22, H = 0.36, D = 0.18, z = D / 2;
const BX = -0.1;                      // drive centre (x); the motor sits to its right
const BY = 0.06;                      // drive bottom above the model origin (cables hang below)

const m = (color: string, roughness = 0.5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const MAT = {
  shell: m('#dfe5ea', 0.4), front: m('#eef1f4', 0.35), keypad: m('#24282d', 0.55), key: m('#454b53', 0.5),
  run: m('#2e7d32', 0.45), stop: m('#c62828', 0.45), fin: m('#9aa3ab', 0.4, 0.7), steel: m('#c3cad1', 0.3, 0.8),
  gland: m('#141618', 0.55), seal: m('#30353a', 0.8), red: m('#c4261d', 0.55), black: m('#1b1d20', 0.55),
  blue: m('#2563c9', 0.5), brown: m('#6e4326', 0.55), violet: m('#6a1b9a', 0.55), grey: m('#3a3f45', 0.55),
  motor: m('#2f5d8a', 0.45, 0.2), motorDark: m('#24486b', 0.5, 0.2), pump: m('#8c939a', 0.4, 0.6), shaft: m('#c3cad1', 0.25, 0.9),
};

function Wire({ pts, r, mat }: { pts: V3[]; r: number; mat: THREE.Material }) {
  const key = JSON.stringify(pts);
  const geo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
    return new THREE.TubeGeometry(curve, 32, r, 8, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, r]);
  return <mesh geometry={geo} material={mat} castShadow />;
}

/** Keypad face: display window, key legends and a rating line (generic). */
function useFaceTexture() {
  return useCanvasTexture(440, 720, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    text(ctx, 'SOLAR PUMP DRIVE', w / 2, h * 0.07, 26, { color: '#5b6670', weight: 700, align: 'center' });
    // key legends on the dark keypad (keypad spans y 0.16..0.56 of the face)
    text(ctx, 'RUN', w * 0.33, h * 0.405, 22, { color: '#ffffff', weight: 700, align: 'center' });
    text(ctx, 'STOP', w * 0.67, h * 0.405, 22, { color: '#ffffff', weight: 700, align: 'center' });
    text(ctx, '▲', w * 0.33, h * 0.485, 24, { color: '#e6e6e6', weight: 700, align: 'center' });
    text(ctx, '▼', w * 0.67, h * 0.485, 24, { color: '#e6e6e6', weight: 700, align: 'center' });
    text(ctx, '7.5 kW  ·  3~ 380–400 V', w / 2, h * 0.66, 22, { color: '#6b737b', weight: 600, align: 'center' });
    text(ctx, 'PV 350–750 V DC', w / 2, h * 0.705, 22, { color: '#6b737b', weight: 600, align: 'center' });
    // warning triangle
    const x = w / 2, y = h * 0.82, s = 70;
    ctx.beginPath(); ctx.moveTo(x, y - s * 0.5); ctx.lineTo(x + s * 0.55, y + s * 0.45); ctx.lineTo(x - s * 0.55, y + s * 0.45); ctx.closePath();
    ctx.fillStyle = '#f5c518'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#1a1a1a'; ctx.stroke();
    text(ctx, '!', x, y + 8, 46, { color: '#1a1a1a', weight: 700, align: 'center' });
    // gland labels along the bottom edge
    ['PV+', 'PV−', 'AC', 'UVW', 'SENS'].forEach((t, i) => text(ctx, t, w * (0.13 + i * 0.185), h * 0.965, 20, { color: '#4a545e', weight: 700, align: 'center' }));
  }, []);
}

function useDisplayTexture() {
  return useCanvasTexture(256, 112, (ctx, w, h) => {
    ctx.fillStyle = '#0b1f12'; ctx.fillRect(0, 0, w, h);
    text(ctx, '42.5 Hz', w / 2, h * 0.42, 50, { color: '#7dff8a', weight: 700, align: 'center' });
    text(ctx, 'PV 612 V   6.1 kW', w / 2, h * 0.82, 20, { color: '#7dff8a', weight: 600, align: 'center' });
  }, []);
}

function Drive() {
  const face = useFaceTexture();
  const disp = useDisplayTexture();
  const glandX = [-0.077, -0.04, -0.002, 0.037, 0.077];
  const glandMat = [MAT.red, MAT.black, MAT.blue, MAT.brown, MAT.violet];
  return (
    <group position={[BX, BY, 0]}>
      {/* wall bracket */}
      <mesh position={[0, H * 0.75, -z - 0.006]} material={MAT.steel}><boxGeometry args={[W * 0.8, 0.07, 0.012]} /></mesh>
      {/* main body */}
      <RoundedBox args={[W, H, D]} radius={0.012} smoothness={3} position={[0, H / 2, 0]} material={MAT.shell} castShadow />
      <RoundedBox args={[W - 0.016, H - 0.02, 0.01]} radius={0.006} smoothness={2} position={[0, H / 2, z]} material={MAT.front} />
      <mesh position={[0, H / 2, z + 0.0052]}>
        <planeGeometry args={[W - 0.016, H - 0.02]} />
        <meshStandardMaterial map={face} transparent depthWrite={false} roughness={0.4} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      {/* keypad with display and four keys */}
      <RoundedBox args={[0.13, 0.135, 0.012]} radius={0.008} smoothness={2} position={[0, H * 0.62, z + 0.004]} material={MAT.keypad} />
      <mesh position={[0, H * 0.67, z + 0.0102]}><planeGeometry args={[0.1, 0.044]} /><meshBasicMaterial map={disp} toneMapped={false} /></mesh>
      {[[-1, 0, MAT.run], [1, 0, MAT.stop], [-1, 1, MAT.key], [1, 1, MAT.key]].map(([sx, r, mat], i) => (
        <RoundedBox key={i} args={[0.036, 0.016, 0.006]} radius={0.003} smoothness={2}
          position={[(sx as number) * 0.03, H * 0.62 - 0.018 - (r as number) * 0.028, z + 0.011]} material={mat as THREE.Material} />
      ))}
      {/* heat-sink fins on the right side */}
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} position={[W / 2 + 0.012, H / 2, -z + 0.02 + i * 0.019]} material={MAT.fin} castShadow>
          <boxGeometry args={[0.024, H - 0.04, 0.003]} />
        </mesh>
      ))}
      {/* cable glands underneath, each with a short coloured cable stub */}
      {glandX.map((x, i) => (
        <group key={x} position={[x, 0, 0.03]}>
          <mesh position={[0, -0.005, 0]} material={MAT.gland}><cylinderGeometry args={[0.011, 0.011, 0.01, 6]} /></mesh>
          <mesh position={[0, -0.013, 0]} material={MAT.seal}><cylinderGeometry args={[0.008, 0.009, 0.008, 14]} /></mesh>
          {i !== 3 && <Wire r={0.004} mat={glandMat[i]!} pts={[[0, -0.016, 0], [0, -0.035, 0.004], [0.002, -0.055, 0.012]]} />}
        </group>
      ))}
    </group>
  );
}

/** Small three-phase pump motor on a wall shelf: finned motor, terminal box, shaft and pump head. */
function PumpMotor() {
  const r = 0.055, len = 0.17, sx = 0.2, sy = 0.03;
  return (
    <group position={[sx, sy, 0.0]}>
      {/* L-shaped shelf bracket */}
      <mesh position={[0, -0.006, 0]} material={MAT.steel}><boxGeometry args={[0.3, 0.012, 0.16]} /></mesh>
      <mesh position={[0, 0.03, -0.074]} material={MAT.steel}><boxGeometry args={[0.3, 0.07, 0.012]} /></mesh>
      <group position={[-0.02, r + 0.018, 0.005]} rotation={[0, 0, Math.PI / 2]}>
        {/* motor body with cooling ribs */}
        <mesh material={MAT.motor} castShadow><cylinderGeometry args={[r, r, len, 28]} /></mesh>
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i} position={[0, -len / 2 + 0.02 + i * 0.022, 0]} material={MAT.motorDark}><torusGeometry args={[r, 0.004, 6, 28]} /></mesh>
        ))}
        {/* fan cover at the back (left) */}
        <mesh position={[0, len / 2 + 0.018, 0]} material={MAT.grey}><cylinderGeometry args={[r * 0.95, r * 0.95, 0.036, 28]} /></mesh>
        {/* shaft and pump head (right) */}
        <mesh position={[0, -len / 2 - 0.015, 0]} material={MAT.shaft}><cylinderGeometry args={[0.009, 0.009, 0.03, 12]} /></mesh>
        <mesh position={[0, -len / 2 - 0.05, 0]} material={MAT.pump} castShadow><cylinderGeometry args={[r * 1.1, r * 0.9, 0.05, 28]} /></mesh>
        <mesh position={[0, -len / 2 - 0.05, r * 0.9]} rotation={[Math.PI / 2, 0, 0]} material={MAT.pump}><cylinderGeometry args={[0.018, 0.018, 0.05, 16]} /></mesh>
      </group>
      {/* feet */}
      {[-0.07, 0.03].map((x) => <mesh key={x} position={[x, 0.009, 0.005]} material={MAT.motorDark}><boxGeometry args={[0.03, 0.018, 0.1]} /></mesh>)}
      {/* terminal box on top */}
      <RoundedBox args={[0.05, 0.03, 0.05]} radius={0.004} smoothness={2} position={[-0.035, 2 * r + 0.03, 0.005]} material={MAT.motorDark} />
    </group>
  );
}

export function Vfd() {
  // three-phase motor cable (U V W) from the drive's gland down and across into the motor terminal box
  const gx = BX + 0.037, gy = BY - 0.016;
  return (
    <group>
      <Drive />
      <PumpMotor />
      <Wire r={0.0055} mat={MAT.brown}
        pts={[[gx, gy, 0.03], [gx, gy - 0.03, 0.05], [0.03, 0.02, 0.1], [0.12, 0.06, 0.1], [0.165, 0.2, 0.06], [0.165, 0.19, 0.02]]} />
    </group>
  );
}
