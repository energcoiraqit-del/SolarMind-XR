import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { usePhotoTexture } from './usePhotoTexture';

/**
 * Automatic / manual changeover switch (2-pole, 63 A) on its black steel mounting plate.
 * Real size: 0.148 m wide x 0.135 m tall (plate with flanges) x 0.107 m deep (plate back to handle front).
 * Units metres, origin at the bottom centre of the plate, front faces +Z, up is +Y.
 * Photo textures come from the team's own photos with every brand/model mark removed.
 * Click the rotary handle to turn it N -> O -> R.
 */

const mat = (color: string, roughness = 0.5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const M = {
  cover: mat('#c9c5bd', 0.45),
  module: mat('#cdccc7', 0.45),
  moduleSide: mat('#c2c1bc', 0.5),
  handle: mat('#d9d6cf', 0.38),
  disc: mat('#d2cfc7', 0.4),
  plate: mat('#1a1b1d', 0.45, 0.35),
  hole: new THREE.MeshBasicMaterial({ color: '#050505', side: THREE.DoubleSide }),
  slot: mat('#2a2b2d', 0.8),
  screw: mat('#b9bec3', 0.3, 0.85),
  green: mat('#4fae67', 0.55),
  greenDark: mat('#2f6e40', 0.7),
  led: new THREE.MeshStandardMaterial({ color: '#b3180c', emissive: '#7a0d05', emissiveIntensity: 0.4, roughness: 0.2 }),
  knob: mat('#1b1c1e', 0.5),
};

/** Texture-mapped material that shows a plain colour until the photo arrives. */
function usePhotoMat(path: string, base: string, roughness = 0.45, metalness = 0) {
  const tex = usePhotoTexture(path);
  const m = useMemo(() => mat(base, roughness, metalness), [base, roughness, metalness]);
  useEffect(() => {
    if (!tex) return;
    m.map = tex;
    m.color.set('#ffffff');
    m.needsUpdate = true;
  }, [tex, m]);
  useEffect(() => () => m.dispose(), [m]);
  return m;
}

/* ---------- measured dimensions (metres) ---------- */
const PW = 0.147; // plate width
const PH = 0.135; // plate height incl. both bent flanges
const FH = 0.0125; // flange height
const PT = 0.0012; // sheet thickness
const Z0 = 0.0095; // front surface of the main plate (flanges sit 8 mm further back, at z = 0)
const YC = PH / 2; // body centre height

const CW = 0.068; // centre cover width
const CH = 0.101; // centre cover height
const CD = 0.078; // centre cover depth
const CZ = Z0 + CD; // cover front surface

const MW = 0.04; // module (N / R) width of the front part
const MX = 0.054; // module centre distance from the middle
const LH = 0.055; // label box height
const LD = 0.066; // label box depth
const TH = 0.043; // half height of the terminal steps
const TD = 0.048; // terminal step depth

/** Cover-front texture pixel (1249 x 1860 working image) to local cover-face position. */
const fx = (px: number) => (px / 1249 - 0.5) * CW;
const fy = (py: number) => YC + (0.5 - py / 1860) * CH;

const PIVOT: [number, number] = [fx(580), fy(1215)];
const ANGLES = { N: -0.8, O: 0, R: 0.8 } as const;
type Pos = keyof typeof ANGLES;
const NEXT: Record<Pos, Pos> = { N: 'O', O: 'R', R: 'N' };

function handleShape() {
  const s = new THREE.Shape();
  const p: [number, number][] = [
    [-0.0064, 0.0226], [0, 0.0262], [0.0064, 0.0226], [0.0062, 0.005], [0.0082, -0.0128],
    [0.0086, -0.0205], [0, -0.0262], [-0.0086, -0.0205], [-0.0082, -0.0128], [-0.0062, 0.005],
  ];
  p.forEach(([x, y], i) => (i === 0 ? s.moveTo(x, y) : s.lineTo(x, y)));
  s.closePath();
  return s;
}

function pointerShape() {
  // engraved triangle outline near the pointer end
  const outer = new THREE.Shape();
  outer.moveTo(-0.0042, -0.0105); outer.lineTo(0.0042, -0.0105); outer.lineTo(0, -0.0185); outer.closePath();
  const inner = new THREE.Path();
  inner.moveTo(-0.0027, -0.0114); inner.lineTo(0, -0.0165); inner.lineTo(0.0027, -0.0114); inner.closePath();
  outer.holes.push(inner);
  return outer;
}

function RotaryHandle() {
  const [pos, setPos] = useState<Pos>('O');
  const ref = useRef<THREE.Group>(null);
  const geo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(handleShape(), { depth: 0.0075, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.001, bevelSegments: 2, curveSegments: 4 });
    g.translate(0, 0, 0.0012);
    return g;
  }, []);
  const tri = useMemo(() => new THREE.ShapeGeometry(pointerShape()), []);
  useEffect(() => () => { geo.dispose(); tri.dispose(); }, [geo, tri]);
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    const target = ANGLES[pos];
    g.rotation.z += (target - g.rotation.z) * Math.min(1, dt * 12);
  });
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    setPos((p) => NEXT[p]);
  };
  return (
    <group position={[PIVOT[0], PIVOT[1], CZ]}>
      {/* round dial behind the lever */}
      <mesh position={[0, 0, 0.0015]} rotation={[Math.PI / 2, 0, 0]} material={M.disc}>
        <cylinderGeometry args={[0.0136, 0.0136, 0.003, 40]} />
      </mesh>
      <group ref={ref} position={[0, 0, 0.003]} onClick={onClick}
        onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = ''; }}>
        <mesh geometry={geo} material={M.handle} castShadow />
        {/* pointer triangle, slightly darker like the moulded groove */}
        <mesh geometry={tri} position={[0, 0, 0.0101]}>
          <meshStandardMaterial color="#b8b4ac" roughness={0.6} />
        </mesh>
        {/* centre screw in its hole */}
        <mesh position={[0, 0, 0.0101]} material={M.hole}><circleGeometry args={[0.0032, 20]} /></mesh>
        <mesh position={[0, 0, 0.0101]} rotation={[Math.PI / 2, 0, 0]} material={M.screw}><cylinderGeometry args={[0.0024, 0.0024, 0.0012, 16]} /></mesh>
        <mesh position={[0, 0, 0.0108]} material={M.hole}><planeGeometry args={[0.0032, 0.0006]} /></mesh>
        <mesh position={[0, 0, 0.0108]} material={M.hole}><planeGeometry args={[0.0006, 0.0032]} /></mesh>
      </group>
    </group>
  );
}

