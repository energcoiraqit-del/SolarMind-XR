import { useEffect, useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { usePhotoTexture } from './usePhotoTexture';

/**
 * Photo-real floor-standing LiFePO4 battery cabinet (lab item `lfp`), built from the team's own photos (9/12/2026).
 * Real size about 0.60 W x 0.76 H x 0.22 D m. Units metres, origin bottom centre, front +Z.
 * Thick white front panel with rounded corners (photo, all logos removed), raised black display bezel,
 * glowing vertical light bar, hollow body whose two sides have real recessed carry handles, a port panel
 * on the left side (-X) with 2 black + 2 red connectors, breaker and ON/OFF ledge, a vent grille,
 * generic rating + DANGER labels on the right side (+X), and four wall-mount brackets on the back.
 */

// ---- real dimensions (m) ----
const W = 0.6; // front panel width
const H = 0.76; // height
const D = 0.22; // total depth
const TF = 0.03; // front panel thickness
const WB = W - 0.006; // body width behind the front panel
const SD = D - TF; // depth of the side faces
const ZC = -TF / 2; // centre of the body along Z

// Side textures are 250 x 1000 px for SD x H (0.76 mm per px); front/back are 600 x 760 px (1 mm per px).
const sx = (u: number) => (u / 250 - 0.5) * SD; // side texture px -> local x
const sy = (v: number) => H * (1 - v / 1000); // side texture px (from top) -> metres from bottom

const mat = (color: string, roughness = 0.5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const MAT = {
  white: mat('#e4e5e1', 0.45),
  bracket: mat('#e2e3e0', 0.4, 0.2),
  black: mat('#131517', 0.55),
  connBlack: mat('#1c1e20', 0.6),
  connRed: mat('#c72a33', 0.5),
  screw: mat('#a3a8ad', 0.3, 0.9),
  steel: mat('#c6cbcf', 0.35, 0.7),
  breaker: mat('#ecedeb', 0.4),
  screen: new THREE.MeshStandardMaterial({ color: '#0a0c0f', roughness: 0.12, metalness: 0.1 }),
  bar: new THREE.MeshStandardMaterial({ color: '#dde8f4', emissive: '#bcd4ee', emissiveIntensity: 0.35, roughness: 0.3 }),
  cavity: new THREE.MeshStandardMaterial({ color: '#1d1f22', roughness: 0.85, side: THREE.BackSide }),
};

/** Texture-mapped material that shows a plain colour until the photo arrives. */
function usePhotoMat(path: string, roughness = 0.45) {
  const tex = usePhotoTexture(path);
  const m = useMemo(() => mat('#e4e5e1', roughness), [roughness]);
  useEffect(() => {
    if (!tex) return;
    m.map = tex;
    m.color.set('#ffffff');
    m.needsUpdate = true;
  }, [tex, m]);
  useEffect(() => () => m.dispose(), [m]);
  return m;
}

/** Rewrite UVs so a shape-based geometry maps [x0,x0+w] x [y0,y0+h] onto the whole texture. */
function normalizeUV(g: THREE.BufferGeometry, x0: number, y0: number, w: number, h: number) {
  const pos = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) - x0) / w, (pos.getY(i) - y0) / h);
  uv.needsUpdate = true;
  return g;
}

function roundedRect(s: THREE.Shape | THREE.Path, x0: number, y0: number, x1: number, y1: number, r: number) {
  s.moveTo(x0 + r, y0);
  s.lineTo(x1 - r, y0);
  s.quadraticCurveTo(x1, y0, x1, y0 + r);
  s.lineTo(x1, y1 - r);
  s.quadraticCurveTo(x1, y1, x1 - r, y1);
  s.lineTo(x0 + r, y1);
  s.quadraticCurveTo(x0, y1, x0, y1 - r);
  s.lineTo(x0, y0 + r);
  s.quadraticCurveTo(x0, y0, x0 + r, y0);
  return s;
}

/** A plane whose UVs show only the pixel rectangle (px0,py0)-(px1,py1) of a tw x th texture. */
function uvPlane(w: number, h: number, tw: number, th: number, px0: number, py0: number, px1: number, py1: number) {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const u0 = px0 / tw, u1 = px1 / tw, v0 = 1 - py1 / th, v1 = 1 - py0 / th;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
  return g;
}

type Rect = { u0: number; v0: number; u1: number; v1: number }; // side-texture pixels of the handle bezel
const HANDLE_PORTS: Rect = { u0: 8, v0: 455, u1: 218, v1: 538 };
const HANDLE_LABEL: Rect = { u0: 35, v0: 453, u1: 237, v1: 529 };
const BEZEL = 0.008; // width of the black handle frame

