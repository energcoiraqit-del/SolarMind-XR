import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { SECTIONS, ZONES } from '../../data/items';
import { Batch, HALL, wallU, type Wall } from './geo';
import { ceilingTile, edgeShade, hazardTape, shadowBlob, skyView, sunPatch } from './textures';

/**
 * The hall's built shell: finished walls with a dado band, a tiled ceiling
 * with recessed LED panels and cable trays, daylight windows, doors, floor
 * markings, soft contact shadows and sunlight patches.
 *
 * Every group of same-material parts is merged into ONE geometry, so the
 * whole shell costs roughly 20 draw calls and no real-time shadows.
 */

const W = HALL.x1 - HALL.x0, D = HALL.z1 - HALL.z0, CX = (HALL.x0 + HALL.x1) / 2, CZ = (HALL.z0 + HALL.z1) / 2;
const WALLS: { wall: Wall; len: number; mid: number }[] = [
  { wall: 'back', len: W, mid: wallU('back', CX) },
  { wall: 'front', len: W, mid: wallU('front', CX) },
  { wall: 'left', len: D, mid: wallU('left', CZ) },
  { wall: 'right', len: D, mid: wallU('right', CZ) },
];
const DADO = 1.1;

/** Large windows on the front wall (x centres) and a high clerestory row on both side walls (z centres). */
const FRONT_WIN = { xs: [-2.9, 0, 2.9], w: 2.3, y0: 1.16, y1: 2.9 };
const SIDE_WIN = { zs: [-4.0, -1.3, 1.4, 4.1], w: 2.0, y0: 2.55, y1: 3.22 };
/** Doors: [wall, world coordinate along the wall, leaf count]. */
const DOORS: [Wall, number, 1 | 2][] = [['front', -6.2, 2], ['back', 6.6, 1]];

const mat = {
  wall: new THREE.MeshStandardMaterial({ color: '#ecebe6', roughness: 0.93 }),
  dado: new THREE.MeshStandardMaterial({ color: '#71878e', roughness: 0.75 }),
  trim: new THREE.MeshStandardMaterial({ color: '#394147', roughness: 0.6 }),
  frame: new THREE.MeshStandardMaterial({ color: '#3a4046', roughness: 0.45, metalness: 0.4 }),
  leaf: new THREE.MeshStandardMaterial({ color: '#c9d0d5', roughness: 0.5, metalness: 0.2 }),
  glass: new THREE.MeshStandardMaterial({ color: '#5d7482', roughness: 0.15, metalness: 0.3 }),
  steel: new THREE.MeshStandardMaterial({ color: '#b9c0c6', roughness: 0.42, metalness: 0.65 }),
  cable: new THREE.MeshStandardMaterial({ color: '#2a2e33', roughness: 0.6 }),
  panelRim: new THREE.MeshStandardMaterial({ color: '#f4f5f6', roughness: 0.5 }),
  line: new THREE.MeshStandardMaterial({ color: '#e9b81c', roughness: 0.5 }),
};