function MountingPlate({ back }: { back: THREE.Material }) {
  const mainH = PH - 2 * FH;
  return (
    <group>
      {/* main sheet */}
      <mesh position={[0, YC, Z0 - PT / 2]} material={M.plate}><boxGeometry args={[PW, mainH, PT]} /></mesh>
      <mesh position={[0, YC, Z0 - PT - 0.0001]} rotation={[0, Math.PI, 0]} material={back}><planeGeometry args={[PW, mainH]} /></mesh>
      {/* two bent flanges with mounting slots */}
      {[FH / 2, PH - FH / 2].map((y, i) => (
        <group key={i}>
          <mesh position={[0, y, PT / 2]} material={M.plate}><boxGeometry args={[PW + 0.002, FH, PT]} /></mesh>
          <mesh position={[0, i === 0 ? FH : PH - FH, Z0 / 2]} material={M.plate}><boxGeometry args={[PW, PT, Z0]} /></mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * (PW / 2 - 0.007), y, PT + 0.0002]} material={M.hole}><planeGeometry args={[0.008, 0.0035]} /></mesh>
          ))}
          {[-1, 1].map((s) => (
            <mesh key={`b${s}`} position={[s * (PW / 2 - 0.007), y, -0.0002]} material={M.hole}><planeGeometry args={[0.008, 0.0035]} /></mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Module({ side, label, term, termTop }: { side: -1 | 1; label: THREE.Material; term: THREE.Material; termTop: THREE.Material }) {
  const x = side * MX;
  const stepH = TH - LH / 2;
  // wire-entry openings under the A and N screws (u = 0.357 and 0.81 across the terminal photo)
  const holes = [0.357, 0.81].map((u) => x - MW / 2 + u * MW);
  return (
    <group>
      {/* rear base that clips to the plate */}
      <mesh position={[side * 0.0518, YC, Z0 + 0.016]} material={M.moduleSide}><boxGeometry args={[0.0434, 0.092, 0.032]} /></mesh>
      {/* terminal body */}
      <mesh position={[x, YC, Z0 + TD / 2]} material={M.module}><boxGeometry args={[MW, TH * 2, TD]} /></mesh>
      <mesh position={[x, YC + LH / 2 + stepH / 2, Z0 + TD + 0.0002]} material={termTop}><planeGeometry args={[MW, stepH]} /></mesh>
      <mesh position={[x, YC - LH / 2 - stepH / 2, Z0 + TD + 0.0002]} material={term}><planeGeometry args={[MW, stepH]} /></mesh>
      {holes.map((hx) => [1, -1].map((s) => (
        <mesh key={`${hx}${s}`} position={[hx, YC + s * (TH + 0.0002), Z0 + TD - 0.006]} rotation={[-s * Math.PI / 2, 0, 0]} material={M.hole}>
          <planeGeometry args={[0.0065, 0.0055]} />
        </mesh>
      )))}
      {/* front label box with chamfered edges */}
      <RoundedBox args={[MW, LH, LD]} radius={0.0018} smoothness={2} position={[x, YC, Z0 + LD / 2]} material={M.module} />
      <mesh position={[x, YC, Z0 + LD + 0.0002]} material={label}><planeGeometry args={[MW - 0.002, LH - 0.002]} /></mesh>
    </group>
  );
}

function TerminalBlock() {
  // 6-way green control terminal on top of the centre cover, 5 mm pitch
  const w = 0.031, h = 0.0115, d = 0.0095;
  const y = YC + CH / 2 + h / 2;
  const z = Z0 + CD * 0.616;
  const xs = Array.from({ length: 6 }, (_, i) => (i - 2.5) * 0.005);
  return (
    <group position={[0, y, z]}>
      <mesh material={M.green}><boxGeometry args={[w, h, d]} /></mesh>
      {xs.map((x) => (
        <group key={x}>
          {/* screw on the front face */}
          <mesh position={[x, -0.0012, d / 2 + 0.0001]} material={M.greenDark}><circleGeometry args={[0.0019, 16]} /></mesh>
          <mesh position={[x, -0.0012, d / 2 + 0.0002]} rotation={[Math.PI / 2, 0, 0]} material={M.screw}><cylinderGeometry args={[0.0015, 0.0015, 0.0004, 14]} /></mesh>
          <mesh position={[x, -0.0012, d / 2 + 0.0005]} rotation={[0, 0, 0.6]} material={M.hole}><planeGeometry args={[0.0026, 0.0004]} /></mesh>
          {/* small square window above each screw */}
          <mesh position={[x, 0.0035, d / 2 + 0.0001]} material={M.greenDark}><planeGeometry args={[0.0014, 0.0012]} /></mesh>
          {/* wire entry on the top */}
          <mesh position={[x, h / 2 + 0.0001, 0.0005]} rotation={[-Math.PI / 2, 0, 0]} material={M.hole}><planeGeometry args={[0.0034, 0.003]} /></mesh>
        </group>
      ))}
    </group>
  );
}

export function ChangeoverReal() {
  const front = usePhotoMat('textures/changeover/front.jpg', '#c9c5bd', 0.42);
  const top = usePhotoMat('textures/changeover/top.jpg', '#c9c5bd', 0.45);
  const labelN = usePhotoMat('textures/changeover/label_n.jpg', '#cdccc7', 0.45);
  const labelR = usePhotoMat('textures/changeover/label_r.jpg', '#cdccc7', 0.45);
  const term = usePhotoMat('textures/changeover/terminal.jpg', '#c4c3be', 0.5);
  const termTop = usePhotoMat('textures/changeover/terminal_top.jpg', '#c4c3be', 0.5);
  const back = usePhotoMat('textures/changeover/back.jpg', '#1a1b1d', 0.5, 0.3);
  const leds: [number, number][] = [[150, 152], [298, 155], [958, 165], [1105, 170]];
  return (
    <group>
      <MountingPlate back={back} />
      <Module side={-1} label={labelN} term={term} termTop={termTop} />
      <Module side={1} label={labelR} term={term} termTop={termTop} />
      {/* tall centre cover */}
      <RoundedBox args={[CW, CH, CD]} radius={0.0025} smoothness={3} position={[0, YC, Z0 + CD / 2]} material={M.cover} castShadow />
      <mesh position={[0, YC, CZ + 0.0002]} material={front}><planeGeometry args={[CW - 0.001, CH - 0.001]} /></mesh>
      <mesh position={[0, YC + CH / 2 + 0.0002, Z0 + CD / 2]} rotation={[-Math.PI / 2, 0, 0]} material={top}><planeGeometry args={[CW - 0.001, CD - 0.001]} /></mesh>
      {/* indicator LEDs and the Auto / Manual slide switch */}
      {leds.map(([px, py]) => (
        <mesh key={px} position={[fx(px), fy(py), CZ]} rotation={[Math.PI / 2, 0, 0]} material={M.led}><sphereGeometry args={[0.0014, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      ))}
      <mesh position={[fx(603), fy(98), CZ + 0.0008]} material={M.knob}><boxGeometry args={[0.0034, 0.0034, 0.0016]} /></mesh>
      <TerminalBlock />
      <RotaryHandle />
    </group>
  );
}
