import { describe, expect, it } from 'vitest';
import { DEFAULT_CATALOG, GeneratorModel, LiFePO4Pack, ThermalBreaker, cellTemperature, computePv, stringVoc } from '../src';

const { pvArray, battery, generator } = DEFAULT_CATALOG;

describe('PV array model (PVWatts + NOCT)', () => {
  it('produces rated power x derate at STC cell temperature', () => {
    // Choose ambient so that cell temperature is exactly 25 °C at 1000 W/m².
    const ambient = 25 - ((pvArray.module.noctC - 20) / 800) * 1000;
    const out = computePv(pvArray, 1000, ambient);
    expect(out.cellTemperatureC).toBeCloseTo(25, 6);
    expect(out.dcPowerW).toBeCloseTo(6000 * pvArray.systemDerate, 3);
  });

  it('produces no power at night', () => {
    expect(computePv(pvArray, 0, 30).dcPowerW).toBe(0);
  });

  it('loses power as cells heat up (Iraqi summer)', () => {
    const mild = computePv(pvArray, 900, 25).dcPowerW;
    const hot = computePv(pvArray, 900, 50).dcPowerW;
    expect(hot).toBeLessThan(mild);
    // Power scales with (1 + gamma * (Tc - 25)), gamma = -0.35 %/°C.
    const factor = (ambient: number) => 1 - 0.0035 * (cellTemperature(pvArray, 900, ambient) - 25);
    expect(hot / mild).toBeCloseTo(factor(50) / factor(25), 6);
  });

  it('raises string Voc on cold mornings (IEC-DC-01)', () => {
    expect(stringVoc(pvArray, -5)).toBeGreaterThan(stringVoc(pvArray, 25));
    expect(stringVoc(pvArray, 25)).toBeCloseTo(6 * 49.6, 6);
  });
});

describe('LiFePO4 pack and BMS', () => {
  it('follows the OCV curve and coulomb counting', () => {
    const pack = new LiFePO4Pack(battery, { socPct: 50, temperatureC: 25 });
    expect(pack.openCircuitVoltageV).toBeCloseTo(16 * 3.3, 6);
    // 100 A for one hour into 300 Ah cells adds one third of capacity.
    for (let t = 1; t <= 3600; t++) pack.step(100, 25, t, 1);
    expect(pack.socPct).toBeCloseTo(50 + 100 / 3, 1);
  });

  it('heats up under high current (I²R) and cools toward ambient', () => {
    const pack = new LiFePO4Pack(battery, { socPct: 40, temperatureC: 30 });
    for (let t = 1; t <= 1200; t++) pack.step(140, 30, t, 1);
    const hot = pack.temperatureC;
    expect(hot).toBeGreaterThan(31);
    for (let t = 1201; t <= 4800; t++) pack.step(0, 30, t, 1);
    expect(pack.temperatureC).toBeLessThan(hot);
  });

  it('derates the charge current limit with temperature', () => {
    const at25 = new LiFePO4Pack(battery, { socPct: 50, temperatureC: 25 });
    const at45 = new LiFePO4Pack(battery, { socPct: 50, temperatureC: 45 });
    expect(at25.bms.chargeCurrentLimitA).toBe(battery.bms.maxChargeCurrentA);
    expect(at45.bms.chargeCurrentLimitA).toBeCloseTo(battery.bms.maxChargeCurrentA * 0.5, 6);
  });

  it('blocks charging at the over-temperature limit', () => {
    const pack = new LiFePO4Pack(battery, { socPct: 50, temperatureC: 56 });
    expect(pack.bms.chargeEnabled).toBe(false);
    expect(pack.bms.alarms.has('BMS_CHARGE_OVER_TEMP')).toBe(true);
    expect(pack.bms.chargeCurrentLimitA).toBe(0);
  });

  it('cuts off charging when an aged cell drives the voltage differential too high', () => {
    const resistanceFactors = Array.from({ length: 16 }, () => 1);
    resistanceFactors[3] = 3;
    const pack = new LiFePO4Pack(battery, { socPct: 70, temperatureC: 25, cellProfile: { resistanceFactors } });
    expect(pack.bms.chargeEnabled).toBe(true);
    // Extra resistance 2 x 0.5 mΩ: at 160 A the aged cell sits ~160 mV above the others.
    pack.step(160, 25, 1, 1);
    expect(pack.cellDeltaV).toBeGreaterThanOrEqual(battery.bms.cellDiffCutoffV);
    expect(pack.bms.chargeEnabled).toBe(false);
    expect(pack.bms.alarms.has('BMS_CELL_DIFF_CUTOFF')).toBe(true);
    expect(pack.weakestCellIndex).toBe(3);
  });

  it('blocks discharge at cell undervoltage', () => {
    const pack = new LiFePO4Pack(battery, { socPct: 0.5, temperatureC: 25 });
    expect(pack.bms.dischargeEnabled).toBe(false);
    expect(pack.bms.chargeEnabled).toBe(true);
  });
});

describe('Thermal breaker', () => {
  it('never trips at or below rating', () => {
    const b = new ThermalBreaker({ ratingA: 15, tripConstantS: 30, coolingConstantS: 120, pickupMultiple: 1.05 });
    for (let t = 0; t < 3600; t++) b.update(15, 1);
    expect(b.tripped).toBe(false);
  });

  it('trips faster for larger overloads (inverse time)', () => {
    const timeToTrip = (amps: number) => {
      const b = new ThermalBreaker({ ratingA: 15, tripConstantS: 30, coolingConstantS: 120, pickupMultiple: 1.05 });
      let t = 0;
      while (!b.tripped && t < 10000) {
        b.update(amps, 1);
        t++;
      }
      return t;
    };
    expect(timeToTrip(30)).toBeLessThan(timeToTrip(20));
    // (20/15)^2 - 1 = 0.778 -> 30 / 0.778 ≈ 38.6 s
    expect(timeToTrip(20)).toBe(39);
  });
});

describe('Neighbourhood generator', () => {
  it('sags voltage with current through the source resistance', () => {
    const gen = new GeneratorModel(generator, 15);
    const result = gen.step(2000, true, 1);
    expect(result.voltageV * result.currentA).toBeCloseTo(2000, 6);
    expect(result.voltageV).toBeCloseTo(220 - result.currentA * generator.sourceResistanceOhm, 6);
    expect(result.voltageV).toBeLessThan(220);
  });

  it('trips immediately on reverse power (anti-backflow violation)', () => {
    const gen = new GeneratorModel(generator, 15);
    const result = gen.step(-500, true, 1);
    expect(result.reversePower).toBe(true);
    expect(gen.breaker.tripped).toBe(true);
  });

  it('collapses and trips when the demand exceeds what the source can deliver', () => {
    const gen = new GeneratorModel(generator, 15);
    const result = gen.step(20000, true, 1);
    expect(result.collapsed).toBe(true);
    expect(gen.breaker.tripped).toBe(true);
  });

  it('outputs nothing when not running', () => {
    const gen = new GeneratorModel(generator, 15);
    const result = gen.step(1000, false, 1);
    expect(result.voltageV).toBe(0);
    expect(result.currentA).toBe(0);
  });
});
