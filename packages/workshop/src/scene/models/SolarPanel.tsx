import { useMemo } from 'react';
import * as THREE from 'three';
import { solarCellTexture } from '../textures';

/** Real-world dimensions of the modules used in the field (2.38 m × 1.13 m, half-cell), in metres. */
export const PANEL = { length: 2.38, width: 1.13, thickness: 0.035, frame: 0.03 };

const aluminium = new THREE.MeshStandardMaterial({ color: '#c9ced3', metalness: 0.85, roughness: 0.32, envMapIntensity: 1.4 });
const blackPlastic = new THREE.MeshStandardMaterial({ color: '#16181b', roughness: 0.6 });
const cableMaterial = new THREE.MeshStandardMaterial({ color: '#111214', roughness: 0.55 });

let sharedCells: THREE.CanvasTexture | null = null;

/**
 * One PV module lying in its local XY plane (long side along Y, glass facing +Z):
 * glass over cells, anodised aluminium frame, white backsheet, junction box and
 * two output leads ending in MC4 connectors.
 */
export function SolarPanel({ showLeads = true }: { showLeads?: boolean }) {
  const glass = useMemo(() => {
    sharedCells ??= solarCellTexture();
    return new THREE.MeshPhysicalMaterial({
      map: sharedCells,
      roughness: 0.1,
      metalness: 0.15,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      reflectivity: 0.65,
      envMapIntensity: 1.5,
    });
  }, []);

  const { length: L, width: W, thickness: T, frame: F } = PANEL;

  const leads = useMemo(() => {
    const make = (side: 1 | -1) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.06, L * 0.42, -T - 0.02),
          new THREE.Vector3(side * 0.18, L * 0.38, -T - 0.05),
          new THREE.Vector3(side * 0.35, L * 0.28, -T - 0.06),
          new THREE.Vector3(side * 0.42, L * 0.16, -T - 0.05),
        ]),
        24,
        0.0045,
        8,
        false,
      );
    return [make(1), make(-1)] as const;
  }, [L, T]);

  return (
    <group>
      {/* Glass + cells */}
      <mesh castShadow receiveShadow material={glass}>
        <boxGeometry args={[W - 2 * F, L - 2 * F, T * 0.4]} />
      </mesh>
      {/* Backsheet */}
      <mesh position={[0, 0, -T * 0.45]} receiveShadow>
        <boxGeometry args={[W - 2 * F, L - 2 * F, 0.004]} />
        <meshStandardMaterial color="#eef1f3" roughness={0.8} />
      </mesh>
      {/* Aluminium frame */}
      <mesh position={[0, L / 2 - F / 2, -T / 4]} castShadow material={aluminium}>
        <boxGeometry args={[W, F, T]} />
      </mesh>
      <mesh position={[0, -L / 2 + F / 2, -T / 4]} castShadow material={aluminium}>
        <boxGeometry args={[W, F, T]} />
      </mesh>
      <mesh position={[W / 2 - F / 2, 0, -T / 4]} castShadow material={aluminium}>
        <boxGeometry args={[F, L, T]} />
      </mesh>
      <mesh position={[-W / 2 + F / 2, 0, -T / 4]} castShadow material={aluminium}>
        <boxGeometry args={[F, L, T]} />
      </mesh>
      {/* Junction box */}
      <mesh position={[0, L * 0.42, -T - 0.012]} castShadow material={blackPlastic}>
        <boxGeometry args={[0.16, 0.11, 0.024]} />
      </mesh>
      {showLeads && (
        <>
          <mesh geometry={leads[0]} material={cableMaterial} castShadow />
          <mesh geometry={leads[1]} material={cableMaterial} castShadow />
          <Mc4 position={[0.42, L * 0.16, -T - 0.05]} gender="male" />
          <Mc4 position={[-0.42, L * 0.16, -T - 0.05]} gender="female" />
        </>
      )}
    </group>
  );
}

