import { Suspense, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Loader, OrbitControls, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { PvArray } from './models/SolarPanel';
import { DcProtectionBox, HybridInverter, LifepoBattery, type SwitchId } from './models/Equipment';

const BASE = import.meta.env.BASE_URL;

/** Load a CC0 Poly Haven PBR texture set (diffuse + normal + roughness) and tile it. */
function usePbr(slug: string, repeat: [number, number]) {
  const [map, normalMap, roughnessMap] = useTexture([
    `${BASE}assets/tex/${slug}_diff.jpg`,
    `${BASE}assets/tex/${slug}_nor_gl.jpg`,
    `${BASE}assets/tex/${slug}_rough.jpg`,
  ]);
  // useTexture returns one texture per URL, so all three are always present.
  if (!map || !normalMap || !roughnessMap) throw new Error(`PBR texture set "${slug}" did not load`);
  for (const t of [map, normalMap, roughnessMap]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
    t.anisotropy = 8;
  }
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, normalMap, roughnessMap };
}

/** Sun high in the southern sky (+Z is south in this scene), like a summer midday in Baghdad. */
const SUN: [number, number, number] = [4, 9, 7];

type Vec3 = [number, number, number];

/** A cable or conduit following a smooth path. */
function Cable({ points, radius, color, roughness = 0.6 }: { points: Vec3[]; radius: number; color: string; roughness?: number }) {
  const geometry = useMemo(
    () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 64, radius, 10, false),
    [points, radius],
  );
  return (
    <mesh geometry={geometry} castShadow>
      <meshStandardMaterial color={color} roughness={roughness} />
    </mesh>
  );
}

function Roof() {
  const concrete = usePbr('concrete_floor_02', [6, 5]);
  const wall = usePbr('beige_wall_001', [3, 2]);

  // Roof slab: x from -9 to 11, z from -8 to 8.
  const parapets: { pos: Vec3; size: Vec3 }[] = [
    { pos: [1, 0.5, -8], size: [20, 1, 0.25] },
    { pos: [1, 0.5, 8], size: [20, 1, 0.25] },
    { pos: [-9, 0.5, 0], size: [0.25, 1, 16] },
    { pos: [11, 0.5, 0], size: [0.25, 1, 16] },
  ];

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1, 0, 0]} receiveShadow>
        <planeGeometry args={[20, 16]} />
        <meshStandardMaterial {...concrete} roughness={1} />
      </mesh>
      {parapets.map(({ pos, size }) => (
        <mesh key={pos.join()} position={pos} castShadow receiveShadow>
          <boxGeometry args={size} />
          <meshStandardMaterial {...wall} roughness={1} />
        </mesh>
      ))}

      {/* Stair room ("bitouna"); its front wall (z = -2) carries the equipment */}
      <mesh position={[6.5, 1.4, -4]} castShadow receiveShadow>
        <boxGeometry args={[4, 2.8, 4]} />
        <meshStandardMaterial {...wall} roughness={1} />
      </mesh>
      <mesh position={[6.5, 2.85, -4]} castShadow>
        <boxGeometry args={[4.2, 0.1, 4.2]} />
        <meshStandardMaterial color="#c4b597" roughness={0.9} />
      </mesh>
      {/* Steel door on the side wall */}
      <mesh position={[4.49, 1.05, -3.2]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.9, 2.1]} />
        <meshStandardMaterial color="#4b5563" metalness={0.5} roughness={0.5} />
      </mesh>

      {/* Water tank on a steel stand, a fixture of every Iraqi roof */}
      <group position={[9.2, 0, -5.8]}>
        {[
          [-0.5, -0.5],
          [0.5, -0.5],
          [-0.5, 0.5],
          [0.5, 0.5],
        ].map(([x, z]) => (
          <mesh key={`${x}${z}`} position={[x!, 0.6, z!]} castShadow>
            <boxGeometry args={[0.06, 1.2, 0.06]} />
            <meshStandardMaterial color="#6b7280" metalness={0.6} roughness={0.5} />
          </mesh>
        ))}
        <mesh position={[0, 1.95, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.7, 0.7, 1.5, 40]} />
          <meshStandardMaterial color="#f4f4f2" roughness={0.6} />
        </mesh>
        <mesh position={[0, 2.75, 0]} castShadow>
          <cylinderGeometry args={[0.25, 0.25, 0.1, 24]} />
          <meshStandardMaterial color="#e5e7eb" roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
}

