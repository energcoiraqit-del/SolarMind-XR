/** English gallery: same helpers as ../../ar/gallery/index.ts, reading the English captions. */
import type { Gallery, GalleryEntry } from './types';
import { gallery as cables } from './cables';
import { gallery as batteries } from './batteries';
import { gallery as inverters } from './inverters';
import { gallery as panels } from './panels';
import { gallery as tools } from './tools';

export type { Gallery, GalleryEntry };

export const GALLERY: Gallery = { ...cables, ...batteries, ...inverters, ...panels, ...tools };

/** Photos for an item, or [] when it has none in the gallery (the card then tries items/<id>.jpg). */
export const galleryOf = (id: string): GalleryEntry[] => GALLERY[id] ?? [];

/** Photo-file extensions tried, in order, for an item without gallery entries (items/<id>.<ext>). */
export const FALLBACK_EXTS = ['webp', 'jpg', 'png'] as const;

/**
 * Card-photo candidates for an item, in the order they are tried: the first gallery entry,
 * then the old single items/<id>.(webp|jpg|png). Files are relative to public/items/.
 */
export const cardPhotoCandidates = (id: string): string[] => {
  const first = galleryOf(id)[0];
  const old = FALLBACK_EXTS.map((e) => `${id}.${e}`);
  return first ? [first.file, ...old] : old;
};

/**
 * The photos the full-screen viewer shows for an item: every gallery entry in order, or, when the item
 * has no gallery, its single old photo (`fallbackFile`, the one the card found) as a one-photo list
 * captioned with the item name. Empty when there is no photo at all.
 */
export function photoList(id: string, fallbackFile: string | null, name: string): GalleryEntry[] {
  const g = galleryOf(id);
  if (g.length) return g;
  return fallbackFile ? [{ file: fallbackFile, caption: name }] : [];
}