/** Side face (shape with a handle opening), local +x along the texture's u, normal +z. */
function sideGeometry(r: Rect) {
  const s = new THREE.Shape();
  s.moveTo(-SD / 2, 0); s.lineTo(SD / 2, 0); s.lineTo(SD / 2, H); s.lineTo(-SD / 2, H); s.lineTo(-SD / 2, 0);
  const hole = new THREE.Path();
  roundedRect(hole, sx(r.u0) + BEZEL, sy(r.v1) + BEZEL, sx(r.u1) - BEZEL, sy(r.v0) - BEZEL, 0.004);
  s.holes.push(hole);
  return normalizeUV(new THREE.ShapeGeometry(s, 4), -SD / 2, 0, SD, H);
}

/** Recessed carry handle: raised black frame, dark cavity behind the opening, finger lip at the top. */
function Handle({ r }: { r: Rect }) {
  const x0 = sx(r.u0), x1 = sx(r.u1), y0 = sy(r.v1), y1 = sy(r.v0);
  const ow = x1 - x0, oh = y1 - y0, iw = ow - 2 * BEZEL, ih = oh - 2 * BEZEL;
  const frame = useMemo(() => {
    const s = roundedRect(new THREE.Shape(), -ow / 2, -oh / 2, ow / 2, oh / 2, 0.008) as THREE.Shape;
    s.holes.push(roundedRect(new THREE.Path(), -iw / 2, -ih / 2, iw / 2, ih / 2, 0.004) as THREE.Path);
    return new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0015, bevelSegments: 1, curveSegments: 4 });
  }, [ow, oh, iw, ih]);
  const depth = 0.045;
  return (
    <group position={[(x0 + x1) / 2, (y0 + y1) / 2, 0]}>
      <mesh geometry={frame} material={MAT.black} />
      <mesh position={[0, 0, -depth / 2]} material={MAT.cavity}><boxGeometry args={[iw, ih, depth]} /></mesh>
      {/* finger lip under the top edge of the opening */}
      <mesh position={[0, ih / 2 - 0.007, -0.008]} material={MAT.black}><boxGeometry args={[iw, 0.006, 0.016]} /></mesh>
    </group>
  );
}