function Scene({
  switches,
  energized,
  onToggle,
}: {
  switches: Record<SwitchId, boolean>;
  energized: boolean;
  onToggle: (id: SwitchId) => void;
}) {
  return (
    <>
      {/* Real CC0 HDRI (Poly Haven, qwantani_noon_puresky): a true blue sky plus
          physically based ambient light and reflections. */}
      <Environment files={`${import.meta.env.BASE_URL}assets/hdri/sky.hdr`} background environmentIntensity={1.0} />
      <directionalLight
        position={SUN}
        intensity={2.0}
        color="#fff4e0"
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-camera-near={0.5}
        shadow-camera-far={40}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />

      <Roof />

      {/* PV array of six 500 W modules (3 kW shown), facing south */}
      <group position={[-1.2, 0, 1]}>
        <PvArray count={6} tiltDeg={30} />
      </group>

      {/* Equipment on the stair-room wall */}
      <group position={[5.0, 1.62, -2]}>
        <DcProtectionBox switches={switches} onToggle={onToggle} />
      </group>
      <group position={[6.05, 1.55, -2]}>
        <HybridInverter energized={energized} />
      </group>
      <group position={[7.3, 0.82, -2]}>
        <LifepoBattery />
      </group>

      {/* PV conduit from the array to the DC box */}
      <Cable
        radius={0.016}
        color="#9ca3af"
        points={[
          [2.3, 0.06, 0.05],
          [3.6, 0.04, -1.2],
          [5.0, 0.04, -1.93],
          [5.0, 0.7, -1.95],
          [5.0, 1.38, -1.95],
        ]}
      />
      {/* DC box to inverter PV input */}
      <Cable
        radius={0.012}
        color="#9ca3af"
        points={[
          [5.1, 1.39, -1.93],
          [5.3, 1.12, -1.93],
          [5.85, 1.1, -1.93],
          [5.95, 1.21, -1.9],
        ]}
      />
      {/* Battery cables (red +, black −) to the inverter */}
      <Cable
        radius={0.011}
        color="#b91c1c"
        roughness={0.45}
        points={[
          [7.22, 0.5, -1.77],
          [7.0, 0.42, -1.75],
          [6.4, 0.6, -1.85],
          [6.06, 1.18, -1.88],
        ]}
      />
      <Cable
        radius={0.011}
        color="#111827"
        roughness={0.45}
        points={[
          [7.38, 0.5, -1.77],
          [7.1, 0.38, -1.75],
          [6.5, 0.56, -1.85],
          [6.1, 1.18, -1.87],
        ]}
      />

      <OrbitControls
        makeDefault
        target={[4.2, 1.3, -1.2]}
        minDistance={1.2}
        maxDistance={18}
        maxPolarAngle={Math.PI * 0.48}
        enableDamping
      />
    </>
  );
}

type Status = 'idle' | 'fault' | 'done';

