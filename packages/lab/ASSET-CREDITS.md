# Asset credits: `packages/lab/public/`

Provenance and licence of every file served from `packages/lab/public/`. Checked file by file on 12/12/2026.

**Licence of team-made media:** unless stated otherwise below, the photos, textures and explainer pages were made by the SolarMind-XR team at Renewable Energy Power of Iraq and are licensed under **CC BY 4.0** (attribution: "Renewable Energy Power of Iraq / SolarMind-XR"). The logo is the exception: it is a trademark and not open-licensed.

**Rules for new files:** only the team's own work or CC0 / CC BY assets, recorded here with source and licence. No brands, model numbers, logos or QR codes; no faces or private places; keep files small (about 300 KB, 512 to 1200 px).

## `brand/`

| File | Origin | Licence |
|---|---|---|
| `energco-logo.png` | Logo of Renewable Energy Power of Iraq (Energco), the developer | **Trademark, all rights reserved. Not covered by MIT or CC BY.** Shown only on the "About" screen. Forks must remove or replace it. |
| (notes on the logo: `docs/BRAND.md`, not served) | Team | MIT (repository default) |

## `items/` (equipment photos)

Five photos (hybrid, lfp, ats, changeover, dcBreaker) were taken by the Energco team on 9/12/2026; the others come from Wikimedia Commons under CC0, Public Domain or CC BY (13/12/2026, licence read from the Commons API): brands covered, backgrounds cropped, resized, metadata removed (checked by `test/assets.test.ts`: no EXIF GPS data). **These photos ARE used:** `src/scene/Stands.tsx` (`useItemPhoto`, lines 76-94) loads `items/<item id>.jpg` and shows it on the item card for `hybrid`, `lfp`, `ats`, `changeover` and `dcBreaker`.

**TO CONFIRM:** the name of the team member who took the photos (the author is recorded as the team until then).

**Shown to users (13/12/2026):** every gallery photo carries a short credit line in the full-screen viewer (`credit` in `src/content/ar/gallery/*.ts`, e.g. «تصوير: <author> — <licence>», or «رسم المشروع — CC BY 4.0» for own drawings), and the served page `public/credits.html` («سجل التراخيص», linked from the viewer and the About screen) lists every image in `items/` and `textures/` with author, licence (linked to the licence deed) and source link. The page is generated from this file by `scripts/credits.mjs` (run by `npm run build`); `test/assets.test.ts` fails if the page or a gallery credit line is out of sync with the tables below. Edit this file, then run `node scripts/credits.mjs`. On the page and in the app the team is named «فريق مشروع SolarMind-XR» (the company name appears only on the About screen), and Commons file titles are not repeated (many carry brand or model names): the page links to each file's Commons page instead.