/** Panel-mount power connector: square flange with 4 screws, round body and a ribbed cap. */
function Connector({ x, y, m }: { x: number; y: number; m: THREE.Material }) {
  return (
    <group position={[x, y, 0]}>
      <RoundedBox args={[0.046, 0.046, 0.004]} radius={0.003} smoothness={2} position={[0, 0, 0.002]} material={m} />
      {([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).map(([a, b]) => (
        <mesh key={`${a}${b}`} position={[a * 0.0165, b * 0.0165, 0.0055]} rotation={[Math.PI / 2, 0, 0]} material={MAT.screw}>
          <cylinderGeometry args={[0.0038, 0.0038, 0.003, 10]} />
        </mesh>
      ))}
      <mesh position={[0, 0, 0.018]} rotation={[Math.PI / 2, 0, 0]} material={m}><cylinderGeometry args={[0.0175, 0.0175, 0.028, 24]} /></mesh>
      <mesh position={[0, 0, 0.037]} rotation={[Math.PI / 2, 0, 0]} material={m}><cylinderGeometry args={[0.0205, 0.0205, 0.012, 28]} /></mesh>
      <mesh position={[0, 0, 0.0435]} material={m}><boxGeometry args={[0.03, 0.006, 0.004]} /></mesh>
    </group>
  );
}

export function BatteryReal() {
  const front = usePhotoMat('textures/lfp/front.jpg', 0.4);
  const ports = usePhotoMat('textures/lfp/side-ports.jpg', 0.45);
  const side = usePhotoMat('textures/lfp/side-label.jpg', 0.45);
  const back = usePhotoMat('textures/lfp/back.jpg', 0.5);
  const rating = usePhotoMat('textures/lfp/label-rating.jpg', 0.6);
  const danger = usePhotoMat('textures/lfp/label-danger.jpg', 0.6);

  const geo = useMemo(() => {
    const bt = 0.004, bs = 0.004;
    const s = roundedRect(new THREE.Shape(), -W / 2 + bs, bs, W / 2 - bs, H - bs, 0.02) as THREE.Shape;
    const panel = new THREE.ExtrudeGeometry(s, { depth: TF - 2 * bt, bevelEnabled: true, bevelThickness: bt, bevelSize: bs, bevelSegments: 2, curveSegments: 6 });
    normalizeUV(panel, -W / 2, 0, W, H);
    const bar = new THREE.Shape();
    roundedRect(bar, -0.01, -0.1175, 0.01, 0.1175, 0.0099);
    return {
      panel,
      sidePorts: sideGeometry(HANDLE_PORTS),
      sideLabel: sideGeometry(HANDLE_LABEL),
      bar: new THREE.ShapeGeometry(bar, 8),
      breakerFace: uvPlane(0.0745, 0.05, 250, 1000, 62, 270, 160, 336),
      ledgeFace: uvPlane(SD - 0.004, 0.05, 250, 1000, 2, 343, 248, 409),
    };
  }, []);
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);

  return (
    <group>
      {/* front panel: photo on the front cap, plain white bevel */}
      <mesh geometry={geo.panel} material={[front, MAT.white]} position={[0, 0, D / 2 - TF + 0.004]} />
      {/* display bezel + dark glass */}
      <RoundedBox args={[0.132, 0.083, 0.008]} radius={0.004} smoothness={2} position={[0.001, 0.6235, D / 2 + 0.003]} material={MAT.black} />
      <mesh position={[0.001, 0.6235, D / 2 + 0.0072]} material={MAT.screen}><planeGeometry args={[0.104, 0.06]} /></mesh>
      {/* vertical light bar */}
      <mesh geometry={geo.bar} position={[0.002, 0.3995, D / 2 + 0.0006]} material={MAT.bar} />

      {/* body: top, bottom, back */}
      <mesh position={[0, H, ZC]} rotation={[-Math.PI / 2, 0, 0]} material={MAT.white}><planeGeometry args={[WB, SD]} /></mesh>
      <mesh position={[0, 0.001, ZC]} rotation={[Math.PI / 2, 0, 0]} material={MAT.white}><planeGeometry args={[WB, SD]} /></mesh>
      <mesh position={[0, H / 2, -D / 2]} rotation={[0, Math.PI, 0]} material={back}><planeGeometry args={[WB, H]} /></mesh>
      {/* wall-mount brackets on the back */}
      {([[-0.22, 0.548], [0.22, 0.548], [-0.22, 0.13], [0.22, 0.13]] as const).map(([x, y]) => (
        <group key={`${x}${y}`} position={[x, y, -D / 2]}>
          <mesh position={[0, 0, -0.0125]} material={MAT.bracket}><boxGeometry args={[0.07, 0.11, 0.025]} /></mesh>
          <mesh position={[0, 0.062, -0.001]} material={MAT.bracket}><boxGeometry args={[0.06, 0.016, 0.002]} /></mesh>
        </group>
      ))}

      {/* left side (-X): port panel, breaker, ON/OFF ledge, handle, vent grille (in the photo) */}
      <group position={[-WB / 2, 0, ZC]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh geometry={geo.sidePorts} material={ports} />
        <Handle r={HANDLE_PORTS} />
        <Connector x={sx(38)} y={sy(111)} m={MAT.connBlack} />
        <Connector x={sx(133)} y={sy(111)} m={MAT.connBlack} />
        <Connector x={sx(39)} y={sy(204)} m={MAT.connRed} />
        <Connector x={sx(134)} y={sy(204)} m={MAT.connRed} />
        {/* DC breaker on its rail */}
        <group position={[sx(111), sy(303), 0]}>
          <mesh position={[0, 0, 0.015]} material={MAT.breaker}><boxGeometry args={[0.0745, 0.05, 0.03]} /></mesh>
          <mesh geometry={geo.breakerFace} position={[0, 0, 0.0305]} material={ports} />
        </group>
        {/* steel ledge with the ON/OFF push button */}
        <group position={[0, sy(376), 0]}>
          <mesh position={[0, 0, 0.003]} material={MAT.steel}><boxGeometry args={[SD - 0.004, 0.05, 0.006]} /></mesh>
          <mesh geometry={geo.ledgeFace} position={[0, 0, 0.0062]} material={ports} />
        </group>
      </group>

      {/* right side (+X): handle + generic rating and DANGER labels */}
      <group position={[WB / 2, 0, ZC]} rotation={[0, Math.PI / 2, 0]}>
        <mesh geometry={geo.sideLabel} material={side} />
        <Handle r={HANDLE_LABEL} />
        <mesh position={[sx(131), sy(165), 0.0008]} material={rating}><planeGeometry args={[0.138, 0.19]} /></mesh>
        <mesh position={[sx(139), sy(588), 0.0008]} material={danger}><planeGeometry args={[0.161, 0.078]} /></mesh>
      </group>
    </group>
  );
}
