import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import { XR } from '@react-three/xr';
import * as THREE from 'three';
import type { SimulationTelemetryState } from '@solarmind/physics-engine';
import type { FocusTarget } from '@solarmind/socratic-tutor';
import { xrStore } from '../xr';
import { useLang, type StringKey } from '../i18n';

/**
 * Interactive 3D hybrid solar room.
 *
 * Every visual is driven by the physics telemetry: cell colours and heat glow
 * on the battery rack, the BMS LED, the generator breaker lever and heat bar,
 * the inverter LCD, the SPD and earthing hardware, and animated power-flow
 * particles whose speed and direction follow the actual power.
 */

export type LabComponent = Exclude<FocusTarget, 'audit'>;
type Vec3 = [number, number, number];

interface SceneProps {
  state: SimulationTelemetryState;
  focus: FocusTarget[];
  selected: LabComponent | null;
  onSelect: (component: LabComponent) => void;
}

const LABEL_KEYS: Record<LabComponent, StringKey> = {
  pv: 'compPv',
  inverter: 'compInverter',
  battery: 'compBattery',
  generator: 'compGenerator',
  protection: 'compProtection',
  loads: 'compLoads',
};

// Equipment positions (metres). The back wall is at z = -2.
const POS: Record<LabComponent, Vec3> = {
  pv: [-2.75, 0.95, 0.7],
  inverter: [0, 1.55, -1.86],
  generator: [-1.6, 1.85, -1.9],
  protection: [1.2, 2.0, -1.9],
  battery: [1.95, 0.72, -1.45],
  loads: [3.35, 1.45, -1.9],
};

// Cable endpoints for power flows.
const FLOW = {
  pv: { from: [-1.85, 1.0, 0.25] as Vec3, to: [-0.3, 1.2, -1.72] as Vec3 },
  battery: { from: [1.95, 1.45, -1.45] as Vec3, to: [0.3, 1.17, -1.72] as Vec3 },
  source: { from: [-1.3, 1.7, -1.8] as Vec3, to: [-0.36, 1.6, -1.72] as Vec3 },
  external: { from: [-3.95, 2.7, -1.85] as Vec3, to: [-1.6, 2.25, -1.85] as Vec3 },
  loads: { from: [0.36, 1.8, -1.72] as Vec3, to: [3.1, 1.5, -1.82] as Vec3 },
};

const lerpColor = (stops: [number, string][], value: number): THREE.Color => {
  const first = stops[0]!;
  const last = stops[stops.length - 1]!;
  if (value <= first[0]) return new THREE.Color(first[1]);
  if (value >= last[0]) return new THREE.Color(last[1]);
  for (let i = 1; i < stops.length; i++) {
    const [x1, c1] = stops[i]!;
    const [x0, c0] = stops[i - 1]!;
    if (value <= x1) return new THREE.Color(c0).lerp(new THREE.Color(c1), (value - x0) / (x1 - x0));
  }
  return new THREE.Color(last[1]);
};

// ---------------------------------------------------------------------------
// Shared building blocks
// ---------------------------------------------------------------------------

/** Wraps a component with selection, hover cursor, a label and a pulsing focus halo. */
function Interactive({
  id,
  size,
  position,
  focused,
  selected,
  onSelect,
  labelOffset = 0.18,
  children,
}: {
  id: LabComponent;
  size: Vec3;
  position: Vec3;
  focused: boolean;
  selected: boolean;
  onSelect: (c: LabComponent) => void;
  labelOffset?: number;
  children: ReactNode;
}) {
  const { t } = useLang();
  const [hovered, setHovered] = useState(false);
  const haloRef = useRef<THREE.LineBasicMaterial>(null);
  const edges = useMemo(
    () => new THREE.EdgesGeometry(new THREE.BoxGeometry(size[0] * 1.12, size[1] * 1.12, size[2] * 1.3)),
    [size],
  );

  useFrame(({ clock }) => {
    if (haloRef.current) {
      haloRef.current.opacity = focused ? 0.55 + 0.45 * Math.sin(clock.elapsedTime * 4) : selected || hovered ? 0.8 : 0;
    }
  });

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  return (
    <group
      position={position}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onSelect(id);
      }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {children}
      <lineSegments geometry={edges}>
        <lineBasicMaterial ref={haloRef} color={focused ? '#f59e0b' : '#38bdf8'} transparent opacity={0} />
      </lineSegments>
      <Html position={[0, size[1] / 2 + labelOffset, 0]} center distanceFactor={7} zIndexRange={[10, 0]}>
        <div
          className={`pointer-events-none whitespace-nowrap rounded px-2 py-0.5 text-[11px] font-semibold shadow ${
            focused ? 'bg-amber-500 text-slate-950' : 'bg-slate-900/85 text-slate-100'
          }`}
        >
          {t(LABEL_KEYS[id])}
        </div>
      </Html>
    </group>
  );
}

