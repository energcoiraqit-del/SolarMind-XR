# Equipment photos (`public/items/`)

This note lives in `packages/lab/docs/` and not in `public/items/`, because everything in `public/` is served with the lab, and this note names the company and trade terms (13/12/2026, evaluation panel #5).

Put one real photo per item in `packages/lab/public/items/`, named after the item id: `hybrid.jpg`, `dcBreaker.jpg`, `multimeter.webp`, and so on.
The ids are listed in `packages/lab/src/content/ar/items.ts`. `.webp`, `.jpg` and `.png` are accepted.

Rules (UNICEF / DPG):
- Use only photos the team took itself, or photos with an open licence (CC0 / CC-BY), with attribution recorded in `packages/lab/ASSET-CREDITS.md`.
- Remove or blur all brand names and logos, so the lab stays brand-neutral.
- Do not include people's faces or private locations.
- Keep each file under about 300 KB, around 1200 px wide.

## Photos in `public/items/`

`hybrid.jpg`, `lfp.jpg`, `ats.jpg`, `changeover.jpg`, `dcBreaker.jpg`: taken by the Energco team on 9/12/2026.
- Brand names and logos were covered.
- Backgrounds were cropped.
- The photos were resized, and their metadata removed.

Licence: **CC BY 4.0** (attribution: "TAQAT ALIRAQ ALMUTAJADEDA COMPANY / SolarMind-XR"). Full credits: `packages/lab/ASSET-CREDITS.md`.

The photos show the devices' own rating labels. The values on the lab cards follow those labels where they match, but every card value is a teaching example until the cards are approved (see `src/content/ar/items.ts`).

## Gallery (round 6, 13/12/2026)

Each item can have several photos and drawings. They are listed in order, with an Arabic caption, in `src/content/ar/gallery/*.ts`. The first entry is the photo on the card. Clicking the photo opens a full-screen viewer.

Sources:
- Wikimedia Commons, under CC0, Public Domain or CC BY. Every brand, logo and model number is covered.
- The project's own drawings, made with Python PIL. Licence: CC BY 4.0.

`ASSET-CREDITS.md` gives one row per file, with the author, the licence and the link. `test/assets.test.ts` checks that every media file in `public/items/` has a row there.

File names avoid trademark words, which is checked by `test/brands.test.ts`. So the insulation tester uses `insulationTester-*`, the slotted angle uses `slottedAngle-*`, and the PV connector uses `pvConnector-*`.

### Photos the team should still take

These photos should come from the team's own projects, with brands covered:
- an off-grid inverter;
- the second hybrid model;
- a solar pump VFD;
- tubular batteries;
- lithium rack and 12.8 V units;
- a modern digital insulation tester;
- a clamp meter around one conductor;
- a power analyzer on a board;
- MC4 tools;
- a DC SPD;
- a C32 MCB and a 30 mA RCD;
- a thin-film module and a bifacial module.
