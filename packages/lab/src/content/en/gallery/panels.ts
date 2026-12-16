import type { Gallery } from './types';

/** English mirror of ../../ar/gallery/panels.ts (same files, same order). The first entry is the card photo. */
export const gallery: Gallery = {
  pv: [
    {
      file: 'pv-array.jpg', credit: 'Photo: Kinglir2026 — CC BY 4.0',
      caption: 'A row of modern monocrystalline half-cut modules: uniform black cells, and a line across the middle of each module that splits it in two. This is the type most used in new projects today.',
    },
    {
      file: 'pv-front.jpg', credit: 'Photo: RobbieIanMorrison — CC BY 4.0',
      caption: 'Two modern modules seen from the front on the side of a house. We can see the metal frame and the front glass over the dark cells. The front faces the sun, and we avoid any shade on it.',
    },
    {
      file: 'pv-mono-poly.jpg', credit: 'Photo: Klaus Mueller — CC BY 3.0',
      caption: 'The two cell types compared: on the left, speckled blue polycrystalline (poly) cells that look like broken pieces; on the right, uniform dark monocrystalline (mono) cells with cut corners. Mono cells have higher efficiency, and most new projects use them, many of them PERC or TOPCon.',
    },
    {
      file: 'pv-poly.jpg', credit: 'Photo: Guilhem Vellut — CC BY 2.0',
      caption: 'Polycrystalline (poly) cells up close: they are speckled blue because they are made of many silicon crystals. They were common in older systems because they were cheaper, and their efficiency is lower than mono.',
    },
    {
      file: 'pv-thinfilm.jpg', credit: 'Project drawing — CC BY 4.0',
      caption: 'Drawing of a thin-film module: an even dark surface with no separate square cells, just long thin strips, and often glass on both sides with no frame. Its efficiency is lower, so it needs more area; we see it in some large power plants and on building facades.',
    },
    {
      file: 'pv-bifacial.jpg', credit: 'Project drawing — CC BY 4.0',
      caption: 'Drawing of a bifacial module: glass on both sides, so it catches sunlight on the front and light reflected from the ground on its back, giving extra energy. The gain is larger over light-coloured ground and with a high mounting, so it is common in ground-mounted plants.',
    },
    {
      file: 'pv-nameplate.jpg', credit: 'Project drawing — CC BY 4.0',
      caption: 'The module rating label (a project drawing; the values are examples): we read the power Pmax, then Vmp and Imp, then Voc and Isc, all at standard test conditions (STC) with a cell temperature of 25 °C. Then the temperature coefficients: a minus sign means power and voltage drop in the heat. At the bottom, the max system voltage of 1500 V and the max series fuse rating of 25 A, and we never exceed either.',
    },
    {
      file: 'pv-jbox.jpg', credit: 'Photo: Veikk0.ma — CC BY 4.0',
      caption: 'The junction box on the back of the module, with the bypass diodes inside. These diodes let the current bypass a shaded part of the module, and the positive and negative cables come out of it. Next to it is the rating label of a real small module.',
    },
  ],
};