| File | Source | Author | Licence | Link | Note |
|---|---|---|---|---|---|
| `items/hybrid.jpg` | Team's own photo of the device, 9/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | hybrid inverter, front. No brand visible. |
| `items/lfp.jpg` | Team's own photo of the device, 9/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | LiFePO4 battery, front. No brand visible (a neighbouring unit at the left edge shows an unreadable embossed mark). |
| `items/ats.jpg` | Team's own photo of the device, 9/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | automatic transfer switch. Generic printed wording only ("ATS", "Dual Power System"); one blurred patch. |
| `items/changeover.jpg` | Team's own photo of the device, 9/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | handle-operated changeover switch. The model number on the front label was painted out on 12/12/2026. The device face prints the generic phrase "Automatic transfer switch", the CE mark and the IEC standard number. |
| `items/dcBreaker.jpg` | Team's own photo of the device, 9/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | 4-pole DC breaker. The model number at the bottom-left of the front label was painted out on 12/12/2026; on 12/12/2026 (round 5) the patch was extended and filled with the label colour so no trace of the glyphs remains. |
| `items/fuseHolder.jpg` | OEZ Varius.jpg | VANOCE2022 | CC0 | https://commons.wikimedia.org/wiki/File:OEZ_Varius.jpg | cropped to the combiner box, resized; brand and model text covered, DIN-rail and enclosure maker marks blurred |
| `items/clampMeter.jpg` | Clampmeter1.jpg | Redecke (Commons user; author not machine-readable) | Public domain | https://commons.wikimedia.org/wiki/File:Clampmeter1.jpg | cropped, resized; model numbers covered |
| `items/multimeter.jpg` | Aneng AN870 multimeter 01.jpg | Retired electrician | CC0 | https://commons.wikimedia.org/wiki/File:Aneng_AN870_multimeter_01.jpg | cropped to 4:3, resized; brand and model text covered |
| `items/dcCable.jpg` | 165W solar panel, back.jpg | Veikk0.ma | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:165W_solar_panel,_back.jpg | cropped (module brand label and barcode cut off), resized, maker text printed on cable removed |
| `items/acCable.jpg` | Installatiedraad.jpg | Erik Wannee | CC0 | https://commons.wikimedia.org/wiki/File:Installatiedraad.jpg | resized, maker name embossed on box lid covered |
| `items/tools.jpg` | Crimping tool for up to 10 sq.mm. ferrules.jpg | Retired electrician | CC0 | https://commons.wikimedia.org/wiki/File:Crimping_tool_for_up_to_10_sq.mm._ferrules.jpg | resized, brand logo and model text covered (jaw and handle) |
| `items/ongrid.jpg` | Ely 000361 166372 510954 4578 (36155268753).jpg | Scott Ely, U.S. Department of Energy | Public domain | https://commons.wikimedia.org/wiki/File:Ely_000361_166372_510954_4578_(36155268753).jpg | cropped to one inverter (people removed), resized, brand logo, model name and side label covered |
| `items/tubular-bank.jpg` | Four 12 V tubular batteries in series = 48 V | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/tubular-plates.jpg` | Tubular positive plate vs flat pasted plate (cross-section) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/lfp-types.jpg` | Common LiFePO4 battery types with example sizes (rack 48 V 100 Ah, wall 48 V 200 Ah, 12.8 V 100 Ah) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/lfp-16s.jpg` | 16S LiFePO4 cell arrangement, 16 × 3.2 V = 51.2 V, with BMS sense leads | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/bms-block.jpg` | BMS block diagram: cells, BMS, contactor/MOSFET, inverter, CAN/RS485 link | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/bms-flow.jpg` | How a BMS decides: temperature, voltage, current to allow, limit or cut | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/acCable-1phase.jpg` | Single-phase AC cable cross-section (IEC colours) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/acCable-3phase.jpg` | Three-phase five-core AC cable cross-section (IEC colours) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/acCable-sizes.jpg` | AC cable conductor sizes 1.5-120 mm² to scale | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/acCable-uses.jpg` | Typical uses of AC cable sizes (examples table) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/acCable-cu-al.jpg` | Copper vs aluminium conductor comparison | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/acCable-pvc-xlpe.jpg` | PVC vs XLPE ambient-temperature derating chart | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/dcCable-cross-section.jpg` | PV DC cable cross-section (red/black, double insulation, tinned strands) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/dcCable-layers.jpg` | PV DC cable layers, side view | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/dcCable-tinned.jpg` | Tinned vs bare copper strands | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/dcCable-string-vs-battery.jpg` | PV string cable vs battery cable, to scale, with crimp lug | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/pv-array.jpg` | Agrivoltaic field in Israel.jpg | Kinglir2026 | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Agrivoltaic_field_in_Israel.jpg | cropped to the panel row (signage with logo cut out), resized |
| `items/pv-front.jpg` | Balcony solar panels in Wesenberg Germany vertically aligned.jpg | RobbieIanMorrison | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Balcony_solar_panels_in_Wesenberg_Germany_vertically_aligned.jpg | cropped to the upper pair of modules, resized |
| `items/pv-mono-poly.jpg` | Monocrystalline polycrystalline silicon solarcell.jpg | Klaus Mueller | CC BY 3.0 | https://commons.wikimedia.org/wiki/File:Monocrystalline_polycrystalline_silicon_solarcell.jpg | cropped to the sample plate, resized |
| `items/pv-poly.jpg` | Close-up of a polycrystalline solar PV panel.jpg | Guilhem Vellut | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Close-up_of_a_polycrystalline_solar_PV_panel.jpg | resized |
| `items/pv-jbox.jpg` | 165W solar panel, back.jpg | Veikk0.ma | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:165W_solar_panel,_back.jpg | former items/pv.jpg, re-encoded: cropped to 4:3, resized; module brand logo, model and article number, website, and junction-box brand/model plate covered |
| `items/pv-nameplate.jpg` | PV module datasheet / nameplate (example values) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/pv-thinfilm.jpg` | Thin-film module (drawing) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/pv-bifacial.jpg` | Bifacial module, light from both sides (drawing) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/galvanized-spangle.jpg` | Feuerverzinkte Oberfläche.jpg | TMg | Public domain | https://commons.wikimedia.org/wiki/File:Feuerverzinkte_Oberfl%C3%A4che.jpg | resized, metadata removed |
| `items/galvanized-pv-structure.jpg` | Oxelaëre structure photovoltaïques.jpg | TheMalsa | CC0 | https://commons.wikimedia.org/wiki/File:Oxela%C3%ABre_structure_photovolta%C3%AFques.jpg | cropped to the steel structure, resized |
| `items/tools-bolts-galvanized.jpg` | ГО крепеж.jpg | Рыбин ВВ (Rybin V. V.) | Public domain | https://commons.wikimedia.org/wiki/File:%D0%93%D0%9E_%D0%BA%D1%80%D0%B5%D0%BF%D0%B5%D0%B6.jpg | resized |
| `items/tools-wire-stripper.jpg` | Simple universal wire stripper.JPG | Varnav | CC0 | https://commons.wikimedia.org/wiki/File:Simple_universal_wire_stripper.JPG | resized, model numbers covered, EXIF removed |
| `items/tools-cable-tray.jpg` | Installation of cable tray in the Communication Room in one of the facility power substations. (CS179, 5-07-18) (42152091702).jpg | MTA Capital Construction Mega Projects | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Installation_of_cable_tray_in_the_Communication_Room_in_one_of_the_facility_power_substations._(CS179,_5-07-18)_(42152091702).jpg | cropped (date stamp removed), resized |
| `items/tools-distribution-board.jpg` | Small house distribution panel 2.jpg | Retired electrician | CC0 | https://commons.wikimedia.org/wiki/File:Small_house_distribution_panel_2.jpg | resized; maker logos on all breaker label stripes filled, device brand/model text and comb-busbar labels blurred |
| `items/clampMeter-acdc.jpg` | แคล้มแอมป์ AC DC Clamp multimeter EXTECH 380950 02.JPG | Pui108108 | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:%E0%B9%81%E0%B8%84%E0%B8%A5%E0%B9%89%E0%B8%A1%E0%B9%81%E0%B8%AD%E0%B8%A1%E0%B8%9B%E0%B9%8C_AC_DC_Clamp_multimeter_EXTECH_380950_02.JPG | cropped, resized; maker logo and model number covered, EXIF removed |
| `items/acBreaker-c32-2p-rcbo.jpg` | Circuit Breaker.png | MebaMCB China | CC0 | https://commons.wikimedia.org/wiki/File:Circuit_Breaker.png | transparent background made light grey, enlarged to 1024 px; maker logo, model number and Chinese instruction text covered. **Provenance risk (13/12/2026):** uploaded by a manufacturer account, so the CC0 release rests on that account's own claim. Kept, but no longer the first (card) photo of `acBreaker`: the project's own drawing `items/acBreaker-mcb-rcd-drawing.jpg` comes first. The account name is not shown in the lab or on `credits.html` (it is a brand); CC0 needs no attribution. Replace this photo with own work if the claim is ever questioned. |
| `items/acBreaker-rcd-2p.jpg` | Residual current device 2pole.jpg | Jimbob82 (at en.wikipedia.org) | Public domain | https://commons.wikimedia.org/wiki/File:Residual_current_device_2pole.jpg | cropped, resized; maker name covered |
| `items/spd-ac-unit.jpg` | SwitchboardSurgeProtector-40kA-DinRail.jpg | JoanTheSpark | CC0 | https://commons.wikimedia.org/wiki/File:SwitchboardSurgeProtector-40kA-DinRail.jpg | brand logo and model number covered on both modules |
| `items/insulationTester-analogue.jpg` | M1101M.jpg | Сергин Владимир Александрович (Sergin Vladimir Aleksandrovich) | Public domain | https://commons.wikimedia.org/wiki/File:M1101M.jpg | resized, maker logo, model number, serial number and inventory sticker/stamp covered (same image as the former items/megger.jpg, renamed) |
| `items/pvConnector-pair.jpg` | MC4 Connector Front and Top View.jpg | Orion Lawlor | CC0 | https://commons.wikimedia.org/wiki/File:MC4_Connector_Front_and_Top_View.jpg | cropped to side-view panel (cable brand print cropped out), resized (same image as the former items/mc4.jpg, renamed) |
| `items/powerAnalyzer-drawing.jpg` | Power analyzer with clamps on L1, L2, L3, N and voltage leads | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/clampMeter-one-conductor-drawing.jpg` | Clamp meter: one conductor (right) vs two conductors (wrong) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/insulationTester-digital-drawing.jpg` | Digital insulation resistance tester with test leads | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/tools-pv-connector-crimper-drawing.jpg` | PV connector crimping tool and unlocking spanners | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/tools-insulated-screwdrivers-drawing.jpg` | Insulated 1000 V screwdrivers | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/slottedAngle-closeup-drawing.jpg` | Slotted angle close-up with bolt, nut and lock washer | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/clamps-mid-end-drawing.jpg` | PV mid clamp and end clamp on a rail (side view) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/acBreaker-mcb-rcd-drawing.jpg` | MCB 2P C32 and RCD 2P 30 mA on a DIN rail | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/spd-dc-pv-drawing.jpg` | PV (DC) surge protective device, Type 2, on a DIN rail | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/fuseHolder-gpv-fuse-drawing.jpg` | gPV 10x38 string fuse and holder | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/offgrid-terminals.jpg` | Off-grid inverter: front view and wiring terminals | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/offgrid-system.jpg` | Off-grid inverter: system connections (no export) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/ongrid-terminals.jpg` | On-grid inverter: underside terminals, no battery port | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/hybrid2-terminals.jpg` | Second hybrid inverter: keys, PV switch and terminals | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/vfd-front.jpg` | Solar pump VFD: front view and terminals | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/vfd-system.jpg` | Solar pumping system: PV array, VFD, well pump, level sensors | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026 |
| `items/vfd-farm.jpg` | Solar-powered pump, Arbuckle Ranch, Alzada, Montana (cropped).jpg | USDA NRCS Montana | Public domain | https://commons.wikimedia.org/wiki/File:Solar-powered_pump,_Arbuckle_Ranch,_Alzada,_Montana_(cropped).jpg | cropped to 4:3, resized, metadata removed |
| `items/en/acCable-1phase.jpg` | Single-phase AC cable cross-section (IEC colours) (English labels) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026; English version of items/acCable-1phase.jpg |
| `items/en/acCable-3phase.jpg` | Three-phase five-core AC cable cross-section (IEC colours) (English labels) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026; English version of items/acCable-3phase.jpg |
| `items/en/acCable-cu-al.jpg` | Copper vs aluminium conductor comparison (English labels) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026; English version of items/acCable-cu-al.jpg |
| `items/en/acCable-pvc-xlpe.jpg` | PVC vs XLPE ambient-temperature derating chart (English labels) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026; English version of items/acCable-pvc-xlpe.jpg |
| `items/en/acCable-sizes.jpg` | AC cable conductor sizes 1.5-120 mm² to scale (English labels) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026; English version of items/acCable-sizes.jpg |
| `items/en/acCable-uses.jpg` | Typical uses of AC cable sizes (examples table) (English labels) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026; English version of items/acCable-uses.jpg |
| `items/en/bms-block.jpg` | BMS block diagram: cells, BMS, contactor/MOSFET, inverter, CAN/RS485 link (English labels) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026; English version of items/bms-block.jpg |
| `items/en/bms-flow.jpg` | How a BMS decides: temperature, voltage, current to allow, limit or cut (English labels) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026; English version of items/bms-flow.jpg |
| `items/en/dcCable-cross-section.jpg` | PV DC cable cross-section (red/black, double insulation, tinned strands) (English labels) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026; English version of items/dcCable-cross-section.jpg |
| `items/en/dcCable-layers.jpg` | PV DC cable layers, side view (English labels) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026; English version of items/dcCable-layers.jpg |
| `items/en/dcCable-string-vs-battery.jpg` | PV string cable vs battery cable, to scale, with crimp lug (English labels) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026; English version of items/dcCable-string-vs-battery.jpg |
| `items/en/dcCable-tinned.jpg` | Tinned vs bare copper strands (English labels) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026; English version of items/dcCable-tinned.jpg |
| `items/en/hybrid2-terminals.jpg` | Second hybrid inverter: keys, PV switch and terminals (English labels) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026; English version of items/hybrid2-terminals.jpg |
| `items/en/lfp-16s.jpg` | 16S LiFePO4 cell arrangement, 16 × 3.2 V = 51.2 V, with BMS sense leads (English labels) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026; English version of items/lfp-16s.jpg |
| `items/en/lfp-types.jpg` | Common LiFePO4 battery types with example sizes (rack 48 V 100 Ah, wall 48 V 200 Ah, 12.8 V 100 Ah) (English labels) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026; English version of items/lfp-types.jpg |
| `items/en/offgrid-system.jpg` | Off-grid inverter: system connections (no export) (English labels) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026; English version of items/offgrid-system.jpg |
| `items/en/offgrid-terminals.jpg` | Off-grid inverter: front view and wiring terminals (English labels) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026; English version of items/offgrid-terminals.jpg |
| `items/en/ongrid-terminals.jpg` | On-grid inverter: underside terminals, no battery port (English labels) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026; English version of items/ongrid-terminals.jpg |
| `items/en/tubular-bank.jpg` | Four 12 V tubular batteries in series = 48 V (English labels) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026; English version of items/tubular-bank.jpg |
| `items/en/tubular-plates.jpg` | Tubular positive plate vs flat pasted plate (cross-section) (English labels) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026; English version of items/tubular-plates.jpg |
| `items/en/vfd-front.jpg` | Solar pump VFD: front view and terminals (English labels) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026; English version of items/vfd-front.jpg |
| `items/en/vfd-system.jpg` | Solar pumping system: PV array, VFD, well pump, level sensors (English labels) | SolarMind-XR project (own drawing) | CC BY 4.0 | none (own work) | drawn with Python PIL, 13/12/2026; English version of items/vfd-system.jpg |

