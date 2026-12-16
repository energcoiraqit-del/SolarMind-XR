/**
 * Full-screen photo viewer (13/12/2026): the photo list for an item, and the viewer state in the store.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/voice', () => ({
  speak: () => Promise.resolve(),
  hush: () => {},
  onVoice: () => () => {},
  setMuted: () => {},
  isMuted: () => false,
}));

import { GALLERY, cardPhotoCandidates, galleryOf, photoList } from '../src/content/ar/gallery';
import { ITEMS } from '../src/data/items';
import { closeViewer, getState, openViewer, setState, viewerTo } from '../src/store';

describe('photo list', () => {
  it('uses the gallery in order when an item has one, else the single old photo', () => {
    for (const it of ITEMS) {
      const g = galleryOf(it.id);
      const list = photoList(it.id, `${it.id}.jpg`, it.name);
      if (g.length) {
        expect(list).toEqual(g);
        expect(cardPhotoCandidates(it.id)[0]).toBe(g[0]!.file);
        if (it.id === 'acBreaker') expect(g[0]!.file, 'own drawing first (RCBO photo has provenance risk)').toBe('acBreaker-mcb-rcd-drawing.jpg');
      } else {
        expect(list).toEqual([{ file: `${it.id}.jpg`, caption: it.name }]);
        expect(cardPhotoCandidates(it.id)).toEqual([`${it.id}.webp`, `${it.id}.jpg`, `${it.id}.png`]);
      }
    }
  });
  it('is empty when the item has neither a gallery nor a photo', () => {
    const bare = ITEMS.find((i) => !galleryOf(i.id).length);
    if (bare) expect(photoList(bare.id, null, bare.name)).toEqual([]);
  });
  it('every gallery entry has a file, a caption and a credit line', () => {
    for (const [id, list] of Object.entries(GALLERY)) {
      for (const e of list ?? []) {
        expect(e.file, id).toMatch(/^[\w.-]+\.(jpg|png|webp)$/);
        expect(e.caption.trim().length, id).toBeGreaterThan(0);
        expect(e.credit ?? '', `${id}: ${e.file}`).toMatch(/^(تصوير: .+|رسم المشروع) — (CC BY \d\.\d|CC0|ملكية عامة)$/);
      }
    }
  });
});

describe('viewer state', () => {
  beforeEach(() => setState({ viewer: null, inXR: false }));
  it('opens, steps with wrap-around and closes', () => {
    openViewer('pv');
    expect(getState().viewer).toEqual({ itemId: 'pv', index: 0 });
    viewerTo(1, 3);
    expect(getState().viewer?.index).toBe(1);
    viewerTo(3, 3);
    expect(getState().viewer?.index).toBe(0);
    viewerTo(-1, 3);
    expect(getState().viewer?.index).toBe(2);
    closeViewer();
    expect(getState().viewer).toBeNull();
  });
  it('never opens in the headset or for an unknown item', () => {
    openViewer('nope');
    expect(getState().viewer).toBeNull();
    setState({ inXR: true });
    openViewer('pv');
    expect(getState().viewer).toBeNull();
  });
});
