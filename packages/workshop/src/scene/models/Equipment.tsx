import { useMemo, useState } from 'react';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { labelTexture } from '../textures';

/**
 * Wall-mounted equipment for the workshop: hybrid inverter, LiFePO4 battery
 * module and a DC protection box. Sizes follow typical 8 kW residential
 * products; all branding is neutral. Each model is placed with its back
 * against the wall plane (local z = 0) and its front facing +Z.
 */

const whiteShell = new THREE.MeshStandardMaterial({ color: '#eef0f2', roughness: 0.4, metalness: 0.05, envMapIntensity: 1.2 });
const darkGlass = new THREE.MeshPhysicalMaterial({ color: '#0e1116', roughness: 0.12, metalness: 0.2, clearcoat: 1, envMapIntensity: 1.4 });
const finMetal = new THREE.MeshStandardMaterial({ color: '#b8bec4', metalness: 0.85, roughness: 0.3, envMapIntensity: 1.5 });
const greyPlastic = new THREE.MeshStandardMaterial({ color: '#8f969c', roughness: 0.55 });
const blackPlastic = new THREE.MeshStandardMaterial({ color: '#1a1c1f', roughness: 0.6 });

function Gland({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh material={blackPlastic}>
        <cylinderGeometry args={[0.012, 0.014, 0.025, 16]} />
      </mesh>
      <mesh position={[0, -0.016, 0]} material={blackPlastic}>
        <cylinderGeometry args={[0.009, 0.009, 0.01, 6]} />
      </mesh>
    </group>
  );
}

function Led({ position, color }: { position: [number, number, number]; color: string }) {
  return (
    <mesh position={position}>
      <circleGeometry args={[0.006, 16]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  );
}

/** Live LCD drawn on a canvas, so it can show real simulation values later. */
function useLcd(lines: string[], on = true) {
  const key = lines.join('|');
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 384;
    c.height = 224;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = on ? '#0c3b52' : '#0a1418';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = on ? '#d6f3ff' : '#35505c';
    ctx.font = '600 30px Consolas, monospace';
    lines.forEach((line, i) => ctx.fillText(line, 18, 46 + i * 44));
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, on]);
}

const INVERTER = { w: 0.52, h: 0.64, d: 0.21 };

export function HybridInverter({ energized = true }: { energized?: boolean }) {
  const lcd = useLcd(
    energized
      ? ['PV    4.82 kW', 'BAT   86 %  +42A', 'LOAD  1.46 kW', 'GRID  ---']
      : ['   -- OFF --', 'PV    0.00 kW', 'BAT   --', 'اضغط القواطع'],
    energized,
  );
  const nameplate = useMemo(
    () =>
      labelTexture(
        [
          { text: 'HYBRID INVERTER', size: 40, color: '#e5e7eb' },
          { text: '8 kW  |  48 V', size: 30, color: '#9ca3af', weight: '400' },
        ],
        512,
        160,
      ),
    [],
  );
  const terminals = useMemo(
    () =>
      labelTexture(
        [{ text: 'PV1+  PV1-   PV2+  PV2-    BAT+  BAT-    GEN    AC-IN   AC-OUT', size: 22, color: '#374151' }],
        1024,
        64,
      ),
    [],
  );
  const { w, h, d } = INVERTER;

  return (
    <group position={[0, 0, d / 2]}>
      <RoundedBox args={[w, h, d]} radius={0.02} smoothness={4} castShadow receiveShadow material={whiteShell} />
      {/* Black glass front panel */}
      <RoundedBox args={[w * 0.82, h * 0.48, 0.006]} radius={0.01} smoothness={3} position={[0, h * 0.14, d / 2 + 0.002]} material={darkGlass} />
      <mesh position={[0, h * 0.2, d / 2 + 0.0065]}>
        <planeGeometry args={[0.2, 0.117]} />
        <meshBasicMaterial map={lcd} toneMapped={false} />
      </mesh>
      <mesh position={[0, h * 0.02, d / 2 + 0.0065]}>
        <planeGeometry args={[0.3, 0.094]} />
        <meshBasicMaterial map={nameplate} transparent />
      </mesh>
      <Led position={[-0.15, h * 0.31, d / 2 + 0.0066]} color={energized ? '#22c55e' : '#334155'} />
      <Led position={[-0.13, h * 0.31, d / 2 + 0.0066]} color={energized ? '#22c55e' : '#334155'} />
      <Led position={[-0.11, h * 0.31, d / 2 + 0.0066]} color={energized ? '#22c55e' : '#f59e0b'} />
      {/* Side cooling fins */}
      {[-1, 1].map((side) =>
        Array.from({ length: 9 }, (_, i) => (
          <mesh key={`${side}-${i}`} position={[side * (w / 2 + 0.006), -h * 0.3 + i * 0.07, 0]} material={finMetal}>
            <boxGeometry args={[0.012, 0.012, d * 0.85]} />
          </mesh>
        )),
      )}
      {/* Terminal labels and cable glands on the underside front edge */}
      <mesh position={[0, -h / 2 + 0.03, d / 2 + 0.001]}>
        <planeGeometry args={[w * 0.95, w * 0.06]} />
        <meshBasicMaterial map={terminals} transparent />
      </mesh>
      {[-0.2, -0.165, -0.115, -0.08, -0.02, 0.015, 0.07, 0.125, 0.185].map((x) => (
        <Gland key={x} position={[x, -h / 2 - 0.012, d * 0.15]} />
      ))}
      {/* Wall bracket */}
      <mesh position={[0, h / 2 - 0.05, -d / 2 - 0.006]} material={finMetal}>
        <boxGeometry args={[w * 0.7, 0.05, 0.012]} />
      </mesh>
    </group>
  );
}

