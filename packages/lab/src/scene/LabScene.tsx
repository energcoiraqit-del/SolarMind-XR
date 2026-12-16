import { Lab } from './Lab';
import { xr } from './xrStore';

/**
 * Entry of the lazily loaded 3D chunk (three.js, react-three-fiber, drei, XR): App.tsx loads it with
 * React.lazy so the start screen appears before the heavy 3D code has arrived.
 */
export default function LabScene() {
  return <Lab xr={xr} />;
}