## `textures/` (photo textures and label artwork for the 3D models)

Made by the team on 12/12/2026 from the team's own photos of the same devices: cropped and rectified, brand names and logos repainted. No third-party images. Checked visually: no brand names, logos, model numbers or QR codes are visible.

| File | Source | Author | Licence | Link | Note |
|---|---|---|---|---|---|
| `textures/ats/front-panel.jpg` | Team's own photo of the same device, rectified and cleaned on 12/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | cleaned photo face; generic wording only ("ATS", "Normal Power", "Backup Power") |
| `textures/ats/top-tier.jpg` | Team's own photo of the same device, rectified and cleaned on 12/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | cleaned photo face; generic wording only ("ATS", "Normal Power", "Backup Power") |
| `textures/ats/bottom-tier.jpg` | Team's own photo of the same device, rectified and cleaned on 12/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | cleaned photo face; generic wording only ("ATS", "Normal Power", "Backup Power") |
| `textures/ats/top.jpg` | Team's own photo of the same device, rectified and cleaned on 12/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | cleaned photo face; generic wording only ("ATS", "Normal Power", "Backup Power") |
| `textures/ats/bottom.jpg` | Team's own photo of the same device, rectified and cleaned on 12/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | cleaned photo face; generic wording only ("ATS", "Normal Power", "Backup Power") |
| `textures/changeover/front.jpg` | Team's own photo of the same device, rectified and cleaned on 12/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | cleaned photo face (the front prints the generic phrase "Automatic transfer switch") |
| `textures/changeover/back.jpg` | Team's own photo of the same device, rectified and cleaned on 12/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | cleaned photo face (the front prints the generic phrase "Automatic transfer switch") |
| `textures/changeover/terminal.jpg` | Team's own photo of the same device, rectified and cleaned on 12/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | cleaned photo face (the front prints the generic phrase "Automatic transfer switch") |
| `textures/changeover/terminal_top.jpg` | Team's own photo of the same device, rectified and cleaned on 12/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | cleaned photo face (the front prints the generic phrase "Automatic transfer switch") |
| `textures/changeover/top.jpg` | Team's own photo of the same device, rectified and cleaned on 12/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | cleaned photo face. On 12/12/2026 (round 5) the maker's blue wiring label and the green connector strip below it were painted out with the plain housing colour; no third-party printed matter remains. |
| `textures/changeover/label_n.jpg` | Team's own photo of the same device, rectified and cleaned on 12/12/2026; rating text re-drawn by the team | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | generic rating text only (ratings and the IEC standard number) |
| `textures/changeover/label_r.jpg` | Team's own photo of the same device, rectified and cleaned on 12/12/2026; rating text re-drawn by the team | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | generic rating text only (ratings and the IEC standard number) |
| `textures/dcBreaker/front-panel.jpg` | Team's own photo of the same device, rectified and cleaned on 12/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | cleaned photo face (model number removed; ratings and IEC standard kept). In 3D, the four green contact windows on `front-panel.jpg` are covered by tinted planes that follow the lever state (red = ON, green = OFF), see `src/scene/real/DcBreakerReal.tsx`. |
| `textures/dcBreaker/top-tier.jpg` | Team's own photo of the same device, rectified and cleaned on 12/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | cleaned photo face (model number removed; ratings and IEC standard kept). |
| `textures/dcBreaker/bottom-tier.jpg` | Team's own photo of the same device, rectified and cleaned on 12/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | cleaned photo face (model number removed; ratings and IEC standard kept). |
| `textures/dcBreaker/top.jpg` | Team's own photo of the same device, rectified and cleaned on 12/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | cleaned photo face (model number removed; ratings and IEC standard kept). |
| `textures/dcBreaker/bottom.jpg` | Team's own photo of the same device, rectified and cleaned on 12/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | cleaned photo face (model number removed; ratings and IEC standard kept). |
| `textures/hybrid/front.jpg` | Team's own photo of the same device, rectified and cleaned on 12/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | cleaned photo face |
| `textures/hybrid/metal.jpg` | Team's own photo of the same device, rectified and cleaned on 12/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | metal surface sample |
| `textures/hybrid/dcswitch.jpg` | Generic label artwork generated by the team, 12/12/2026 (tool not recorded) | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | DC switch marking, generic artwork |
| `textures/hybrid/warning.jpg` | Own work: re-drawn 12/12/2026 (round 5) with Python + PIL as simple vector-like drawings, in the style of ISO 7010 W012 (electricity), W017 (hot surface) and W001 (general warning). Text font: Cairo (SIL OFL 1.1, from `@fontsource/cairo`). | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR (own work, project) | CC BY 4.0 | n/a (own work) | One signal word for the whole label: WARNING (orange header). Lightning bolt for electric shock and high voltage, hot-surface sign for the hot case, "!" for "do not disconnect under load". |
| `textures/hybrid/label.jpg` | Rating artwork generated by the team (12/12/2026); pictogram row re-drawn 12/12/2026 (round 5) with Python + PIL as own work in the style of ISO 7010 W012, W017, W001 and M002 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR (own work, project) | CC BY 4.0 | n/a (own work) | rating label marked "TRAINING MODEL"; pictograms: bolt, hot surface, general warning, blue "read the manual" circle, 5 min discharge time |
| `textures/lfp/front.jpg` | Team's own photo of the same device, rectified and cleaned on 12/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | cleaned photo face |
| `textures/lfp/back.jpg` | Team's own photo of the same device, rectified and cleaned on 12/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | cleaned photo face |
| `textures/lfp/side-label.jpg` | Team's own photo of the same device, rectified and cleaned on 12/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | cleaned photo face |
| `textures/lfp/side-ports.jpg` | Team's own photo of the same device, rectified and cleaned on 12/12/2026 | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR | CC BY 4.0 | none (own work, not published elsewhere) | cleaned photo face |
| `textures/lfp/label-rating.jpg` | Rating artwork generated by the team (12/12/2026); the "read the manual" pictogram re-drawn 12/12/2026 (round 5) with Python + PIL as own work in the style of ISO 7010 M002 (blue mandatory circle) | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR (own work, project) | CC BY 4.0 | n/a (own work) | generic rating artwork |
| `textures/lfp/label-danger.jpg` | Own work: whole label re-drawn 14/12/2026 by the project with `scripts/label-danger.py` (Python + Pillow; polygons, lines and circles only, no icon set, clip art or third-party image). Text font: Cairo (SIL OFL 1.1, from `@fontsource/cairo`). The eight pictograms, left to right, are the project's own drawings that follow the meaning of common safety signs: (1) open book, read the manual; (2) flame with red slash, no open flame; (3) water drop with red slash, keep dry; (4) two terminals joined by a wire with red slash, do not short-circuit; (5) child figure with red slash, keep away from children; (6) flame, flammable; (7) lightning bolt, electricity; (8) triangle with "!", general warning. This replaces the 12/12/2026 version, whose pictogram provenance could not be confirmed. | Renewable Energy Power of Iraq (Energco) team, SolarMind-XR (own work, project) | CC BY 4.0 | n/a (own work) | signal word DANGER (red header) and five generic safety lines, same wording, size (512 x 248 px) and layout as before; no brand or model name |

