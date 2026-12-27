import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Room shell, 16 m × 13 m, 3.6 m ceiling (same numbers as ROOM in Room.tsx). */
export const HALL = { x0: -8, x1: 8, z0: -6, z1: 7, h: 3.6 };

export type Wall = 'back' | 'front' | 'left' | 'right';

/**
 * Place something flat against a wall. `a` is the world coordinate along the
 * wall (x for back/front, z for left/right), `y` the height, `off` how far it
 * stands out into the room. Returns a world position and a Y rotation whose
 * local +Z points into the room.
 */
export function onWall(wall: Wall, a: number, y: number, off = 0): { p: [number, number, number]; ry: number } {
  switch (wall) {
    case 'back': return { p: [a, y, HALL.z0 + off], ry: 0 };
    case 'front': return { p: [a, y, HALL.z1 - off], ry: Math.PI };
    case 'left': return { p: [HALL.x0 + off, y, a], ry: Math.PI / 2 };
    case 'right': return { p: [HALL.x1 - off, y, a], ry: -Math.PI / 2 };
  }
}

/** Collects simple shapes into one merged geometry: one draw call per material. */
export class Batch {
  private parts: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, p: [number, number, number], r: [number, number, number] = [0, 0, 0]) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r, 'YXZ')), new THREE.Vector3(1, 1, 1));
    const ng = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m);
    g.dispose();
    this.parts.push(ng);
    return this;
  }
  box(w: number, h: number, d: number, p: [number, number, number], ry = 0) {
    return this.add(new THREE.BoxGeometry(w, h, d), p, [0, ry, 0]);
  }
  /** Box placed against a wall in wall-local coordinates (u along the wall, as seen from the room). */
  wallBox(wall: Wall, u: number, y: number, w: number, h: number, d: number, off = 0) {
    const { p, ry } = onWall(wall, 0, y, off + d / 2);
    const c = Math.cos(ry), s = Math.sin(ry);
    // local +x of the wall frame in world space is (cos ry, 0, -sin ry)
    return this.box(w, h, d, [p[0] + u * c, y, p[2] - u * s], ry);
  }
  /** Flat quad on a wall (faces the room), `uRepeat` scales its u coordinate. */
  wallQuad(wall: Wall, u: number, y: number, w: number, h: number, off: number, uRepeat = 1, vRepeat = 1) {
    const { p, ry } = onWall(wall, 0, y, off);
    const c = Math.cos(ry), s = Math.sin(ry);
    const g = new THREE.PlaneGeometry(w, h);
    scaleUv(g, uRepeat, vRepeat);
    return this.add(g, [p[0] + u * c, y, p[2] - u * s], [0, ry, 0]);
  }
  /** Flat strip on the floor from (x1,z1) to (x2,z2); u runs along it (scaled by uPerMetre). */
  floorStrip(x1: number, z1: number, x2: number, z2: number, width: number, y: number, uPerMetre = 0) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const g = new THREE.PlaneGeometry(len, width);
    if (uPerMetre) scaleUv(g, len * uPerMetre, 1);
    const ang = Math.atan2(-(z2 - z1), x2 - x1);
    return this.add(g, [(x1 + x2) / 2, y, (z1 + z2) / 2], [-Math.PI / 2, ang, 0]);
  }
  cyl(r: number, len: number, p: [number, number, number], rot: [number, number, number], seg = 8) {
    return this.add(new THREE.CylinderGeometry(r, r, len, seg, 1, true), p, rot);
  }
  build() {
    const g = mergeGeometries(this.parts, false)!;
    this.parts.forEach((x) => x.dispose());
    this.parts = [];
    g.computeBoundingSphere();
    return g;
  }
}

/** World x/z of wall-local u (along the wall as seen from inside). */
export function wallU(wall: Wall, a: number) {
  // inverse of the wallBox/wallQuad mapping: local u for a world coordinate along the wall
  switch (wall) {
    case 'back': return a;
    case 'front': return -a;
    case 'left': return -a;
    case 'right': return a;
  }
}

export function scaleUv(g: THREE.BufferGeometry, su: number, sv: number) {
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  uv.needsUpdate = true;
}
