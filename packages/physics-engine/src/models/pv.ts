import type { PvArraySpec } from '../types';

/**
 * PV array model.
 *
 * - Cell temperature: NOCT model, Tc = Ta + (NOCT - 20) / 800 * G
 * - DC power: PVWatts model, P = Pstc * (G / 1000) * (1 + gamma * (Tc - 25)) * derate
 *
 * Both follow the formulations in pvlib-python (BSD-3-Clause), simplified for
 * real-time use. Voltages use the module temperature coefficients so that
 * trainees can see Voc rise on cold mornings (relevant to IEC-DC-01).
 */
export interface PvOutput {
  cellTemperatureC: number;
  dcPowerW: number;
  stringVmpV: number;
  stringVocV: number;
}

export function cellTemperature(spec: PvArraySpec, irradianceWm2: number, ambientC: number): number {
  return ambientC + ((spec.module.noctC - 20) / 800) * Math.max(0, irradianceWm2);
}

/** String open-circuit voltage at a given cell temperature (irradiance dependence of Voc is neglected). */
export function stringVoc(spec: PvArraySpec, cellTempC: number): number {
  const beta = spec.module.tempCoeffVocPctPerC / 100;
  return spec.layout.modulesPerString * spec.module.vocV * (1 + beta * (cellTempC - 25));
}

export function computePv(spec: PvArraySpec, irradianceWm2: number, ambientC: number): PvOutput {
  const g = Math.max(0, irradianceWm2);
  const tc = cellTemperature(spec, g, ambientC);
  const gamma = spec.module.tempCoeffPmaxPctPerC / 100;
  const modules = spec.layout.modulesPerString * spec.layout.strings;
  const pStc = spec.module.pmaxStcW * modules;
  const dcPowerW = g > 0 ? Math.max(0, pStc * (g / 1000) * (1 + gamma * (tc - 25)) * spec.systemDerate) : 0;

  // Vmp falls with temperature at roughly the Pmax coefficient (current is nearly temperature-independent).
  const stringVmpV = g > 0 ? spec.layout.modulesPerString * spec.module.vmpV * (1 + gamma * (tc - 25)) : 0;
  const stringVocV = g > 0 ? stringVoc(spec, tc) : 0;

  return { cellTemperatureC: tc, dcPowerW, stringVmpV, stringVocV };
}