export default function Workshop() {
  const [on, setOn] = useState<Record<SwitchId, boolean>>({ bat: false, pv: false });
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('ابدأ: شغّل قاطع البطارية (BAT 250A)، بعدها قاطع الألواح (PV 32A).');

  const energized = on.bat && on.pv && status !== 'fault';

  function toggle(id: SwitchId) {
    if (status === 'done') return; // task finished
    const turningOn = !on[id];

    // Wrong order: energising the PV side before the battery trips the system.
    if (turningOn && id === 'pv' && !on.bat) {
      setOn({ bat: false, pv: false });
      setStatus('fault');
      setMessage(
        '⚠️ خطأ: شغّلت قاطع الألواح (PV) قبل قاطع البطارية. النظام فصل للحماية. أطفئ وأعد التشغيل بالترتيب: البطارية أولاً.',
      );
      return;
    }

    const next = { ...on, [id]: turningOn };
    setOn(next);

    if (next.bat && next.pv) {
      setStatus('done');
      setMessage('✅ أحسنت! شغّلت المنظومة بالتسلسل الصحيح: البطارية ثم الألواح. الإنفرتر اشتغل الآن.');
    } else if (turningOn && id === 'bat') {
      setStatus('idle');
      setMessage('زين، قاطع البطارية اشتغل ✓ — هسه شغّل قاطع الألواح (PV 32A).');
    } else {
      setStatus('idle');
      setMessage('ابدأ: شغّل قاطع البطارية (BAT 250A)، بعدها قاطع الألواح (PV 32A).');
    }
  }

  function reset() {
    setOn({ bat: false, pv: false });
    setStatus('idle');
    setMessage('ابدأ: شغّل قاطع البطارية (BAT 250A)، بعدها قاطع الألواح (PV 32A).');
  }

  const statusColor =
    status === 'fault' ? 'text-red-300' : status === 'done' ? 'text-emerald-300' : 'text-slate-200';

  return (
    <>
      <Canvas shadows camera={{ position: [2.6, 3.2, 7.8], fov: 45 }} dpr={[1, 2]} gl={{ toneMappingExposure: 0.9 }}>
        <Suspense fallback={null}>
          <Scene switches={on} energized={energized} onToggle={toggle} />
        </Suspense>
      </Canvas>

      {/* Task panel (RTL) */}
      <div className="absolute end-4 top-20 w-72 max-w-[85vw] rounded-xl border border-white/10 bg-slate-900/85 p-4 text-right shadow-xl backdrop-blur">
        <div className="mb-1 flex items-center justify-between">
          <span className="rounded bg-sky-500/20 px-2 py-0.5 text-xs text-sky-300">المهمة ١</span>
          <h2 className="text-sm font-bold text-white">تشغيل المنظومة بأمان</h2>
        </div>
        <p className="mb-3 text-xs leading-relaxed text-slate-400">
          اضغط على القواطع داخل صندوق الحماية بالتسلسل الصحيح لتشغيل الإنفرتر.
        </p>

        <div className="mb-3 flex gap-2">
          <Pill label="البطارية" done={on.bat} />
          <Pill label="الألواح PV" done={on.pv} />
          <Pill label="الإنفرتر" done={energized} />
        </div>

        <p className={`min-h-[3.5rem] text-xs leading-relaxed ${statusColor}`}>{message}</p>

        <button
          onClick={reset}
          className="mt-2 w-full rounded-lg bg-white/10 px-3 py-1.5 text-xs text-slate-200 transition hover:bg-white/20"
        >
          إعادة المحاولة
        </button>
      </div>

      {/* Progress bar while the HDRI + textures load, instead of a black screen */}
      <Loader
        containerStyles={{ background: 'rgba(15,23,42,0.85)' }}
        dataStyles={{ color: '#e2e8f0', fontSize: '0.8rem' }}
        barStyles={{ background: '#38bdf8' }}
        dataInterpolation={(p) => `جارٍ تحميل الورشة… ${p.toFixed(0)}%`}
      />
    </>
  );
}

function Pill({ label, done }: { label: string; done: boolean }) {
  return (
    <span
      className={`flex-1 rounded-md px-1 py-1 text-center text-[11px] font-medium transition ${
        done ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/5 text-slate-400'
      }`}
    >
      {done ? '✓ ' : ''}
      {label}
    </span>
  );
}
