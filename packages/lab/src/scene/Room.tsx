import { Environment, Lightformer } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import { TeleportTarget } from '@react-three/xr';
import { useMemo } from 'react';
import * as THREE from 'three';
import { Architecture } from './decor/Architecture';
import { Fixtures } from './decor/Fixtures';
import { epoxyFloor } from './decor/textures';
import { wasDrag } from './input';

/** Training hall, 16 m × 13 m, 3.6 m ceiling. Decor (walls, windows, ceiling, fittings) lives in ./decor. */
export const ROOM = { x0: -8, x1: 8, z0: -6, z1: 7, h: 3.6 };

export function Room({ onFloor, onTeleport }: { onFloor: (p: THREE.Vector3) => void; onTeleport: (p: THREE.Vector3) => void }) {
  const tex = useMemo(() => {
    const t = epoxyFloor();
    t.repeat.set((ROOM.x1 - ROOM.x0) / 4, (ROOM.z1 - ROOM.z0) / 4);
    return t;
  }, []);
  const w = ROOM.x1 - ROOM.x0, d = ROOM.z1 - ROOM.z0, cx = (ROOM.x0 + ROOM.x1) / 2, cz = (ROOM.z0 + ROOM.z1) / 2;
  const click = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (!wasDrag()) onFloor(e.point); };
  return (
    <group>
      <TeleportTarget onTeleport={onTeleport}>
        {/* seamless polished epoxy: low roughness so the windows and ceiling lights reflect softly */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0, cz]} onClick={click}>
          <planeGeometry args={[w, d]} />
          <meshStandardMaterial map={tex} roughness={0.3} envMapIntensity={0.9} />
        </mesh>
      </TeleportTarget>
      <Architecture />
      <Fixtures />
    </group>
  );
}

/**
 * Soft, bright daylight: a sky/ground hemisphere, a warm "sun" key from the
 * front windows and a cool fill, plus a tiny baked environment (rendered once)
 * that gives metals, glass and the epoxy floor believable reflections of the
 * windows and LED panels. No real-time shadow maps (phones / VR); contact
 * shadows are baked textures in ./decor.
 */
export function Lights() {
  return (
    <>
      <hemisphereLight args={['#fdfbf6', '#b9b4aa', 0.85]} />
      <directionalLight position={[3, 7, 12]} intensity={1.15} color="#fff5e8" />
      <directionalLight position={[-6, 5, -8]} intensity={0.35} color="#e4edf8" />
      <Environment resolution={128} frames={1}>
        <color attach="background" args={['#868d93']} />
        {/* LED ceiling panels */}
        {[-5, 0, 5].map((x) => <Lightformer key={x} form="rect" intensity={2.2} position={[x, 3.6, 0]} rotation-x={Math.PI / 2} scale={[2.5, 8, 1]} />)}
        {/* front daylight windows (warm) and the clerestory rows */}
        <Lightformer form="rect" intensity={2.6} color="#fff4e2" position={[0, 2, 7]} rotation-y={Math.PI} scale={[9, 1.8, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#eef6ff" position={[-8, 2.9, 0]} rotation-y={Math.PI / 2} scale={[11, 0.7, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#eef6ff" position={[8, 2.9, 0]} rotation-y={-Math.PI / 2} scale={[11, 0.7, 1]} />
        {/* light walls bouncing light back */}
        <Lightformer form="rect" intensity={0.5} color="#f1eee8" position={[0, 1.2, -6]} scale={[16, 2.4, 1]} />
        <Lightformer form="rect" intensity={0.35} color="#d9d6d0" position={[0, -1, 0]} rotation-x={-Math.PI / 2} scale={[16, 13, 1]} />
      </Environment>
    </>
  );
}