The ISO 7010-style pictograms above are the team's own drawings (polygons, lines and circles in `PIL.ImageDraw`), not copies of any icon set. The script used for the 12/12/2026 drawings (`hybrid/warning.jpg`, `hybrid/label.jpg`, `lfp/label-rating.jpg`) is kept outside the repository; **TO CONFIRM:** whether to add it for reproducibility. `lfp/label-danger.jpg` is fully reproducible: run `python scripts/label-danger.py` in `packages/lab` (needs Pillow and `npm install` for the Cairo font); the script is MIT like the rest of the code.

## `explainers/` (interactive pages)

| File | Origin | Licence |
|---|---|---|
| `hybrid-flow.html` | Text, figure design and interaction made by the team | Content: **CC BY 4.0** |
| `ats-transfer.html` | Same | Content: **CC BY 4.0** |

Each page is a single offline HTML file and embeds two third-party components, whose notices remain in the file:
- the **Anatomy kit** runtime, MIT licence, copyright (c) 2026 Ryan;
- the **Cairo** font (base64), SIL Open Font License 1.1, copyright 2009 The Cairo Project Authors.

## `stats.html` and `stats/` (public statistics page)

| File | Origin | Licence |
|---|---|---|
| `stats.html`, `stats/stats.css`, `stats/stats.js`, `stats/config.js` | Written by the team (12/12/2026) | MIT (code); its Arabic wording CC BY 4.0 |
| `stats/fonts/cairo-*.woff2` | Copied from `@fontsource/cairo` | SIL Open Font License 1.1, copyright 2009 The Cairo Project Authors; licence text in `stats/fonts/OFL-Cairo.txt` |
| `stats/fonts/OFL-Cairo.txt` | Licence text of the font | (licence text) |

