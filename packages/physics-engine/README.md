# @solarmind/physics-engine

> **Status: legacy / archived, not used by the lab.** `packages/lab` (the main app) does not import this package and does not list it as a dependency (checked 14/12/2026). It is kept for history and reference only: no new features and no security fixes (see [SECURITY.md](../../SECURITY.md)). Its solver may be reused if later lab scenarios need live electrical calculations; until then CI still type-checks and tests it.

Real-time, vendor-neutral solver for hybrid solar microgrids. Pure TypeScript with no UI dependencies, fully unit-tested.

## What it models

| Subsystem | Model |
|---|---|
| **PV array** | PVWatts DC power and NOCT cell temperature (after pvlib, BSD-3-Clause); temperature-dependent Vmp and Voc; MPPT window and DC overvoltage checks |
| **LiFePO4 battery** | 16 series cells, each with its own capacity, internal resistance and SOC; OCV curve; lumped thermal mass with I²R heating |
| **BMS** | Cell over/under-voltage, cell voltage differential, charge/discharge temperature limits, over-current, each with recovery hysteresis; temperature-derated charge current limit (CCL) |
| **Hybrid inverter** | Energy management (PV → loads → battery → AC source), AC charging, generator peak shaving, anti-backflow, smart-load shedding, overload, UPS transfer |
| **Neighbourhood generator** | Source resistance (voltage sag with current), frequency droop, thermal subscriber breaker with inverse-time trip, reverse-power trip |
| **National grid** | Availability and voltage, against the inverter's acceptance window |
| **Safety audit** | IEC checklist rules with stable IDs from [docs/IEC-COMPLIANCE.md](../../docs/IEC-COMPLIANCE.md) |

Faults are **not scripted**. They emerge from the physics: currents exceeding limits, breakers heating, cells diverging, temperatures rising.

## Usage

```ts
import { createScenarioSolver, HybridMicrogridSolver, DEFAULT_CATALOG } from '@solarmind/physics-engine';

// Start from one of the three training scenarios...
const solver = createScenarioSolver('generator-overload');

// ...or build a custom system.
const custom = new HybridMicrogridSolver({
  catalog: DEFAULT_CATALOG,
  environment: { irradianceWm2: 900, ambientC: 45, gridAvailable: false },
  settings: { maxChargeCurrentA: 80 },
  battery: { socPct: 50 },
});

// Advance one second; every step returns a JSON-serialisable snapshot.
const state = solver.step(1);
console.log(state.generator.currentA, state.generator.voltageV, state.faults);

// Trainee actions
solver.updateSettings({ acChargeCurrentA: 20 });
solver.resetGeneratorBreaker();
solver.injectSurge();
```

## Training scenarios

| # | ID | Initial mistake | What the trainee sees |
|---|---|---|---|
| 1 | `generator-overload` | AC charge current 60 A on a 15 A generator subscription | Generator current ~20 A, voltage sags to ~195 V, breaker trips in ~35 s, house falls back to battery |
| 2 | `summer-bms-cutoff` | 160 A charging in voltage-only mode at 50 °C with one aged cell | High-temperature and cell-differential alarms, then BMS charge cutoff at ~85% SOC |
| 3 | `iec-safety-audit` | No DC SPD, 125 A battery breaker, frames not earthed | Audit fails three rules; battery breaker trips under night-time AC load; a surge destroys the inverter PV input |

Each scenario has a verified fix in the tests (for example, lowering AC charge current or enabling generator peak shaving in scenario 1; enabling BMS communication in scenario 2).

## Telemetry snapshot

`SimulationTelemetryState` (see [src/types.ts](src/types.ts)) contains the environment and settings, PV, battery (including all 16 cell voltages and BMS state), inverter mode, generator, grid, loads, the full safety audit, active faults with linked IEC rule IDs, recent events, and energy and CO₂ metrics.

## Tests

```bash
npm test -w @solarmind/physics-engine
```
