/**
 * @solarmind/physics-engine
 *
 * Real-time, vendor-neutral solver for hybrid solar microgrids: PV array,
 * hybrid inverter, LiFePO4 battery with cell-level BMS, critical and smart
 * loads, unstable national grid, and amperage-limited backup generator.
 */

export const PHYSICS_ENGINE_VERSION = '0.2.0';

export * from './types';
export { HybridMicrogridSolver, type SurgeResult } from './HybridMicrogridSolver';
export { DEFAULT_CATALOG, validateCatalog } from './catalog';
export { auditInstallation } from './safety-audit';
export { FAULT_CATALOG, type FaultInfo } from './faults';
export {
  SCENARIOS,
  SCENARIO_LIST,
  createScenarioSolver,
  type ScenarioId,
  type ScenarioControl,
  type ScenarioDefinition,
} from './scenarios';
export { computePv, cellTemperature, stringVoc, type PvOutput } from './models/pv';
export { LiFePO4Pack } from './models/battery';
export { GeneratorModel } from './models/generator';
export { ThermalBreaker } from './models/breaker';
