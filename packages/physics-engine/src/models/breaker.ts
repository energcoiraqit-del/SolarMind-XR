/**
 * Thermal overload integrator shared by the generator subscriber breaker and
 * the battery DC breaker.
 *
 * Above the pickup current the breaker "heats" at a rate of
 * ((I / In)^2 - 1) / tripConstant per second and trips when heat reaches 1.
 * Below pickup it cools linearly over coolingConstant seconds. This gives the
 * inverse-time behaviour of real thermal trip units: a small overload trips
 * slowly, a large overload trips quickly.
 */
export interface ThermalBreakerParams {
  ratingA: number;
  tripConstantS: number;
  coolingConstantS: number;
  pickupMultiple: number;
}

export class ThermalBreaker {
  heat = 0;
  tripped = false;

  constructor(public params: ThermalBreakerParams) {}

  /** Advances the breaker by dt seconds with the given current. Returns true if it tripped on this step. */
  update(currentA: number, dtS: number): boolean {
    if (this.tripped) return false;
    const { ratingA, tripConstantS, coolingConstantS, pickupMultiple } = this.params;
    const ratio = Math.abs(currentA) / ratingA;
    if (ratio > pickupMultiple) {
      this.heat += ((ratio * ratio - 1) / tripConstantS) * dtS;
    } else {
      this.heat = Math.max(0, this.heat - dtS / coolingConstantS);
    }
    if (this.heat >= 1) {
      this.heat = 1;
      this.tripped = true;
      return true;
    }
    return false;
  }

  reset(): void {
    this.tripped = false;
    this.heat = 0;
  }
}