## `xr-profiles/` (VR controller and hand models, generated at build time)

Copied from the npm package **`@webxr-input-profiles/assets` 1.0.20** (pinned exactly in `packages/lab/package.json`) by `scripts/copy-xr-profiles.mjs`, run by `npm run dev` and `npm run build` (14/12/2026). The folder is generated and gitignored (about 15 MB); it is not edited by hand. Served so that a headset loads its controller and hand models from the lab's own server instead of `cdn.jsdelivr.net` (`src/scene/xrStore.ts` sets `baseAssetPath`). Not in the offline install download: the service worker keeps each file the first time a headset asks for it.

| Files | Source | Author | Licence |
|---|---|---|---|
| `xr-profiles/<profile>/profile.json`, `left.glb`, `right.glb`, `none.glb` for `generic-hand`, `generic-trigger`, `generic-trigger-squeeze-thumbstick`, `meta-quest-touch-plus`, `meta-quest-touch-plus-v2`, `meta-quest-touch-pro`, `oculus-touch-v3`, `oculus-touch-v2`, `pico-4`, `pico-4u`, `pico-neo3` | https://github.com/immersive-web/webxr-input-profiles (npm `@webxr-input-profiles/assets`) | Copyright (c) 2019 Amazon (as stated in the package LICENSE.md) | MIT; licence text copied alongside as `xr-profiles/LICENSE.md` |
| `xr-profiles/profilesList.json` | Same package, rewritten by the script to list only the profiles above (other controllers fall back to `generic-trigger`) | Same | MIT |

