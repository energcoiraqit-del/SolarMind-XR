import type { GeneratorSpec } from '../types';
import { ThermalBreaker } from './breaker';

/**
 * Neighbourhood generator seen from the subscriber's connection point.
 *
 * The long shared cable is modelled as a source resistance R, so for a given
 * power demand P the current solves V * I = P with V = Vnom - I * R:
 *   R I^2 - Vnom I + P = 0  ->  I = (Vnom - sqrt(Vnom^2 - 4 R P)) / (2 R)
 * If the discriminant is negative, the source cannot deliver the demand at all
 * (voltage collapse) and the breaker trips immediately.
 */
export interface GeneratorStepResult {
  currentA: number;
  voltageV: number;
  frequencyHz: number;
  deliveredPowerW: number;
  collapsed: boolean;
  reversePower: boolean;
  trippedThisStep: boolean;
}

export class GeneratorModel {
  readonly breaker: ThermalBreaker;
  currentA = 0;
  voltageV: number;
  frequencyHz: number;

  constructor(
    readonly spec: GeneratorSpec,
    breakerLimitA: number,
  ) {
    this.breaker = new ThermalBreaker({
      ratingA: breakerLimitA,
      tripConstantS: spec.breaker.tripCurveConstantS,
      coolingConstantS: spec.breaker.coolingConstantS,
      pickupMultiple: spec.breaker.pickupMultiple,
    });
    this.voltageV = spec.nominalVoltageV;
    this.frequencyHz = spec.frequencyHz;
  }

  get breakerLimitA(): number {
    return this.breaker.params.ratingA;
  }

  set breakerLimitA(value: number) {
    this.breaker.params.ratingA = value;
  }

  /** Expected terminal voltage when drawing a given current (used for peak-shaving estimates). */
  voltageAtCurrent(currentA: number): number {
    return this.spec.nominalVoltageV - currentA * this.spec.sourceResistanceOhm;
  }

  /**
   * Advances the generator one step with the requested power (W).
   * Negative power means the inverter is pushing power back into the generator.
   */
  step(requestedPowerW: number, running: boolean, dtS: number): GeneratorStepResult {
    const { nominalVoltageV: vNom, sourceResistanceOhm: r, frequencyHz: fNom } = this.spec;

    if (!running || this.breaker.tripped) {
      this.breaker.update(0, dtS);
      this.currentA = 0;
      this.voltageV = running && !this.breaker.tripped ? vNom : 0;
      this.frequencyHz = running && !this.breaker.tripped ? fNom : 0;
      return {
        currentA: 0,
        voltageV: this.voltageV,
        frequencyHz: this.frequencyHz,
        deliveredPowerW: 0,
        collapsed: false,
        reversePower: false,
        trippedThisStep: false,
      };
    }

    // A generator cannot absorb power: any reverse flow trips its protection immediately.
    if (requestedPowerW < 0) {
      this.breaker.tripped = true;
      this.breaker.heat = 1;
      this.currentA = 0;
      this.voltageV = 0;
      this.frequencyHz = 0;
      return {
        currentA: 0,
        voltageV: 0,
        frequencyHz: 0,
        deliveredPowerW: 0,
        collapsed: false,
        reversePower: true,
        trippedThisStep: true,
      };
    }

    const discriminant = vNom * vNom - 4 * r * requestedPowerW;
    if (discriminant < 0) {
      this.breaker.tripped = true;
      this.breaker.heat = 1;
      this.currentA = 0;
      this.voltageV = 0;
      this.frequencyHz = 0;
      return {
        currentA: 0,
        voltageV: 0,
        frequencyHz: 0,
        deliveredPowerW: 0,
        collapsed: true,
        reversePower: false,
        trippedThisStep: true,
      };
    }

    const currentA = r > 0 ? (vNom - Math.sqrt(discriminant)) / (2 * r) : requestedPowerW / vNom;
    const voltageV = vNom - currentA * r;
    const loading = currentA / this.breakerLimitA;
    const frequencyHz = fNom - this.spec.frequencyDroopHzAtLimit * loading;
    const trippedThisStep = this.breaker.update(currentA, dtS);

    this.currentA = trippedThisStep ? 0 : currentA;
    this.voltageV = trippedThisStep ? 0 : voltageV;
    this.frequencyHz = trippedThisStep ? 0 : frequencyHz;

    return {
      currentA,
      voltageV,
      frequencyHz,
      deliveredPowerW: requestedPowerW,
      collapsed: false,
      reversePower: false,
      trippedThisStep,
    };
  }
}
