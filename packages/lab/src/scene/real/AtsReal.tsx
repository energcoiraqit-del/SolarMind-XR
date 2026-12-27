import { useEffect, useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import type { ThreeElements, ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { usePhotoTexture } from './usePhotoTexture';

/* ------------------------------------------------------------------ */
/* Shared helpers for photo-real DIN-rail devices (also used by DcBreakerReal) */
/* ------------------------------------------------------------------ */

const mat = (color: string, roughness = 0.5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
export const DIN = {
  steel: mat('#c9ced3', 0.32, 0.85),
  screw: mat('#b9bec4', 0.3, 0.9),
  hole: mat('#151719', 0.9),
  slot: mat('#3a3e42', 0.6, 0.4),
};

/**
 * A flat face that shows part of a photo texture.
 * `crop` = [x0, y0, x1, y1] as fractions of the image, measured from its top-left corner.
 * Until the photo arrives it is drawn in `fallback` colour.
 */
export function FacePlane({ map, w, h, crop = [0, 0, 1, 1], fallback, roughness = 0.55, metalness = 0, ...props }: {
  map: THREE.Texture | null; w: number; h: number; crop?: [number, number, number, number]; fallback: string;
  roughness?: number; metalness?: number;
} & Omit<ThreeElements['mesh'], 'geometry' | 'material'>) {
  const [x0, y0, x1, y1] = crop;
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, h);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, x0 + (x1 - x0) * uv.getX(i), 1 - y1 + (y1 - y0) * uv.getY(i));
    uv.needsUpdate = true;
    return g;
  }, [w, h, x0, y0, x1, y1]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo} {...props}>
      <meshStandardMaterial map={map} color={map ? '#ffffff' : fallback} roughness={roughness} metalness={metalness} />
    </mesh>
  );
}

/** Steel top-hat DIN rail (TS 35 x 7.5) running along X. Its front flanges lie on the plane z = 0. */
export function DinRail({ length }: { length: number }) {
  const geo = useMemo(() => {
    // cross-section in (y, z), metres; extruded along X
    const t = 0.001, s = new THREE.Shape();
    const pts: [number, number][] = [
      [-0.0175, 0], [-0.0135, 0], [-0.0135, -0.0075], [0.0135, -0.0075], [0.0135, 0], [0.0175, 0],
      [0.0175, -t], [0.0135 + t, -t], [0.0135 + t, -0.0075 - t], [-0.0135 - t, -0.0075 - t], [-0.0135 - t, -t], [-0.0175, -t],
    ];
    pts.forEach(([y, z], i) => (i ? s.lineTo(-z, y) : s.moveTo(-z, y)));
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: length, bevelEnabled: false });
    // shape is drawn in (x=-z, y=y); turn it so the extrusion runs along X
    g.rotateY(Math.PI / 2);
    g.translate(-length / 2, 0, 0);
    return g;
  }, [length]);
  useEffect(() => () => geo.dispose(), [geo]);
  // mounting slots in the rail web, only where they show beside the device
  const slots = [-1, 1].map((sd) => sd * (length / 2 - 0.007));
  return (
    <group>
      <mesh geometry={geo} material={DIN.steel} />
      {slots.map((x) => (
        <mesh key={x} position={[x, 0, -0.0075 + 0.0002]} material={DIN.hole}>
          <planeGeometry args={[0.009, 0.0052]} />
        </mesh>
      ))}
    </group>
  );
}