/** Glowing particles that travel along a cable; speed follows |power| and direction its sign. */
function FlowParticles({ from, to, powerW, color }: { from: Vec3; to: Vec3; powerW: number; color: string }) {
  const count = 5;
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const phase = useRef(0);
  const start = useMemo(() => new THREE.Vector3(...from), [from]);
  const end = useMemo(() => new THREE.Vector3(...to), [to]);
  const active = Math.abs(powerW) > 20;
  const speed = Math.min(1.4, Math.max(0.15, Math.abs(powerW) / 2500)) * Math.sign(powerW);

  useFrame((_, delta) => {
    phase.current = (phase.current + delta * speed + 1) % 1;
    refs.current.forEach((mesh, i) => {
      if (!mesh) return;
      const t = (phase.current + i / count) % 1;
      mesh.position.lerpVectors(start, end, t);
      mesh.visible = active;
    });
  });

  return (
    <group>
      <Line points={[from, to]} color={active ? color : '#475569'} lineWidth={active ? 2 : 1} transparent opacity={0.7} />
      {Array.from({ length: count }, (_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            refs.current[i] = m;
          }}
        >
          <sphereGeometry args={[0.035, 12, 12]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/** A breaker handle that animates between ON (up) and TRIPPED (down). */
function BreakerLever({ position, tripped }: { position: Vec3; tripped: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!ref.current) return;
    const target = tripped ? 0.7 : -0.5;
    ref.current.rotation.x += (target - ref.current.rotation.x) * Math.min(1, delta * 8);
  });
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[0.1, 0.16, 0.05]} />
        <meshStandardMaterial color="#e2e8f0" />
      </mesh>
      <group ref={ref} position={[0, 0, 0.03]}>
        <mesh position={[0, 0.05, 0.02]}>
          <boxGeometry args={[0.04, 0.1, 0.04]} />
          <meshStandardMaterial color={tripped ? '#dc2626' : '#1e293b'} />
        </mesh>
      </group>
    </group>
  );
}

/** Indicator lamp; `blink` makes it flash. */
function Lamp({ position, color, blink = false, size = 0.035 }: { position: Vec3; color: string; blink?: boolean; size?: number }) {
  const ref = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.opacity = blink ? (Math.sin(clock.elapsedTime * 10) > 0 ? 1 : 0.15) : 1;
  });
  return (
    <mesh position={position}>
      <sphereGeometry args={[size, 16, 16]} />
      <meshBasicMaterial ref={ref} color={color} transparent toneMapped={false} />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// Equipment
// ---------------------------------------------------------------------------

function PvArray({ state }: { state: SimulationTelemetryState }) {
  const sun = state.pv.irradianceWm2 / 1000;
  const panelColor = useMemo(() => new THREE.Color('#1e3a8a'), []);
  const glow = useMemo(() => new THREE.Color('#60a5fa').multiplyScalar(0.25 * sun), [sun]);
  const panels: Vec3[] = [];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 6; col++) panels.push([(col - 2.5) * 0.42, 0, (row - 0.5) * 0.66]);
  }
  return (
    <group>
      {/* Rack legs */}
      {[-1.15, 1.15].map((x) => (
        <group key={x}>
          <mesh position={[x, -0.55, -0.35]}>
            <boxGeometry args={[0.05, 0.55, 0.05]} />
            <meshStandardMaterial color="#94a3b8" />
          </mesh>
          <mesh position={[x, -0.75, 0.35]}>
            <boxGeometry args={[0.05, 0.25, 0.05]} />
            <meshStandardMaterial color="#94a3b8" />
          </mesh>
        </group>
      ))}
      <group rotation={[-0.55, 0, 0]} position={[0, -0.35, 0]}>
        {panels.map((p, i) => (
          <mesh key={i} position={p}>
            <boxGeometry args={[0.39, 0.03, 0.62]} />
            <meshStandardMaterial color={panelColor} emissive={glow} metalness={0.5} roughness={0.25} />
          </mesh>
        ))}
        <mesh position={[0, -0.025, 0]}>
          <boxGeometry args={[2.6, 0.02, 1.4]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.4} />
        </mesh>
      </group>
    </group>
  );
}