The controller models show the shape of each maker's controller, as the WebXR standard intends; no logos are added by the project.

**Documented exception to the no-brands rule (15/12/2026):** these models depict real, branded VR controllers (Meta Quest, Oculus, Pico) because they come unchanged from the open WebXR input-profiles library (MIT), whose purpose is to draw the controller the user is actually holding. They are shown **only in VR**, only as the user's own controller (the headset reports its profile and the lab loads that one model); they never appear in the lab hall, on cards, in photos or in the 2D screens, which keep the no-brands rule.

## `models/` and `semantic/` (tutor language model, on-device semantic search, 15/12/2026)

The tutor matches a learner's question to the lab's reviewed passages by meaning with a small open multilingual
sentence-embedding model that runs in the browser. The model never writes text; every answer is still a reviewed
passage. **`models/` is not in git** (about 135 MB): `npm run fetch-model` (`scripts/fetch-model.mjs`) downloads the
pinned files from the official Hugging Face repository, checks each SHA-256, and writes them to
`public/models/multilingual-e5-small/`, splitting the model into parts of at most 20 MiB (static hosts such as
Cloudflare Pages refuse files over 25 MiB). Pins: `scripts/model-pins.json`. Downloaded 14/12/2026.

| Served file(s) | Source (pinned commit `614241f622f53c4eeff9890bdc4f31cfecc418b3`) | Size | SHA-256 of the source file | Licence |
|---|---|---|---|---|
| `models/multilingual-e5-small/model.onnx.part00` … `part05` (joined in the browser) | `https://huggingface.co/intfloat/multilingual-e5-small/resolve/614241f622f53c4eeff9890bdc4f31cfecc418b3/onnx/model_qint8_avx512_vnni.onnx` | 118,346,824 bytes | `dd476dd0c2514e9b9be83aeb3853fac0763e0bdf4a71645407587d77c48a2d88` | MIT |
| `models/multilingual-e5-small/tokenizer.json` | `…/614241f622f53c4eeff9890bdc4f31cfecc418b3/onnx/tokenizer.json` | 17,082,730 bytes | `0b44a9d7b51c3c62626640cda0e2c2f70fdacdc25bbbd68038369d14ebdf4c39` | MIT |
| `models/multilingual-e5-small/tokenizer_config.json` | `…/614241f622f53c4eeff9890bdc4f31cfecc418b3/onnx/tokenizer_config.json` | 443 bytes | `a1d6bc8734a6f635dc158508bef000f8e2e5a759c7d92f984b2c86e5ff53425b` | MIT |
| `models/multilingual-e5-small/LICENSE.txt` | Written by `scripts/fetch-model.mjs` from `scripts/model-LICENSE.txt` (in git, not downloaded): the MIT licence text with the authors named on the model card and the pinned commit | about 2 KB | (licence text) | (licence text) |
| `models/multilingual-e5-small/manifest.json` | Written by `scripts/fetch-model.mjs` (part list, sizes, checksums) | about 1 KB | (generated) | MIT (project code) |
| `semantic/passages.ar.json`, `semantic/passages.en.json` (in git, about 120 KB each) | Vectors of the lab's own reviewed passages, computed with the model above by `npm run embed` (`scripts/embed-passages.mjs`) | 122 KB each | (generated) | Derived from the project's CC BY 4.0 lesson text; MIT for the format |