function useShell() {
  return useMemo(() => {
    const wall = new Batch(), dado = new Batch(), trim = new Batch(), frame = new Batch(), leaf = new Batch(), glass = new Batch(), sky = new Batch();
    for (const { wall: w, len, mid } of WALLS) {
      wall.wallQuad(w, mid, (HALL.h + DADO) / 2, len, HALL.h - DADO, 0);
      dado.wallQuad(w, mid, DADO / 2, len, DADO, 0);
      trim.wallBox(w, mid, DADO + 0.02, len, 0.045, 0.025);
      trim.wallBox(w, mid, 0.05, len, 0.1, 0.014);
      // shadow-gap reveal under the ceiling
      trim.wallBox(w, mid, HALL.h - 0.02, len, 0.04, 0.01);
    }
    const winFrame = (w: Wall, u: number, cw: number, y0: number, y1: number, transom: number | null) => {
      const ch = y1 - y0, cy = (y0 + y1) / 2, t = 0.07, d = 0.09;
      sky.wallQuad(w, u, cy, cw, ch, 0.004);
      frame.wallBox(w, u, y1 + t / 2, cw + 2 * t, t, d);
      frame.wallBox(w, u, y0 - t / 2, cw + 2 * t, t, d);
      frame.wallBox(w, u - cw / 2 - t / 2, cy, t, ch, d);
      frame.wallBox(w, u + cw / 2 + t / 2, cy, t, ch, d);
      frame.wallBox(w, u, cy, 0.045, ch, d * 0.7);
      if (transom != null) frame.wallBox(w, u, transom, cw, 0.045, d * 0.7);
    };
    for (const x of FRONT_WIN.xs) {
      const u = wallU('front', x);
      winFrame('front', u, FRONT_WIN.w, FRONT_WIN.y0, FRONT_WIN.y1, FRONT_WIN.y1 - 0.5);
      frame.wallBox('front', u, FRONT_WIN.y0 - 0.09, FRONT_WIN.w + 0.3, 0.035, 0.2); // sill
    }
    for (const side of ['left', 'right'] as const) for (const z of SIDE_WIN.zs) winFrame(side, wallU(side, z), SIDE_WIN.w, SIDE_WIN.y0, SIDE_WIN.y1, null);
    for (const [w, a, n] of DOORS) {
      const u = wallU(w, a), lw = 0.92, dw = lw * n, dh = 2.1, t = 0.08;
      frame.wallBox(w, u, dh + t / 2, dw + 2 * t, t, 0.12);
      frame.wallBox(w, u - dw / 2 - t / 2, dh / 2, t, dh, 0.12);
      frame.wallBox(w, u + dw / 2 + t / 2, dh / 2, t, dh, 0.12);
      for (let i = 0; i < n; i++) {
        const lu = u - dw / 2 + lw * (i + 0.5);
        leaf.wallBox(w, lu, dh / 2, lw - 0.01, dh - 0.01, 0.045);
        glass.wallBox(w, lu, 1.55, 0.26, 0.7, 0.05);
        frame.wallBox(w, lu, 1.02, lw * 0.78, 0.05, 0.1); // push bar
        frame.wallBox(w, lu, 0.12, lw - 0.02, 0.2, 0.05); // kick plate
      }
    }
    return {
      wall: wall.build(), dado: dado.build(), trim: trim.build(), frame: frame.build(),
      leaf: leaf.build(), glass: glass.build(), sky: sky.build(),
    };
  }, []);
}

/** Ladder cable trays hung from the ceiling, with a few tidy cables laid in them. */
function useTrays() {
  return useMemo(() => {
    const steel = new Batch(), cable = new Batch();
    const run = (z: number, y: number) => {
      const x0 = HALL.x0 + 0.05, x1 = HALL.x1 - 0.05, len = x1 - x0, cx = (x0 + x1) / 2;
      for (const s of [-0.15, 0.15]) steel.box(len, 0.06, 0.012, [cx, y + 0.03, z + s]);
      for (let x = x0 + 0.15; x < x1; x += 0.3) steel.box(0.03, 0.012, 0.3, [x, y + 0.006, z]);
      for (let x = x0 + 0.75; x < x1; x += 1.5) {
        steel.box(0.04, 0.035, 0.42, [x, y - 0.02, z]); // strut channel
        for (const s of [-0.19, 0.19]) steel.cyl(0.006, HALL.h - y + 0.02, [x, (HALL.h + y) / 2, z + s], [0, 0, 0], 6);
      }
      [-0.09, -0.04, 0.01, 0.06, 0.1].forEach((s, i) => cable.cyl(i % 2 ? 0.011 : 0.014, len, [cx, y + 0.026, z + s], [0, 0, Math.PI / 2], 6));
    };
    run(0.3, 3.36);
    run(HALL.z0 + 0.3, 3.42);
    return { steel: steel.build(), cable: cable.build() };
  }, []);
}

