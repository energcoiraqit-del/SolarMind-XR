import { createXRStore } from '@react-three/xr';

/**
 * Shared WebXR session store. In development, a Meta Quest 3 emulator is
 * enabled so the VR flow can be tried on a normal computer where supported.
 */
export const xrStore = createXRStore({ emulate: import.meta.env.DEV ? 'metaQuest3' : false });
