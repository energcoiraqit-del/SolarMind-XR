import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { ITEMS, ZONES } from '../data/items';
import { getState, setChatOpen } from '../store';
import { wasDrag } from './input';

/**
 * Soly, the flying guide robot. Built from simple shapes (no human avatar):
 * a round white body with a screen face, glowing eyes, an antenna and a
 * thruster glow. On screens it floats at the left edge of the view, just above
 * eye level and clear of the corner buttons, so it never
 * covers the device or its card; during the quiz it hovers beside the device
 * the question is about. Tap it to open the chat.
 */
const STATION_SPOT = new THREE.Vector3(-0.55, 2.15, -5.15);

export function Soly() {
  const { camera } = useThree();
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const mouth = useRef<THREE.Mesh>(null);
  const tip = useRef<THREE.MeshStandardMaterial>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const target = useRef(new THREE.Vector3(0, 1.8, 3.6));
  const prev = useRef(new THREE.Vector3());
  const local = useRef(new THREE.Vector3());

  useFrame(({ clock }, dtRaw) => {
    const g = root.current;
    if (!g) return;
    const dt = Math.min(dtRaw, 0.05);
    const t = clock.elapsedTime;
    const s = getState();
    const cam = camera.getWorldPosition(new THREE.Vector3());

    // Where should Soly be?
    const focus = s.selected ?? s.focusItem;
    const it = focus ? ITEMS.find((i) => i.id === focus) : undefined;
    const cam3 = camera as THREE.PerspectiveCamera;
    prev.current.copy(g.position);
    if (!s.inXR && (s.selected || !it) && !(s.nearStation && Object.keys(s.quiz).length > 0)) {
      // Screens: float at the left edge of the view, a bit below eye level, so
      // the device and its card in the middle are never covered. Smoothing is
      // done in the camera's own space, so turning never sweeps Soly across.
      const halfV = THREE.MathUtils.degToRad((cam3.fov ?? 70) / 2);
      const halfH = Math.atan(Math.tan(halfV) * (cam3.aspect ?? 1.6));
      const d = 2.0;
      const edge = Math.tan(halfH) * d;
      local.current.set(-Math.min(edge * 0.86, edge - 0.21), Math.tan(halfV) * d * 0.08, -d);
      camera.updateMatrixWorld();
      const now = camera.worldToLocal(g.position.clone());
      now.lerp(local.current, 1 - Math.exp(-dt * 6));
      // While catching up (e.g. walking fast) keep it inside the left edge of the view.
      if (now.z < -0.6) now.x = Math.max(now.x, -(Math.tan(halfH) * -now.z - 0.22));
      g.position.copy(camera.localToWorld(now));
    } else {
      if (it) {
        // Quiz: hover beside the device the question is about (to its side, not over it).
        const v = ZONES[it.zone].view;
        const rot = Math.atan2(v[0] - it.pos[0], v[1] - it.pos[1]);
        const fwd = new THREE.Vector3(Math.sin(rot), 0, Math.cos(rot));
        const side = new THREE.Vector3(Math.cos(rot), 0, -Math.sin(rot));
        const lift = it.kind === 'pv' ? 2.0 : 1.7;
        target.current.set(it.pos[0], lift, it.pos[1]).addScaledVector(side, 1.05).addScaledVector(fwd, 0.4);
      } else if (s.nearStation && Object.keys(s.quiz).length > 0) {
        target.current.copy(STATION_SPOT);
      } else {
        // VR: float beside the trainee, ahead and to the left, a little below the eyes.
        const dir = camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize();
        const left = new THREE.Vector3(dir.z, 0, -dir.x);
        target.current.copy(cam).addScaledVector(dir, 1.5).addScaledVector(left, 0.75).setY(cam.y - 0.1);
      }
      g.position.lerp(target.current, 1 - Math.exp(-dt * 2.2));
    }
    const vel = g.position.clone().sub(prev.current).divideScalar(Math.max(dt, 1e-3));

    // Hover bob, lean into motion, face the trainee.
    if (body.current) {
      body.current.position.y = Math.sin(t * 2.1) * 0.035;
      body.current.rotation.z = THREE.MathUtils.clamp(-vel.x * 0.15, -0.35, 0.35);
    }
    g.lookAt(cam.x, g.position.y, cam.z);

    // Blink every ~3.5 s; mouth and antenna move while talking.
    if (eyes.current) eyes.current.scale.y = (t % 3.5) < 0.12 ? 0.15 : 1;
    if (mouth.current) mouth.current.scale.x = s.speaking ? 0.55 + 0.45 * Math.abs(Math.sin(t * 13)) : 0.35;
    if (tip.current) tip.current.emissiveIntensity = s.speaking ? 1.4 + Math.sin(t * 10) * 0.6 : 0.5;
    if (shadow.current) {
      shadow.current.position.set(g.position.x, 0.012, g.position.z);
      const k = 1 - Math.min(0.6, (g.position.y - 1) * 0.25);
      shadow.current.scale.setScalar(k);
    }
  });

  const open = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (!wasDrag()) setChatOpen(true); };

  return (
    <>
      <group ref={root} position={[0, 1.8, 3.6]}>
        <group ref={body} onClick={open} onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')}>
          {/* body */}
          <mesh scale={[1, 0.92, 0.95]}>
            <sphereGeometry args={[0.17, 40, 32]} />
            <meshStandardMaterial color="#ffffff" roughness={0.25} metalness={0.05} />
          </mesh>
          {/* orange belt */}
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.04, 0]}>
            <torusGeometry args={[0.158, 0.012, 12, 48]} />
            <meshStandardMaterial color="#0088cc" roughness={0.4} />
          </mesh>
          {/* screen face */}
          <mesh position={[0, 0.025, 0.132]} scale={[1, 0.78, 0.35]}>
            <sphereGeometry args={[0.105, 32, 24]} />
            <meshStandardMaterial color="#10161c" roughness={0.15} metalness={0.3} />
          </mesh>
          <group ref={eyes} position={[0, 0.04, 0.168]}>
            {[-0.04, 0.04].map((x) => (
              <mesh key={x} position={[x, 0, 0]}>
                <capsuleGeometry args={[0.013, 0.018, 4, 12]} />
                <meshBasicMaterial color="#5ef0ff" toneMapped={false} />
              </mesh>
            ))}
          </group>
          <mesh ref={mouth} position={[0, -0.012, 0.17]}>
            <boxGeometry args={[0.05, 0.008, 0.004]} />
            <meshBasicMaterial color="#5ef0ff" toneMapped={false} />
          </mesh>
          {/* ears */}
          {[-1, 1].map((k) => (
            <mesh key={k} position={[k * 0.168, 0.01, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.035, 0.035, 0.03, 24]} />
              <meshStandardMaterial color="#0088cc" roughness={0.4} />
            </mesh>
          ))}
          {/* antenna */}
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.005, 0.005, 0.07, 8]} />
            <meshStandardMaterial color="#9aa3ab" />
          </mesh>
          <mesh position={[0, 0.24, 0]}>
            <sphereGeometry args={[0.018, 16, 12]} />
            <meshStandardMaterial ref={tip} color="#ffcc00" emissive="#ffcc00" emissiveIntensity={0.5} />
          </mesh>
          {/* thruster glow */}
          <mesh position={[0, -0.18, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.06, 0.12, 24, 1, true]} />
            <meshBasicMaterial color="#ffcc00" transparent opacity={0.45} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
        </group>
      </group>
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.16, 32]} />
        <meshBasicMaterial color="#000" transparent opacity={0.12} depthWrite={false} />
      </mesh>
    </>
  );
}
