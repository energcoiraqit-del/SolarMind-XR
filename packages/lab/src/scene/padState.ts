/**
 * On-screen pad and crouch state shared by the DOM controls (App.tsx) and the 3D player (Player.tsx).
 * Kept in its own module without three.js, so the page shell can load before the 3D scene chunk.
 */

/** On-screen pad: fwd = +1 forward / -1 back; turn = +1 left / -1 right (now a sideways step, not a spin). */
export const pad = { fwd: 0, turn: 0, crouch: false };
/** Toggle crouch; listeners (the on-screen button) get the new value. */
export const crouchSubs = new Set<(v: boolean) => void>();
export function toggleCrouch() { pad.crouch = !pad.crouch; crouchSubs.forEach((f) => f(pad.crouch)); }
/** Where the trainee stands on the floor (x, z), written by the 3D player every frame; read by the "nearest part" button (A-01). */
export const standAt = { x: 0, z: 5.2 };
