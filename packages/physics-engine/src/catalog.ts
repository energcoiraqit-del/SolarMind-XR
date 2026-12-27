import pvArrayJson from '../../../catalog-cms/components/pv_array_6kw.json';
import batteryJson from '../../../catalog-cms/components/lifepo4_16s_15kwh.json';
import inverterJson from '../../../catalog-cms/components/residential_lv_hybrid_8kw.json';
import generatorJson from '../../../catalog-cms/components/neighborhood_generator_15a.json';
import type { BatterySpec, ComponentCatalog, GeneratorSpec, InverterSpec, PvArraySpec } from './types';

/**
 * Light runtime validation for catalog specs, so that a hand-edited JSON file
 * fails loudly with a clear message instead of producing silent nonsense.
 */
function assertSpec<T extends { type: string; id: string }>(spec: unknown, type: T['type'], required: string[]): T {
  const s = spec as Record<string, unknown>;
  if (!s || typeof s !== 'object') throw new Error(`Catalog spec is not an object (expected ${type})`);
  if (s.type !== type) throw new Error(`Catalog spec ${String(s.id)} has type "${String(s.type)}", expected "${type}"`);
  for (const key of required) {
    if (!(key in s)) throw new Error(`Catalog spec ${String(s.id)} is missing required field "${key}"`);
  }
  return spec as T;
}

export function validateCatalog(catalog: {
  pvArray: unknown;
  battery: unknown;
  inverter: unknown;
  generator: unknown;
}): ComponentCatalog {
  return {
    pvArray: assertSpec<PvArraySpec>(catalog.pvArray, 'pv-array', ['module', 'layout', 'systemDerate']),
    battery: assertSpec<BatterySpec>(catalog.battery, 'battery', [
      'cellsInSeries',
      'cellCapacityAh',
      'ocvCurve',
      'thermal',
      'bms',
    ]),
    inverter: assertSpec<InverterSpec>(catalog.inverter, 'hybrid-inverter', [
      'ac',
      'pv',
      'battery',
      'defaultSettings',
    ]),
    generator: assertSpec<GeneratorSpec>(catalog.generator, 'generator', [
      'nominalVoltageV',
      'breaker',
      'sourceResistanceOhm',
    ]),
  };
}

/** The default MVP equipment set from catalog-cms/components. */
export const DEFAULT_CATALOG: ComponentCatalog = validateCatalog({
  pvArray: pvArrayJson,
  battery: batteryJson,
  inverter: inverterJson,
  generator: generatorJson,
});