/** Floor paint: solid yellow lines around equipment zones, hazard tape around the live station. */
function useMarkings() {
  return useMemo(() => {
    const line = new Batch(), tape = new Batch(), edge = new Batch(), sun = new Batch();
    const rect = (b: Batch, x0: number, z0: number, x1: number, z1: number, wd: number, y: number, u: number, open?: 'back') => {
      b.floorStrip(x0, z1, x1, z1, wd, y, u);
      if (open !== 'back') b.floorStrip(x0, z0, x1, z0, wd, y, u);
      b.floorStrip(x0, z0 - (open ? 0 : wd / 2), x0, z1 + wd / 2, wd, y, u);
      b.floorStrip(x1, z0 - (open ? 0 : wd / 2), x1, z1 + wd / 2, wd, y, u);
    };
    rect(line, -6.7, -2.8, -4.5, 2.8, 0.06, 0.0045, 0);
    rect(line, -3.25, -2.6, 3.25, 0.2, 0.06, 0.0045, 0);
    rect(line, 4.55, -3.4, 6.7, 3.4, 0.06, 0.0045, 0);
    // walkway from the entrance to the centre
    line.floorStrip(-1.6, 1.25, -1.6, 6.7, 0.06, 0.0045);
    line.floorStrip(1.6, 1.25, 1.6, 6.7, 0.06, 0.0045);
    rect(tape, -2.55, HALL.z0 + 0.02, 2.95, -3.25, 0.1, 0.0075, 4, 'back');
    // soft occlusion where the floor meets each wall
    const e = 0.45;
    edge.floorStrip(HALL.x0, HALL.z0 + e / 2, HALL.x1, HALL.z0 + e / 2, e, 0.0035);
    edge.floorStrip(HALL.x1, HALL.z1 - e / 2, HALL.x0, HALL.z1 - e / 2, e, 0.0035);
    edge.floorStrip(HALL.x0 + e / 2, HALL.z1, HALL.x0 + e / 2, HALL.z0, e, 0.0035);
    edge.floorStrip(HALL.x1 - e / 2, HALL.z0, HALL.x1 - e / 2, HALL.z1, e, 0.0035);
    // sunlight thrown through the front windows (sun high, slightly from the left)
    for (const x of FRONT_WIN.xs) {
      const g = new THREE.PlaneGeometry(FRONT_WIN.w, 1.5);
      sun.add(g, [x + 0.35, 0.004, HALL.z1 - 1.75], [-Math.PI / 2, 0, 0]);
    }
    return { line: line.build(), tape: tape.build(), edge: edge.build(), sun: sun.build() };
  }, []);
}

/** Soft baked contact shadows: one instanced quad per object on the floor. */
const BLOBS: [number, number, number, number, number][] = [
  // x, z, size along x, size along z, rotation
  ...SECTIONS.map((s): [number, number, number, number, number] => {
    const view = ZONES[s.zone].view;
    const rot = Math.atan2(view[0] - s.pos[0], view[1] - s.pos[1]);
    const floor = s.id === 'panels' || s.id === 'cables';
    return floor ? [s.pos[0], s.pos[1], 2.1, 1.6, rot] : [s.pos[0], s.pos[1], 1.7, 1.1, rot];
  }),
  [0.2, HALL.z0 + 0.25, 5.6, 0.9, 0],
];

function ContactShadows() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), []);
  const m = useMemo(() => new THREE.MeshBasicMaterial({ color: '#000', map: shadowBlob(), transparent: true, opacity: 0.55, depthWrite: false }), []);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    BLOBS.forEach(([x, z, sx, sz, r], i) => {
      o.position.set(x, 0.002, z);
      o.rotation.set(0, r, 0);
      o.scale.set(sx, 1, sz);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
    ref.current!.computeBoundingSphere();
  }, []);
  return <instancedMesh ref={ref} args={[geo, m, BLOBS.length]} renderOrder={1} raycast={() => null} />;
}

