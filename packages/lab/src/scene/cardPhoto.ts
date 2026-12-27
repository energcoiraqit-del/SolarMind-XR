import { useEffect, useState } from 'react';
import { cardPhotoCandidates } from '../content';

/**
 * The card photo is the item's first gallery entry (content/ar/gallery); without one, the old single
 * public/items/<item id>.(webp|jpg|png). Until a photo exists the card shows a placeholder.
 * Exported for the DOM UI: the «عرض الصور» button and the full-screen viewer use the same lookup.
 */
export type CardPhoto = { img: HTMLImageElement; file: string } | null;
const photoCache = new Map<string, Promise<CardPhoto>>();
const photoDone = new Map<string, CardPhoto>();
export function loadCardPhoto(id: string): Promise<CardPhoto> {
  let p = photoCache.get(id);
  if (!p) {
    const files = cardPhotoCandidates(id);
    p = new Promise<CardPhoto>((resolve) => {
      const tryNext = (i: number) => {
        if (i >= files.length) { resolve(null); return; }
        const im = new Image();
        im.onload = () => resolve({ img: im, file: files[i]! });
        im.onerror = () => tryNext(i + 1);
        im.src = `${import.meta.env.BASE_URL}items/${files[i]}`;
      };
      tryNext(0);
    }).then((r) => { photoDone.set(id, r); return r; });
    photoCache.set(id, p);
  }
  return p;
}
/** The item's card photo once loaded (null while loading or when it has none). */
export function useItemPhoto(id: string | null): CardPhoto {
  const [ph, setPh] = useState<CardPhoto>(id ? photoDone.get(id) ?? null : null);
  useEffect(() => {
    if (!id) { setPh(null); return; }
    setPh(photoDone.get(id) ?? null);
    let alive = true;
    void loadCardPhoto(id).then((r) => { if (alive) setPh(r); });
    return () => { alive = false; };
  }, [id]);
  return ph;
}