/** Draws the inverter's LCD into a canvas texture (works in VR too, unlike DOM overlays). */
function useInverterLcd(state: SimulationTelemetryState): THREE.CanvasTexture {
  const { canvas, texture } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 320;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { canvas: c, texture: tex };
  }, []);

  const { inverter, pv, battery, generator, grid, faults } = state;
  const critical = faults.find((f) => f.severity === 'critical' && f.code !== 'IEC_AUDIT_FAILED');
  useEffect(() => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const alarm = Boolean(critical) || inverter.mode === 'output-off';
    ctx.fillStyle = alarm ? '#450a0a' : '#082f49';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = alarm ? '#fecaca' : '#e0f2fe';
    ctx.font = 'bold 34px monospace';
    const modeText = { grid: 'GRID', generator: 'GENERATOR', 'off-grid': 'BATTERY', 'output-off': 'OUTPUT OFF' }[inverter.mode];
    const sign = battery.currentA >= 0 ? '+' : '';
    const acIn =
      inverter.acSource === 'generator'
        ? `GEN ${generator.currentA.toFixed(1)}A ${generator.voltageV.toFixed(0)}V`
        : inverter.acSource === 'grid'
          ? `GRID ${grid.voltageV.toFixed(0)}V`
          : 'AC IN  ---';
    const lines = [
      `MODE ${modeText}`,
      `PV   ${pv.harvestedDcPowerW.toFixed(0)} W`,
      `BAT  ${battery.socPct.toFixed(0)}% ${sign}${battery.currentA.toFixed(0)}A`,
      `LOAD ${inverter.loadPowerW.toFixed(0)} W`,
      acIn,
    ];
    lines.forEach((line, i) => ctx.fillText(line, 22, 52 + i * 52));
    if (critical) {
      ctx.fillStyle = '#f87171';
      ctx.font = 'bold 22px monospace';
      ctx.fillText(`! ${critical.code}`, 22, 306);
    }
    texture.needsUpdate = true;
  }, [canvas, texture, inverter, pv, battery, generator, grid, critical]);

  return texture;
}

function Inverter({ state }: { state: SimulationTelemetryState }) {
  const lcd = useInverterLcd(state);
  const damaged = state.inverter.damaged;
  return (
    <group>
      <mesh>
        <boxGeometry args={[0.7, 0.9, 0.22]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.12, 0.112]}>
        <planeGeometry args={[0.5, 0.31]} />
        <meshBasicMaterial map={lcd} toneMapped={false} />
      </mesh>
      <Lamp position={[-0.25, -0.3, 0.115]} color={state.loads.served ? '#22c55e' : '#475569'} size={0.022} />
      <Lamp
        position={[-0.17, -0.3, 0.115]}
        color={state.faults.some((f) => f.severity === 'critical') ? '#ef4444' : '#475569'}
        blink={damaged}
        size={0.022}
      />
      {damaged && <Lamp position={[0, 0, 0.13]} color="#ef4444" blink size={0.12} />}
    </group>
  );
}