/** Recessed 600 × 1200 LED panels: two instanced meshes (rim + glowing diffuser). */
const PANELS = [-6, -3, 0, 3, 6].flatMap((x) => [-4.2, -1.3, 1.8, 4.9].map((z) => [x, z] as const));
function CeilingPanels() {
  const rim = useRef<THREE.InstancedMesh>(null);
  const lit = useRef<THREE.InstancedMesh>(null);
  const g = useMemo(() => ({ rim: new THREE.BoxGeometry(0.66, 0.02, 1.26), lit: new THREE.PlaneGeometry(0.6, 1.2).rotateX(Math.PI / 2) }), []);
  const litMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#fffdf7', toneMapped: false }), []);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    PANELS.forEach(([x, z], i) => {
      o.position.set(x, HALL.h - 0.008, z); o.updateMatrix(); rim.current!.setMatrixAt(i, o.matrix);
      o.position.set(x, HALL.h - 0.019, z); o.updateMatrix(); lit.current!.setMatrixAt(i, o.matrix);
    });
    rim.current!.instanceMatrix.needsUpdate = true;
    lit.current!.instanceMatrix.needsUpdate = true;
    rim.current!.computeBoundingSphere();
    lit.current!.computeBoundingSphere();
  }, []);
  return (
    <>
      <instancedMesh ref={rim} args={[g.rim, mat.panelRim, PANELS.length]} raycast={() => null} />
      <instancedMesh ref={lit} args={[g.lit, litMat, PANELS.length]} raycast={() => null} />
    </>
  );
}

const none = () => null;

export function Architecture() {
  const s = useShell();
  const t = useTrays();
  const mk = useMarkings();
  const tex = useMemo(() => {
    const ceil = ceilingTile();
    ceil.repeat.set(W / 0.6, D / 0.6);
    return { ceil, sky: skyView(), tape: hazardTape(), edge: edgeShade(), sun: sunPatch() };
  }, []);
  return (
    <group>
      <mesh geometry={s.wall} material={mat.wall} raycast={none} />
      <mesh geometry={s.dado} material={mat.dado} raycast={none} />
      <mesh geometry={s.trim} material={mat.trim} raycast={none} />
      <mesh geometry={s.frame} material={mat.frame} raycast={none} />
      <mesh geometry={s.leaf} material={mat.leaf} raycast={none} />
      <mesh geometry={s.glass} material={mat.glass} raycast={none} />
      <mesh geometry={s.sky} raycast={none}><meshBasicMaterial map={tex.sky} toneMapped={false} /></mesh>
      {/* ceiling */}
      <mesh position={[CX, HALL.h, CZ]} rotation={[Math.PI / 2, 0, 0]} raycast={none}>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial map={tex.ceil} emissiveMap={tex.ceil} emissive="#ffffff" emissiveIntensity={0.42} roughness={0.95} />
      </mesh>
      <CeilingPanels />
      <mesh geometry={t.steel} material={mat.steel} raycast={none} />
      <mesh geometry={t.cable} material={mat.cable} raycast={none} />
      {/* floor */}
      <mesh geometry={mk.line} material={mat.line} raycast={none} />
      <mesh geometry={mk.tape} raycast={none}><meshStandardMaterial map={tex.tape} roughness={0.5} /></mesh>
      <mesh geometry={mk.edge} raycast={none} renderOrder={1}><meshBasicMaterial color="#000" alphaMap={tex.edge} transparent opacity={0.5} depthWrite={false} /></mesh>
      <mesh geometry={mk.sun} raycast={none} renderOrder={2}>
        <meshBasicMaterial color="#ffe9c4" map={tex.sun} transparent opacity={0.13} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <ContactShadows />
    </group>
  );
}
