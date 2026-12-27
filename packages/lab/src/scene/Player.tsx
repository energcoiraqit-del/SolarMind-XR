import { useFrame, useThree } from '@react-three/fiber';
import { XROrigin, useXR } from '@react-three/xr';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ITEMS, SECTIONS, ZONES } from '../data/items';
import { dropCard, dropFarQuestions, getState, setState, useLab } from '../store';
import { trackPointer } from './input';
import { crouchSubs, pad, standAt, toggleCrouch } from './padState';
import { SNAP_TURN, viewFov, walkKeysAllowed, watchReducedMotion } from '../ui/a11y';
import { C } from '../content';
import { ROOM } from './Room';

/* ---------- comfort settings (tuned for beginners) ---------- */
const EYE = 1.6;
/** Normal walking speed (m/s) and with Shift held. */
const WALK = 1.4;
const RUN = 2.6;
/** Turning speed for ← → / Q E / the pad (rad/s). */
const TURN = 1.5;
/** Pitch limits (12/12/2026, user wants to look down at the battery): ~30° up, ~65° down. */
const PITCH_UP = 0.52;
const PITCH_DOWN = 1.13;
/** Crouched eye height (C key or the on-screen button). */
const EYE_LOW = 0.95;
/** "Level" view: a hair below the horizon, like a person standing relaxed. */
const LEVEL = -0.04;
const PAD = 0.6;

const clampX = (x: number) => Math.min(ROOM.x1 - PAD, Math.max(ROOM.x0 + PAD, x));
const clampZ = (z: number) => Math.min(ROOM.z1 - PAD, Math.max(ROOM.z0 + PAD, z));
const yawTo = (dx: number, dz: number) => Math.atan2(-dx, -dz);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Frame-rate independent smoothing factor. */
const ease = (k: number, dt: number) => 1 - Math.exp(-k * dt);

/** Stands are round "no walk" areas so the trainee never walks through them. */
const OBSTACLES = SECTIONS.map((s) => ({ x: s.pos[0], z: s.pos[1], r: s.id === 'panels' ? 1.05 : 0.75 }));

/** Move a floor point out of any stand and inside the walls. */
function freeSpot(x: number, z: number, fromX: number, fromZ: number) {
  for (const o of OBSTACLES) {
    const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz);
    if (d < o.r + 0.1) {
      // Step back out on the side the trainee is coming from.
      let ux = dx, uz = dz;
      if (d < 1e-3) { ux = fromX - o.x; uz = fromZ - o.z; }
      const l = Math.hypot(ux, uz) || 1;
      x = o.x + (ux / l) * (o.r + 0.15);
      z = o.z + (uz / l) * (o.r + 0.15);
    }
  }
  return { x: clampX(x), z: clampZ(z) };
}

/**
 * Shared walking target, also set by floor clicks and VR teleport.
 * `speed` is the cruise speed of the glide, `marker` shows the soft floor ring.
 */
export const walk = { target: null as THREE.Vector3 | null, yaw: null as number | null, speed: WALK * 1.3, marker: false };
/** On-screen pad and crouch toggle: defined in padState.ts (no three.js) and re-exported here. */
export { crouchSubs, pad, toggleCrouch };

/** Where every learner starts: the room entrance, facing the stands (yaw 0). */
export const START = { x: 0, z: 5.2, yaw: 0 } as const;

/** Last known player position, used to place targets on the near side of stands. */
const here = new THREE.Vector3(START.x, 0, START.z);

/**
 * Next learner (store.resetN): forget the walk target, any pending turn, the pad and crouch, so nothing of the
 * previous learner's movement carries over. The Player component also snaps its position and view to START.
 */
export function resetWalk() {
  walk.target = null;
  walk.yaw = null;
  walk.speed = WALK * 1.3;
  walk.marker = false;
  pad.fwd = 0;
  pad.turn = 0;
  if (pad.crouch) toggleCrouch();
  here.set(START.x, 0, START.z);
}