function BatteryRack({ state }: { state: SimulationTelemetryState }) {
  const { battery } = state;
  const sorted = [...battery.cellVoltagesV].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)] ?? 3.3;
  const heat = lerpColor(
    [
      [35, '#2563eb'],
      [45, '#f59e0b'],
      [55, '#dc2626'],
    ],
    battery.temperatureC,
  );
  const blocked = !battery.bms.chargeEnabled || !battery.bms.dischargeEnabled;
  const ledColor = blocked ? '#ef4444' : battery.bms.alarms.length > 0 ? '#f59e0b' : '#22c55e';
  const glow = Math.min(1, Math.max(0, (battery.temperatureC - 40) / 15));

  return (
    <group>
      {/* Cabinet */}
      <mesh position={[0, 0, -0.27]}>
        <boxGeometry args={[0.85, 1.35, 0.03]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>
      {[-0.43, 0.43].map((x) => (
        <mesh key={x} position={[x, 0, 0]}>
          <boxGeometry args={[0.03, 1.35, 0.56]} />
          <meshStandardMaterial color="#374151" />
        </mesh>
      ))}
      {/* 16 cells, 4 x 4, bottom-left is cell #1 */}
      {battery.cellVoltagesV.map((v, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const deviation = Math.min(1, Math.max(0, Math.abs(v - median) / 0.15));
        return (
          <mesh key={i} position={[(col - 1.5) * 0.19, (row - 1.5) * 0.28 - 0.06, 0]}>
            <boxGeometry args={[0.16, 0.24, 0.42]} />
            <meshStandardMaterial
              color={heat}
              emissive={deviation > 0.35 ? '#ef4444' : '#000000'}
              emissiveIntensity={deviation * 1.6}
              roughness={0.5}
            />
          </mesh>
        );
      })}
      {/* BMS on top */}
      <mesh position={[0, 0.6, 0.05]}>
        <boxGeometry args={[0.6, 0.12, 0.3]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <Lamp position={[0.2, 0.6, 0.21]} color={ledColor} blink={blocked} />
      <pointLight position={[0, 0, 0.5]} color="#f97316" intensity={glow * 3} distance={2.5} />
    </group>
  );
}

function GeneratorPanel({ state }: { state: SimulationTelemetryState }) {
  const g = state.generator;
  const overloaded = state.faults.some((f) => f.code === 'GEN_OVERLOAD' || f.code === 'GEN_VOLTAGE_SAG');
  const lampColor = !g.running ? '#475569' : g.breakerTripped ? '#ef4444' : overloaded ? '#f59e0b' : '#22c55e';
  const heat = g.breakerHeatPct / 100;
  const heatColor = lerpColor(
    [
      [0, '#22c55e'],
      [0.6, '#f59e0b'],
      [1, '#ef4444'],
    ],
    heat,
  );
  return (
    <group>
      <mesh>
        <boxGeometry args={[0.55, 0.7, 0.15]} />
        <meshStandardMaterial color="#cbd5e1" />
      </mesh>
      <BreakerLever position={[-0.1, 0.05, 0.08]} tripped={g.breakerTripped} />
      <Lamp position={[0.12, 0.2, 0.08]} color={lampColor} blink={g.breakerTripped || overloaded} />
      <Lamp position={[0.12, 0.08, 0.08]} color={state.grid.available ? '#3b82f6' : '#475569'} size={0.028} />
      {/* Breaker heat bar */}
      <mesh position={[0.12, -0.2, 0.08]}>
        <boxGeometry args={[0.05, 0.22, 0.01]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh position={[0.12, -0.31 + 0.11 * Math.max(heat, 0.01), 0.088]} scale={[1, Math.max(heat, 0.01), 1]}>
        <boxGeometry args={[0.04, 0.22, 0.01]} />
        <meshBasicMaterial color={heatColor} toneMapped={false} />
      </mesh>
    </group>
  );
}

function ProtectionBox({ state }: { state: SimulationTelemetryState }) {
  const spdOk = state.installation.dcSpdInstalled;
  const earthed = state.installation.frameEarthingConnected;
  return (
    <group>
      <mesh>
        <boxGeometry args={[0.5, 0.6, 0.15]} />
        <meshStandardMaterial color="#e2e8f0" />
      </mesh>
      {/* DC SPD module: solid green when installed, red wireframe placeholder when missing */}
      <mesh position={[-0.12, 0.15, 0.09]}>
        <boxGeometry args={[0.12, 0.16, 0.06]} />
        {spdOk ? (
          <meshStandardMaterial color="#16a34a" />
        ) : (
          <meshBasicMaterial color="#ef4444" wireframe />
        )}
      </mesh>
      <BreakerLever position={[0.1, 0.12, 0.08]} tripped={state.battery.breakerTripped} />
      <mesh position={[0, -0.15, 0.08]}>
        <boxGeometry args={[0.36, 0.08, 0.02]} />
        <meshStandardMaterial color="#94a3b8" />
      </mesh>
      {earthed ? (
        <Line
          points={[
            [0, -0.3, 0.05],
            [0, -2.0, 0.08],
            [-2.7, -2.0, 2.3],
            [-3.95, -1.5, 2.6],
          ]}
          color="#84cc16"
          lineWidth={3}
          dashed
          dashSize={0.08}
          gapSize={0.04}
        />
      ) : null}
    </group>
  );
}

function Loads({ state }: { state: SimulationTelemetryState }) {
  const on = state.loads.served && state.inverter.loadPowerW > 0;
  const smartOn = on && !state.loads.smartLoadShed && state.loads.smartW > 0;
  return (
    <group>
      <mesh>
        <boxGeometry args={[0.45, 0.55, 0.12]} />
        <meshStandardMaterial color="#e5e7eb" />
      </mesh>
      {[-0.12, 0, 0.12].map((x, i) => (
        <Lamp key={x} position={[x, 0.12, 0.08]} color={(i < 2 ? on : smartOn) ? '#fde68a' : '#334155'} size={0.04} />
      ))}
      {/* Air conditioner unit (smart load) */}
      <mesh position={[0, 0.75, 0]}>
        <boxGeometry args={[0.7, 0.22, 0.2]} />
        <meshStandardMaterial color={smartOn ? '#f8fafc' : '#94a3b8'} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

/** Pulls the camera back on narrow (portrait phone) viewports so the whole room stays in frame. */
function ResponsiveCamera() {
  const { camera, size } = useThree();
  useEffect(() => {
    const aspect = size.width / size.height;
    const distance = aspect < 1 ? 9 : aspect < 1.5 ? 6.2 : 4.4;
    camera.position.set(0.4, 2.3 + (distance - 4.4) * 0.3, distance);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

function Lab({ state, focus, selected, onSelect }: SceneProps) {
  const sun = state.pv.irradianceWm2 / 1000;
  const background = useMemo(
    () => new THREE.Color('#0b1220').lerp(new THREE.Color('#1e3a5f'), Math.min(1, sun)),
    [sun],
  );
  const sourcePower = state.inverter.acSource === 'generator' ? state.generator.powerW : state.grid.powerW;
  const sourceColor = state.inverter.acSource === 'generator' ? '#fb923c' : '#60a5fa';
  const props = (id: LabComponent) => ({
    id,
    focused: focus.includes(id),
    selected: selected === id,
    onSelect,
    position: POS[id],
  });

  return (
    <>
      <color attach="background" args={[background.r, background.g, background.b]} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[-6, 8, 5]} intensity={0.3 + 1.6 * sun} color="#fff7e6" />
      <directionalLight position={[4, 5, 6]} intensity={0.35} />
      <mesh position={[-5, 6.5, 2]}>
        <sphereGeometry args={[0.35, 24, 24]} />
        <meshBasicMaterial color={sun > 0.05 ? '#fde047' : '#334155'} toneMapped={false} />
      </mesh>

      {/* Room */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[12, 9]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh position={[0.6, 1.6, -2.05]}>
        <boxGeometry args={[7.6, 3.2, 0.1]} />
        <meshStandardMaterial color="#334155" />
      </mesh>

      <Interactive {...props('pv')} size={[2.7, 1.2, 1.5]}>
        <PvArray state={state} />
      </Interactive>
      <Interactive {...props('inverter')} size={[0.7, 0.9, 0.22]}>
        <Inverter state={state} />
      </Interactive>
      <Interactive {...props('generator')} size={[0.55, 0.7, 0.15]}>
        <GeneratorPanel state={state} />
      </Interactive>
      <Interactive {...props('protection')} size={[0.5, 0.6, 0.15]}>
        <ProtectionBox state={state} />
      </Interactive>
      <Interactive {...props('battery')} size={[0.85, 1.4, 0.56]}>
        <BatteryRack state={state} />
      </Interactive>
      <Interactive {...props('loads')} size={[0.7, 1.2, 0.2]} labelOffset={0.45}>
        <Loads state={state} />
      </Interactive>

      {/* Power flows */}
      <FlowParticles {...FLOW.pv} powerW={state.pv.harvestedDcPowerW} color="#facc15" />
      <FlowParticles {...FLOW.battery} powerW={-state.battery.powerW} color="#4ade80" />
      <FlowParticles {...FLOW.source} powerW={sourcePower} color={sourceColor} />
      <FlowParticles {...FLOW.external} powerW={sourcePower} color={sourceColor} />
      <FlowParticles {...FLOW.loads} powerW={state.inverter.loadPowerW} color="#f472b6" />

      <ResponsiveCamera />
      <OrbitControls
        makeDefault
        target={[0.2, 1.25, -1.0]}
        minDistance={2.5}
        maxDistance={13}
        maxPolarAngle={Math.PI * 0.49}
      />
    </>
  );
}

export default function SolarLabScene(props: SceneProps) {
  return (
    <Canvas camera={{ position: [0.4, 2.3, 4.4], fov: 52 }} dpr={[1, 2]}>
      <XR store={xrStore}>
        <Lab {...props} />
      </XR>
    </Canvas>
  );
}
