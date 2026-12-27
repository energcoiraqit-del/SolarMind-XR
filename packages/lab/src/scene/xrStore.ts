import { createXRStore } from '@react-three/xr';

// The XR emulator (a desktop stand-in for a headset) is for development only. In production it is off,
// and vite.config.ts also replaces its module with a stub so it is not shipped at all.
// Lives with the 3D scene (loaded lazily by App.tsx), so @react-three/xr is not in the page's first chunk.
// Controller and hand models come from the lab's own server (public/xr-profiles/, copied from
// @webxr-input-profiles/assets by scripts/copy-xr-profiles.mjs), never from cdn.jsdelivr.net. @pmndrs/xr joins
// paths with new URL(path, base), so the base must be an absolute URL; one option covers controllers and hands.
const xrProfilesBase = new URL(
  `${import.meta.env.BASE_URL}xr-profiles/`,
  typeof document !== 'undefined' ? document.baseURI : 'http://localhost/',
).href;

export const xr = createXRStore({
  baseAssetPath: xrProfilesBase,
  controller: { teleportPointer: true },
  hand: { teleportPointer: true },
  emulate: import.meta.env.DEV ? 'metaQuest3' : false,
});