/** Terminal screw seen in its hole: dark hole, steel pan head and a cross slot. Faces +Z. */
export function TerminalScrew({ r, hole }: { r: number; hole: number }) {
  return (
    <group>
      <mesh position={[0, 0, 0.0002]} material={DIN.hole}><circleGeometry args={[hole, 20]} /></mesh>
      <mesh position={[0, 0, 0.0006]} rotation={[Math.PI / 2, 0, 0]} material={DIN.screw}><cylinderGeometry args={[r, r * 1.05, 0.0012, 18]} /></mesh>
      <mesh position={[0, 0, 0.00125]} material={DIN.slot}><boxGeometry args={[r * 1.5, r * 0.28, 0.0002]} /></mesh>
      <mesh position={[0, 0, 0.00125]} material={DIN.slot}><boxGeometry args={[r * 0.28, r * 1.5, 0.0002]} /></mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Dual-power ATS (4 modules)                                          */
/* ------------------------------------------------------------------ */

const ATS = {
  W: 0.072, H: 0.085,          // 4 modules x 18 mm, 85 mm tall
  Dr: 0.048, Ds: 0.016,        // rear body depth, front shoulder projection
  top: 0.021, bot: 0.026,      // terminal tier heights; shoulder = H - top - bot = 38 mm
};
const atsGrey = '#8e8e8f';
const atsBody = mat(atsGrey, 0.6);
const atsBlack = mat('#141516', 0.25);
const atsBlue = mat('#2f86d6', 0.45);
const ledOff = new THREE.MeshStandardMaterial({ color: '#b9bcbf', roughness: 0.2, transparent: true, opacity: 0.85 });
const ledOn = {
  green: new THREE.MeshStandardMaterial({ color: '#7dff5a', emissive: '#4cff2a', emissiveIntensity: 1.6, roughness: 0.3 }),
  red: new THREE.MeshStandardMaterial({ color: '#ff4a3a', emissive: '#ff2a1a', emissiveIntensity: 1.6, roughness: 0.3 }),
};

export type AtsLeds = { l1?: boolean; l2?: boolean; timer?: boolean; fault?: boolean };

/**
 * Single-phase dual-power ATS (automatic transfer switch) on a 35 mm DIN rail, from the team's photos.
 * Real size: 72 mm wide (4 modules) x 85 mm tall x 64 mm deep (+7.5 mm rail behind).
 * Origin = bottom centre, front faces +Z. Faces are cleaned photos; screws, LEDs and the 4 buttons are geometry.
 * Optional: `leds` lights the L1 / L2 / Timer / Fault lamps, `onButton(i)` fires for button 0..3
 * (0 = timer, 1 = manual "M", 2 = transfer to L1, 3 = transfer to L2).
 */
export function AtsReal({ leds = {}, onButton }: { leds?: AtsLeds; onButton?: (i: number) => void } = {}) {
  const { W, H, Dr, Ds, top, bot } = ATS;
  const D = Dr + Ds;
  const zBack = -D / 2, zRear = zBack + Dr, zFront = D / 2;
  const sh = H - top - bot;              // shoulder height
  const tPanel = usePhotoTexture('textures/ats/front-panel.jpg');
  const tTop = usePhotoTexture('textures/ats/top-tier.jpg');
  const tBot = usePhotoTexture('textures/ats/bottom-tier.jpg');
  const tTopFace = usePhotoTexture('textures/ats/top.jpg');
  const tBotFace = usePhotoTexture('textures/ats/bottom.jpg');
  const e = 0.0002;
  const glossSplit = 375 / 540;          // black glass panel / grey control strip, as a fraction of the shoulder face

  // positions read from the cleaned photos (pixels of the 1024-wide textures)
  const px = (u: number) => (u / 1024 - 0.5) * W;
  const yPanel = (v: number) => bot + sh * (1 - v / 540);
  const buttons = [648, 737, 824, 910];
  const ledXs = [125, 195, 265, 337];
  const ledMat = [leds.l1 && ledOn.green, leds.l2 && ledOn.green, leds.timer && ledOn.green, leds.fault && ledOn.red];
  const bw = 66 / 1024 * W, bh = 58 / 540 * sh;

  return (
    <group>
      <group position={[0, H / 2, zBack]}><DinRail length={W + 0.03} /></group>

      {/* rear body (full height) */}
      <RoundedBox args={[W, H, Dr]} radius={0.0015} smoothness={2} position={[0, H / 2, zBack + Dr / 2]} material={atsBody} />
      <FacePlane map={tTop} fallback={atsGrey} w={W - 0.001} h={top - 0.001} position={[0, H - top / 2, zRear + e]} />
      <FacePlane map={tBot} fallback={atsGrey} w={W - 0.001} h={bot - 0.001} position={[0, bot / 2, zRear + e]} />
      <FacePlane map={tTopFace} fallback={atsGrey} w={W - 0.001} h={Dr - 0.001} position={[0, H + e, zBack + Dr / 2]} rotation={[-Math.PI / 2, 0, 0]} />
      <FacePlane map={tBotFace} fallback={atsGrey} w={W - 0.001} h={Dr - 0.001} position={[0, -e, zBack + Dr / 2]} rotation={[Math.PI / 2, 0, 0]} />

      {/* front shoulder: glossy black panel over a grey control strip */}
      <RoundedBox args={[W, sh, Ds + 0.002]} radius={0.0012} smoothness={2} position={[0, bot + sh / 2, zRear + Ds / 2 - 0.001]} material={atsBody} />
      <FacePlane map={tPanel} fallback="#141516" w={W - 0.0008} h={sh * glossSplit} crop={[0, 0, 1, glossSplit]} roughness={0.18}
        position={[0, bot + sh * (1 - glossSplit / 2), zFront + e]} />
      <FacePlane map={tPanel} fallback={atsGrey} w={W - 0.0008} h={sh * (1 - glossSplit)} crop={[0, glossSplit, 1, 1]}
        position={[0, bot + sh * (1 - glossSplit) / 2, zFront + e]} />
      {/* thin black edge of the glass panel */}
      <mesh position={[0, bot + sh * (1 - glossSplit) - 0.0003, zFront + 0.0003]} material={atsBlack}><boxGeometry args={[W - 0.001, 0.0006, 0.0006]} /></mesh>

      {/* terminal screws: N1 L1 N2 L2 on top, N and L outputs below */}
      {[85, 365, 650, 930].map((u) => (
        <group key={`t${u}`} position={[px(u), H - 0.15 * top, zRear]}><TerminalScrew r={0.0021} hole={0.0026} /></group>
      ))}
      {[365, 648].map((u) => (
        <group key={`b${u}`} position={[px(u), bot * 0.19, zRear]}><TerminalScrew r={0.0022} hole={0.0028} /></group>
      ))}

      {/* status LEDs */}
      {ledXs.map((u, i) => (
        <mesh key={u} position={[px(u), yPanel(436), zFront + 0.0005]} material={ledMat[i] || ledOff}>
          <boxGeometry args={[0.0036, 0.0013, 0.0008]} />
        </mesh>
      ))}

      {/* 4 blue push buttons; their faces carry the printed symbols from the photo */}
      {buttons.map((u, i) => {
        const v0 = (440 - 31) / 540, v1 = (440 + 29) / 540, u0 = (u - 33) / 1024, u1 = (u + 33) / 1024;
        return (
          <group key={u} position={[px(u), yPanel(440), zFront]}
            onClick={onButton ? (ev: ThreeEvent<MouseEvent>) => { ev.stopPropagation(); onButton(i); } : undefined}>
            <RoundedBox args={[bw, bh, 0.0018]} radius={0.0005} smoothness={2} position={[0, 0, 0.0009]} material={atsBlue} />
            <FacePlane map={tPanel} fallback="#2f86d6" w={bw * 0.9} h={bh * 0.9} crop={[u0, v0, u1, v1]} roughness={0.4}
              position={[0, 0, 0.00185]} />
          </group>
        );
      })}
    </group>
  );
}
