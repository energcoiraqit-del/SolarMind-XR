import { useEffect, useState } from 'react';
import * as THREE from 'three';

/**
 * Loads a brand-free photo texture from /public (e.g. 'textures/lfp/front.jpg') without Suspense,
 * so a model can render its plain colours first and switch to the photo when it arrives.
 * Textures are cached and shared between models.
 */
const cache = new Map<string, Promise<THREE.Texture>>();
const loader = new THREE.TextureLoader();

function load(path: string) {
  let p = cache.get(path);
  if (!p) {
    p = loader.loadAsync(`${import.meta.env.BASE_URL}${path}`).then((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    });
    cache.set(path, p);
  }
  return p;
}

export function usePhotoTexture(path: string): THREE.Texture | null {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let alive = true;
    load(path).then((t) => { if (alive) setTex(t); }).catch(() => undefined);
    return () => { alive = false; };
  }, [path]);
  return tex;
}