export function walkTo(p: THREE.Vector3) {
  const f = freeSpot(p.x, p.z, here.x, here.z);
  walk.target = new THREE.Vector3(f.x, 0, f.z);
  walk.yaw = null;
  walk.speed = THREE.MathUtils.clamp(here.distanceTo(walk.target) / 2.2, WALK, 2.4);
  walk.marker = true;
}

/** Glide to a viewing spot (UI buttons, item selection): no floor marker, faster over long distances. */
function glideTo(x: number, z: number, yaw: number | null, face?: [number, number]) {
  const f = freeSpot(x, z, here.x, here.z);
  walk.target = new THREE.Vector3(f.x, 0, f.z);
  walk.yaw = face ? yawTo(face[0] - f.x, face[1] - f.z) : yaw;
  walk.speed = THREE.MathUtils.clamp(here.distanceTo(walk.target) / 2.2, WALK, 3.2);
  walk.marker = false;
}

/**
 * First-person walking for screens (drag to look, tap the floor, wheel,
 * WASD/arrows or the on-screen pad) and an XR origin that VR teleport moves.
 * All motion is velocity based with smooth acceleration and braking.
 */
export function Player() {
  const { camera, gl, scene } = useThree();
  const aspect = useThree((s) => s.size.width / s.size.height);
  const mode = useXR((s) => s.mode);
  const inXR = mode === 'immersive-vr';
  const pos = useRef(new THREE.Vector3(START.x, 0, START.z));
  const vel = useRef(new THREE.Vector2());
  const turnVel = useRef(0);
  // Actual view angles follow the target angles smoothly (damped look).
  const yaw = useRef(0);
  const pitch = useRef(LEVEL);
  const eyeH = useRef(EYE);
  /** Where the trainee views the open card from; walking 2.5 m away closes it quietly. */
  const cardSpot = useRef<[number, number, boolean] | null>(null);
  const yawT = useRef(0);
  const pitchT = useRef(LEVEL);
  /** Pitch the view settles back to after a drag. */
  const rest = useRef(LEVEL);
  const look = useRef({ dragging: false, last: 0 });
  const keys = useRef(new Set<string>());
  const marker = useRef<THREE.Group>(null);
  const markerMat = useRef<THREE.MeshBasicMaterial>(null);
  const markerDot = useRef<THREE.MeshBasicMaterial>(null);
  const [origin, setOrigin] = useState<[number, number, number]>([START.x, 0, START.z]);
  const goTo = useLab((s) => s.goTo);
  const selected = useLab((s) => s.selected);
  const resetN = useLab((s) => s.resetN);
  /** A-21: system "reduce motion" setting: jump instead of glide, snap turns, field of view ≤ 75°. */
  const reduced = useRef(false);
  const [reducedOn, setReducedOn] = useState(false);
  useEffect(() => watchReducedMotion((r) => { reduced.current = r; setReducedOn(r); }), []);

  useEffect(() => { setState({ inXR }); }, [inXR]);
  // DEV only: expose the walking state for automated checks.
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    (window as unknown as { __player: object }).__player = { scene, pos: pos.current, vel: vel.current, yaw, pitch, yawT, pitchT, walk };
  }, [scene]);

  // On tall phone screens widen the view so the sides of the room stay visible.
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    if (!cam.isPerspectiveCamera) return;
    cam.fov = viewFov(aspect, reducedOn);
    cam.updateProjectionMatrix();
  }, [camera, aspect, reducedOn]);

  useEffect(() => {
    const el = gl.domElement;
    const untrack = trackPointer(el);
    let id = -1, lx = 0, ly = 0;
    const down = (e: PointerEvent) => {
      if (id !== -1) return; // ignore a second finger
      id = e.pointerId; lx = e.clientX; ly = e.clientY;
      look.current.dragging = true;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      // Cap each step so a lost/regained pointer never makes the view jump.
      const dx = THREE.MathUtils.clamp(e.clientX - lx, -60, 60);
      let dy = THREE.MathUtils.clamp(e.clientY - ly, -60, 60);
      lx = e.clientX; ly = e.clientY;
      if (!dx && !dy) return;
      // Mostly sideways drags only turn: no accidental up/down.
      if (Math.abs(dy) < Math.abs(dx) * 0.5) dy = 0;
      const k = e.pointerType === 'touch' ? 0.0042 : 0.0028;
      walk.yaw = null;
      yawT.current += dx * k;
      pitchT.current = THREE.MathUtils.clamp(pitchT.current + dy * k * 0.75, -PITCH_DOWN, PITCH_UP);
      look.current.last = performance.now();
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1;
      look.current.dragging = false;
      look.current.last = performance.now();
    };
    const code = (e: KeyboardEvent) => e.code || e.key.toLowerCase();
    // A-06 (accessibility, 14/12/2026): the 3D view is focusable and named; the single-key shortcuts act only while
    // it (or nothing) has focus, never on buttons, fields, sliders or lists. Pressing on the view focuses it.
    el.tabIndex = 0;
    el.setAttribute('role', 'application');
    el.setAttribute('aria-label', C.ui.keys.scene);
    const focusView = () => { if (document.activeElement !== el) el.focus({ preventScroll: true }); };
    el.addEventListener('pointerdown', focusView);
    const kd = (e: KeyboardEvent) => {
      if (!walkKeysAllowed(e.target, el)) return;
      if (code(e) === 'KeyC' && !e.repeat) toggleCrouch();
      // A-21: with reduced motion, Q / E turn in one 30° step per press (no smooth spin).
      if (reduced.current && (code(e) === 'KeyQ' || code(e) === 'KeyE')) {
        if (!e.repeat) { walk.yaw = null; yawT.current += code(e) === 'KeyQ' ? SNAP_TURN : -SNAP_TURN; yaw.current = yawT.current; }
        return;
      }
      keys.current.add(code(e));
      if (e.key.startsWith('Arrow')) e.preventDefault();
    };
    const ku = (e: KeyboardEvent) => keys.current.delete(code(e));
    const blur = () => keys.current.clear();
    // Mouse wheel: a small step forward (wheel up) or back (wheel down).
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      const step = THREE.MathUtils.clamp(-dy / 100, -1, 1) * 0.45;
      const base = walk.target ?? pos.current;
      const f = freeSpot(base.x - Math.sin(yaw.current) * step, base.z - Math.cos(yaw.current) * step, pos.current.x, pos.current.z);
      walk.target = new THREE.Vector3(f.x, 0, f.z);
      walk.speed = WALK;
      walk.marker = false;
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    window.addEventListener('blur', blur);
    return () => {
      untrack();
      el.removeEventListener('pointerdown', focusView);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('wheel', wheel);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      window.removeEventListener('blur', blur);
    };
  }, [gl]);

  // Next learner: back to the start spot and view at once (no glide), standing, looking level.
  useEffect(() => {
    if (!resetN) return;
    resetWalk();
    pos.current.set(START.x, 0, START.z);
    vel.current.set(0, 0);
    yaw.current = yawT.current = START.yaw;
    pitch.current = pitchT.current = rest.current = LEVEL;
    eyeH.current = EYE;
    cardSpot.current = null;
    keys.current.clear();
    look.current.dragging = false;
    camera.position.set(START.x, EYE, START.z);
    setOrigin([START.x, 0, START.z]);
  }, [resetN, camera]);

  // Walk to a zone or the station when the UI asks.
  useEffect(() => {
    if (!goTo) return;
    glideTo(goTo.x, goTo.z, goTo.yaw);
    pitchT.current = rest.current = LEVEL;
  }, [goTo]);

  // Glide to a spot straight in front of the item's stand, at eye level, and
  // look at it level so the device and its card are framed together (screens only).
  useEffect(() => {
    if (!selected || getState().inXR) return;
    const it = ITEMS.find((i) => i.id === selected);
    if (!it) return;
    const v = ZONES[it.zone].view;
    const dir = new THREE.Vector2(v[0] - it.pos[0], v[1] - it.pos[1]).normalize();
    // Step back far enough that the stand and its card fit across the screen.
    const cam = camera as THREE.PerspectiveCamera;
    const halfH = Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect);
    // Tall phone screens: the card sits low in front, so stand a little further
    // back and tip the view slightly down so the device shows above the card.
    const portrait = cam.aspect < 0.9;
    const base = (it.kind === 'pv' ? 3.5 : 3.0) + (portrait ? 0.5 : 0);
    const dist = Math.min(4.2, Math.max(base, 1.0 / Math.tan(halfH)));
    glideTo(it.pos[0] + dir.x * dist, it.pos[1] + dir.y * dist, null, it.pos);
    cardSpot.current = [it.pos[0] + dir.x * dist, it.pos[1] + dir.y * dist, false];
    pitchT.current = rest.current = portrait ? -0.1 : LEVEL;
  }, [selected, camera]);

  useFrame((_, dtRaw) => {
    if (inXR) {
      if (walk.target) { setOrigin([walk.target.x, 0, walk.target.z]); walk.target = null; }
      if (marker.current) marker.current.visible = false;
      return;
    }
    const dt = Math.min(dtRaw, 0.05);
    const k = keys.current;
    const has = (...c: string[]) => c.some((x) => k.has(x));
    const fwd = THREE.MathUtils.clamp((has('KeyW', 'ArrowUp', 'arrowup') ? 1 : 0) - (has('KeyS', 'ArrowDown', 'arrowdown') ? 1 : 0) + pad.fwd, -1, 1);
    // 12/12/2026 (user): ← → and the on-screen pad move sideways like A/D; turning is mouse drag or Q/E.
    const side = THREE.MathUtils.clamp((has('KeyD', 'ArrowRight', 'arrowright') ? 1 : 0) - (has('KeyA', 'ArrowLeft', 'arrowleft') ? 1 : 0) - pad.turn, -1, 1);
    const turn = (has('KeyQ') ? 1 : 0) - (has('KeyE') ? 1 : 0);
    const fast = has('ShiftLeft', 'ShiftRight', 'shift');

    // Turning: smooth spin-up and spin-down.
    turnVel.current += (turn * TURN * (fast ? 1.4 : 1) - turnVel.current) * ease(8, dt);
    if (turn) walk.yaw = null;
    if (Math.abs(turnVel.current) > 1e-4) yawT.current += turnVel.current * dt;

    // Desired velocity on the floor.
    const p = pos.current;
    const want = new THREE.Vector2();
    let accel = 9;
    if (fwd || side) {
      walk.target = null;
      rest.current = LEVEL;
      const sin = Math.sin(yaw.current), cos = Math.cos(yaw.current);
      want.set(-sin * fwd + cos * side, -cos * fwd - sin * side);
      if (want.lengthSq() > 1) want.normalize();
      want.multiplyScalar(fast ? RUN : WALK);
      accel = 6;
    } else if (walk.target && reduced.current) {
      // A-21: reduced motion: arrive at once (no glide), already facing the device.
      p.set(walk.target.x, 0, walk.target.z);
      vel.current.set(0, 0);
      walk.target = null;
      if (walk.yaw != null) { yaw.current = yawT.current = walk.yaw; walk.yaw = null; }
      pitch.current = pitchT.current;
    } else if (walk.target) {
      const dx = walk.target.x - p.x, dz = walk.target.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.02 && vel.current.length() < 0.06) {
        walk.target = null;
      } else {
        // Arrive: cruise, then brake gently near the target.
        const speed = Math.min(walk.speed, dist * 1.6);
        want.set(dx / dist, dz / dist);
        // Steer around a stand that blocks the straight line.
        for (const o of OBSTACLES) {
          const ox = o.x - p.x, oz = o.z - p.z;
          const along = ox * want.x + oz * want.y;
          if (along <= 0 || along > dist) continue;
          const perp = ox * want.y - oz * want.x; // signed distance of the centre from the path
          const clear = o.r + 0.35;
          if (Math.abs(perp) >= clear || Math.hypot(ox, oz) > clear + 1.4) continue;
          const s = perp >= 0 ? -1 : 1; // go round on the side away from the centre
          const w = 1 - Math.abs(perp) / clear;
          want.set(want.x + s * want.y * w * 1.6, want.y - s * want.x * w * 1.6).normalize();
        }
        want.multiplyScalar(speed);
        accel = 5;
      }
    }
    vel.current.x += (want.x - vel.current.x) * ease(accel, dt);
    vel.current.y += (want.y - vel.current.y) * ease(accel, dt);
    if (vel.current.lengthSq() < 1e-6 && !want.lengthSq()) vel.current.set(0, 0);

    // Move, then slide along stands and walls instead of passing through.
    let nx = p.x + vel.current.x * dt, nz = p.z + vel.current.y * dt;
    for (const o of OBSTACLES) {
      const dx = nx - o.x, dz = nz - o.z, d = Math.hypot(dx, dz);
      if (d < o.r && d > 1e-4) {
        const ux = dx / d, uz = dz / d;
        nx = o.x + ux * o.r; nz = o.z + uz * o.r;
        const inward = vel.current.x * ux + vel.current.y * uz;
        if (inward < 0) { vel.current.x -= inward * ux; vel.current.y -= inward * uz; }
      }
    }
    const cx = clampX(nx), cz = clampZ(nz);
    if (cx !== nx) vel.current.x = 0;
    if (cz !== nz) vel.current.y = 0;
    p.set(cx, 0, cz);
    here.copy(p);

    // Gliding to a viewing spot turns the head toward the device.
    let lookK = 16;
    if (walk.yaw != null) {
      const diff = wrap(walk.yaw - yawT.current);
      yawT.current += diff;
      lookK = 3.2;
      if (Math.abs(wrap(walk.yaw - yaw.current)) < 0.005 && !walk.target) walk.yaw = null;
    }
    // After the trainee lets go, the view slowly settles back to level.
    // 12/12/2026: only while walking, so the trainee can stop and keep looking down at a device.
    if (!look.current.dragging && performance.now() - look.current.last > 1500 && (fwd || side || walk.target)) {
      pitchT.current += (rest.current - pitchT.current) * ease(0.9, dt);
    }
    yaw.current += wrap(yawT.current - yaw.current) * ease(lookK, dt);
    pitch.current += (pitchT.current - pitch.current) * ease(walk.yaw != null ? 3.2 : 14, dt);

    dropFarQuestions(p.x, p.z);
    const cs = cardSpot.current;
    if (cs && getState().selected) {
      const d = Math.hypot(cs[0] - p.x, cs[1] - p.z);
      if (!cs[2]) { if (d < 0.3 || !walk.target) cs[2] = true; } // armed once the glide has arrived
      else if (d > 2.5) { cardSpot.current = null; dropCard(); }
    }
    const near = p.z < -0.5 && Math.abs(p.x) < 3.5;
    if (near !== getState().nearStation) setState(near ? { nearStation: true } : { nearStation: false, stationPanel: false });
    eyeH.current += ((pad.crouch ? EYE_LOW : EYE) - eyeH.current) * ease(5, dt);
    camera.position.set(p.x, eyeH.current, p.z);
    standAt.x = p.x; standAt.z = p.z;
    camera.rotation.set(pitch.current, yaw.current, 0, 'YXZ');

    // Soft floor ring where a tap sent the trainee.
    const m = marker.current;
    if (m) {
      const show = !!walk.target && walk.marker;
      if (show) m.position.set(walk.target!.x, 0.012, walk.target!.z);
      const o = markerMat.current!;
      o.opacity += ((show ? 0.55 : 0) - o.opacity) * ease(show ? 10 : 5, dt);
      markerDot.current!.opacity = o.opacity * 0.6;
      m.visible = o.opacity > 0.01;
      const s = 1 + Math.sin(performance.now() / 260) * 0.06;
      m.scale.set(s, s, s);
    }
  });

  return (
    <>
      <XROrigin position={origin} />
      <group ref={marker} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
          <ringGeometry args={[0.16, 0.22, 40]} />
          <meshBasicMaterial ref={markerMat} color="#78d23b" transparent opacity={0} depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
          <circleGeometry args={[0.06, 24]} />
          <meshBasicMaterial ref={markerDot} color="#78d23b" transparent opacity={0} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
    </>
  );
}
