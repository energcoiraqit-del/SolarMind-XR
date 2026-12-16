/**
 * Extra photos and drawings for an item card. The first entry is the card photo;
 * clicking the photo opens a full-screen viewer with every entry in order.
 * `file` is relative to public/items/. `caption` is learner-facing فصحى.
 */
export interface GalleryEntry {
  file: string;
  caption: string;
  /** Optional licence short name shown in the full-screen viewer, e.g. 'CC BY 4.0' or 'CC0'. Full credit lives in ASSET-CREDITS.md. */
  credit?: string;
}
export type Gallery = Partial<Record<string, GalleryEntry[]>>;