const BATTERY = { w: 0.6, h: 0.78, d: 0.2 };

export function LifepoBattery() {
  const label = useMemo(
    () =>
      labelTexture(
        [
          { text: 'LiFePO4', size: 44, color: '#0f766e' },
          { text: '51.2 V  300 Ah  15.36 kWh', size: 28, color: '#334155', weight: '400' },
        ],
        512,
        150,
      ),
    [],
  );
  const { w, h, d } = BATTERY;
  return (
    <group position={[0, 0, d / 2]}>
      <RoundedBox args={[w, h, d]} radius={0.025} smoothness={4} castShadow receiveShadow material={whiteShell} />
      {/* Dark accent band with SOC indicator */}
      <mesh position={[0, h * 0.28, d / 2 + 0.002]} material={darkGlass}>
        <boxGeometry args={[w * 0.86, 0.09, 0.004]} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[-0.075 + i * 0.05, h * 0.28, d / 2 + 0.0045]}>
          <planeGeometry args={[0.035, 0.012]} />
          <meshBasicMaterial color={i < 3 ? '#22c55e' : '#1f2937'} toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, 0, d / 2 + 0.002]}>
        <planeGeometry args={[0.36, 0.105]} />
        <meshBasicMaterial map={label} transparent />
      </mesh>
      {/* Handles */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (w / 2 + 0.012), h * 0.15, 0]} material={greyPlastic}>
          <boxGeometry args={[0.02, 0.14, 0.05]} />
        </mesh>
      ))}
      {/* Power terminals with red and black covers */}
      <mesh position={[-0.08, -h / 2 + 0.07, d / 2 + 0.015]}>
        <boxGeometry args={[0.05, 0.05, 0.03]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.5} />
      </mesh>
      <mesh position={[0.08, -h / 2 + 0.07, d / 2 + 0.015]} material={blackPlastic}>
        <boxGeometry args={[0.05, 0.05, 0.03]} />
      </mesh>
      {/* Breaker / power switch */}
      <mesh position={[0.2, -h / 2 + 0.07, d / 2 + 0.01]} material={blackPlastic}>
        <boxGeometry args={[0.07, 0.05, 0.02]} />
      </mesh>
    </group>
  );
}

