# Component Catalog

Vendor-neutral JSON specifications for the equipment simulated in SolarMind-XR. Specs are realistic but brand-free, so the training is not tied to any manufacturer.

| File | Equipment |
|---|---|
| `residential_lv_hybrid_8kw.json` | 8 kW single/split-phase hybrid inverter, 48 V battery bus, generator port, UPS transfer, smart-load shedding |
| `lifepo4_16s_15kwh.json` | 16S 51.2 V LiFePO4 pack with BMS: cell differential tracking, thermal derating, over-current limits |
| `neighborhood_generator_15a.json` | Backup AC generator with configurable breaker limit (10–20 A) and anti-backflow protection |
| `pv_array_6kw.json` | 6 kW PV string driven by irradiance (W/m²) and ambient temperature |

The field structure of each file is defined by the TypeScript interfaces in [packages/physics-engine/src/types.ts](../../packages/physics-engine/src/types.ts) and checked when the catalog loads (`validateCatalog`), so a mistyped or incomplete file fails with a clear error instead of producing wrong physics.

To add equipment, copy the closest existing file, change the values from the manufacturer's datasheet, and keep the specs brand-neutral.