/** MC4 connector: male (+) has a red ring, female (−) a black body with a rib. */
export function Mc4({ position, gender }: { position: [number, number, number]; gender: 'male' | 'female' }) {
  return (
    <group position={position} rotation={[Math.PI / 2, 0, 0]}>
      <mesh material={blackPlastic} castShadow>
        <cylinderGeometry args={[0.009, 0.009, 0.05, 16]} />
      </mesh>
      <mesh position={[0, 0.03, 0]} material={blackPlastic}>
        <cylinderGeometry args={[gender === 'male' ? 0.007 : 0.011, 0.011, 0.018, 16]} />
      </mesh>
      {gender === 'male' && (
        <mesh position={[0, -0.02, 0]}>
          <torusGeometry args={[0.0095, 0.0018, 8, 20]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.5} />
        </mesh>
      )}
    </group>
  );
}

const galvanised = new THREE.MeshStandardMaterial({ color: '#9aa3a8', metalness: 0.7, roughness: 0.45 });

/**
 * A row of modules in portrait on a galvanised steel tilt frame, as commonly
 * built on flat Iraqi concrete roofs. Faces +Z, tilted `tiltDeg` from horizontal.
 */
export function PvArray({ count = 6, tiltDeg = 30, frontHeight = 0.45 }: { count?: number; tiltDeg?: number; frontHeight?: number }) {
  const tilt = THREE.MathUtils.degToRad(tiltDeg);
  const gap = 0.02;
  const span = count * PANEL.width + (count - 1) * gap;
  const rise = PANEL.length * Math.sin(tilt);
  const depth = PANEL.length * Math.cos(tilt);
  const centreY = frontHeight + rise / 2 + 0.06;
  const legsX = Array.from({ length: Math.ceil(count / 2) + 1 }, (_, i) => -span / 2 + 0.25 + (i * (span - 0.5)) / Math.ceil(count / 2));

  return (
    <group>
      {/* Modules */}
      <group position={[0, centreY, 0]} rotation={[-(Math.PI / 2 - tilt), 0, 0]}>
        {Array.from({ length: count }, (_, i) => (
          <group key={i} position={[-span / 2 + PANEL.width / 2 + i * (PANEL.width + gap), 0, 0]}>
            <SolarPanel />
          </group>
        ))}
        {/* Two aluminium rails under the modules */}
        {[-0.55, 0.55].map((y) => (
          <mesh key={y} position={[0, y, -PANEL.thickness - 0.025]} castShadow material={aluminium}>
            <boxGeometry args={[span + 0.1, 0.04, 0.04]} />
          </mesh>
        ))}
      </group>

      {/* Triangular tilt frames */}
      {legsX.map((x) => (
        <group key={x} position={[x, 0, 0]}>
          {/* Front leg */}
          <mesh position={[0, frontHeight / 2, depth / 2 - 0.05]} castShadow material={galvanised}>
            <boxGeometry args={[0.05, frontHeight, 0.05]} />
          </mesh>
          {/* Rear leg */}
          <mesh position={[0, (frontHeight + rise) / 2, -depth / 2 + 0.05]} castShadow material={galvanised}>
            <boxGeometry args={[0.05, frontHeight + rise, 0.05]} />
          </mesh>
          {/* Inclined rafter */}
          <mesh position={[0, frontHeight + rise / 2 + 0.02, 0]} rotation={[tilt, 0, 0]} castShadow material={galvanised}>
            <boxGeometry args={[0.05, 0.05, PANEL.length * 0.98]} />
          </mesh>
          {/* Ground rail */}
          <mesh position={[0, 0.03, 0]} castShadow material={galvanised}>
            <boxGeometry args={[0.06, 0.06, depth + 0.1]} />
          </mesh>
          {/* Concrete ballast blocks */}
          {[depth / 2 - 0.05, -depth / 2 + 0.05].map((z) => (
            <mesh key={z} position={[0, 0.06, z]} castShadow receiveShadow>
              <boxGeometry args={[0.3, 0.12, 0.3]} />
              <meshStandardMaterial color="#8d8a84" roughness={0.95} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