/** DIN-rail device seen through the protection box window. */
function DinDevice({
  x,
  width,
  body = '#f3f4f6',
  handle = '#111827',
  label,
  on,
  onToggle,
}: {
  x: number;
  width: number;
  body?: string;
  handle?: string;
  label: string;
  on?: boolean;
  onToggle?: () => void;
}) {
  const tex = useMemo(() => labelTexture([{ text: label, size: 34, color: '#1f2937' }], 256, 64), [label]);
  const [hovered, setHovered] = useState(false);
  const interactive = !!onToggle;

  // A switchable breaker: handle flips up (green) when ON, down (red) when OFF.
  const handleY = interactive ? (on ? 0.022 : -0.004) : 0.012;
  const handleColor = interactive ? (on ? '#16a34a' : '#b91c1c') : handle;

  return (
    <group
      position={[x, 0, 0]}
      onClick={
        interactive
          ? (e) => {
              e.stopPropagation();
              onToggle!();
            }
          : undefined
      }
      onPointerOver={
        interactive
          ? (e) => {
              e.stopPropagation();
              setHovered(true);
              document.body.style.cursor = 'pointer';
            }
          : undefined
      }
      onPointerOut={
        interactive
          ? () => {
              setHovered(false);
              document.body.style.cursor = 'default';
            }
          : undefined
      }
    >
      <mesh castShadow>
        <boxGeometry args={[width, 0.09, 0.06]} />
        <meshStandardMaterial
          color={body}
          roughness={0.5}
          emissive={hovered ? '#38bdf8' : '#000000'}
          emissiveIntensity={hovered ? 0.4 : 0}
        />
      </mesh>
      <mesh position={[0, handleY, 0.035]}>
        <boxGeometry args={[width * 0.45, 0.022, 0.012]} />
        <meshStandardMaterial color={handleColor} roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.03, 0.0305]}>
        <planeGeometry args={[width * 0.95, width * 0.24]} />
        <meshBasicMaterial map={tex} transparent />
      </mesh>
      {/* Invisible, enlarged click target so the small breaker is easy to tap
          (capped so neighbouring breakers never overlap) */}
      {interactive && (
        <mesh position={[0, 0, 0.1]}>
          <boxGeometry args={[Math.min(width * 1.4, 0.11), 0.15, 0.04]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

const BOX = { w: 0.46, h: 0.42, d: 0.14 };

export type SwitchId = 'bat' | 'pv';

export function DcProtectionBox({
  switches,
  onToggle,
}: {
  switches?: Record<SwitchId, boolean>;
  onToggle?: (id: SwitchId) => void;
} = {}) {
  const { w, h, d } = BOX;
  return (
    <group position={[0, 0, d / 2]}>
      {/* Enclosure back and walls */}
      <mesh position={[0, 0, -d / 2 + 0.005]} receiveShadow material={greyPlastic}>
        <boxGeometry args={[w, h, 0.01]} />
      </mesh>
      {[
        [0, h / 2 - 0.005, w, 0.01],
        [0, -h / 2 + 0.005, w, 0.01],
      ].map(([x, y, bw, bh]) => (
        <mesh key={`${x}-${y}`} position={[x!, y!, 0]} castShadow material={greyPlastic}>
          <boxGeometry args={[bw!, bh!, d]} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (w / 2 - 0.005), 0, 0]} castShadow material={greyPlastic}>
          <boxGeometry args={[0.01, h, d]} />
        </mesh>
      ))}
      {/* DIN rail and devices: DC SPD, PV isolator, battery breaker */}
      <mesh position={[0, 0.02, -d / 2 + 0.02]} material={finMetal}>
        <boxGeometry args={[w * 0.85, 0.035, 0.008]} />
      </mesh>
      <group position={[0, 0.02, -d / 2 + 0.055]}>
        <DinDevice x={-0.14} width={0.072} body="#f8fafc" handle="#16a34a" label="DC SPD" />
        <DinDevice
          x={-0.04}
          width={0.072}
          label="PV 32A"
          on={switches?.pv ?? false}
          onToggle={onToggle ? () => onToggle('pv') : undefined}
        />
        <DinDevice
          x={0.1}
          width={0.14}
          body="#1f2937"
          label="BAT 250A"
          on={switches?.bat ?? false}
          onToggle={onToggle ? () => onToggle('bat') : undefined}
        />
      </group>
      {/* Transparent hinged cover */}
      <mesh position={[0, 0, d / 2 - 0.004]}>
        <boxGeometry args={[w - 0.02, h - 0.02, 0.006]} />
        <meshPhysicalMaterial color="#cfe3ef" transparent opacity={0.22} roughness={0.05} metalness={0} clearcoat={1} />
      </mesh>
      {/* Cable glands underneath */}
      {[-0.15, -0.05, 0.05, 0.15].map((x) => (
        <Gland key={x} position={[x, -h / 2 - 0.012, 0]} />
      ))}
    </group>
  );
}