- **Model:** multilingual-e5-small, Liang Wang, Nan Yang, Xiaolong Huang, Linjun Yang, Rangan Majumder, Furu Wei, "Multilingual E5 Text Embeddings: A Technical Report", arXiv:2402.05672 (2024). Licence **MIT**, verified on the model card (front matter `license: mit`) on 14/12/2026: https://huggingface.co/intfloat/multilingual-e5-small/blob/614241f622f53c4eeff9890bdc4f31cfecc418b3/README.md . The int8 ONNX file is the one published in the same official repository (`onnx/` folder); it was not converted by the project.
- **Runtime (npm, bundled at build time, not a model file):** `onnxruntime-web` 1.31.1 (MIT, Microsoft; its WebAssembly file is served as `assets/ort-wasm-simd-threaded-<hash>.wasm`, 14,848,852 bytes) and `@huggingface/tokenizers` 0.2.0 (Apache-2.0, Hugging Face). See [../../NOTICE.md](../../NOTICE.md).
- The service worker does not download any of these at install; each file is kept in its own cache the first time it is loaded (`vite.config.ts`, `sw/sw.template.js`).
- **Opt-in download (15/12/2026):** the lab never fetches the model by itself. When it is not already cached, the chat offers it (about 150 MB, Wi-Fi recommended) with a «Download now» button; the trainer link `?ai=1` preloads it over school Wi-Fi (`src/tutor/semantic.ts`).
- The model card declares MIT without a separate copyright line, so `LICENSE.txt` names the authors listed on the card. The model file is the published `model_qint8_avx512_vnni.onnx` (int8, tuned for x86 AVX-512 VNNI); it has not yet been tested on ARM headsets or phones (test row in `docs/deploy/headset-test.en.md`).

## Not in `public/`, for completeness

- Screenshots in the repository's `docs/img/*.png` (used by the README) are screenshots of the project's own lab, taken by the team: **CC BY 4.0**, Renewable Energy Power of Iraq / SolarMind-XR. They show only the project's own scene, text and textures listed above; the logo, if visible, stays a trademark.
- The 3D hall, signs, floor and wall textures and most equipment models are generated in code (`src/scene/**`, `src/scene/decor/textures.ts`): no image files, MIT.
- The Cairo font used by the app UI comes from `@fontsource/cairo` (OFL-1.1) and is bundled at build time. See [../../NOTICE.md](../../NOTICE.md).
