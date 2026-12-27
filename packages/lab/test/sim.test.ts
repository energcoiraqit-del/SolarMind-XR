import { describe, expect, it } from 'vitest';
import {
  DELAY, SYS, acChargeCurrent, battCurrentFromLoad, battVoltageDischarging, dailyClip, dailySunHours, evalS1, evalS2, evalS3,
  firstFault, freqProtection, irradianceAt, voltProtection,
} from '../src/sim';

describe('s1: battery discharge, inverter overload and BMS', () => {
  it('uses the decided numbers: BMS 100 A, battery port 135 A, recommended limit below the BMS', () => {
    expect(SYS.bmsMaxA).toBe(100);
    expect(SYS.invPortA).toBe(135);
    expect(SYS.recommendedLimA).toBeLessThan(SYS.bmsMaxA);
  });

  it('converts AC load to battery current through the inverter efficiency at the shown voltage', () => {
    const i = battCurrentFromLoad(6);
    // P = V × I × η holds with the displayed terminal voltage (within 0.5 %).
    expect((battVoltageDischarging(i) * i * SYS.invEff) / 1000).toBeCloseTo(6, 1);
    // A normal 6 kW load already passes the 100 A BMS limit (the B01 lesson).
    expect(i).toBeGreaterThan(SYS.bmsMaxA);
    expect(i).toBeLessThan(SYS.invPortA);
  });

  it('lets the discharge-limit setting go up to the battery port (135 A)', () => {
    expect(SYS.dischargeSetting.max).toBe(SYS.invPortA);
    expect(evalS1({ lim: 200, load: 1 }).lim).toBe(135);
  });

  it('is normal under the setting and the rating', () => {
    expect(evalS1({ lim: 80, load: 3 }).fault).toBeNull();
    for (let load = 0.5; load <= 4; load += 0.5) expect(evalS1({ lim: 90, load }).fault).toBeNull();
  });

  it('trips F01 (setting) when the current passes the set limit but the load is within rating', () => {
    const o = evalS1({ lim: 80, load: 4.5 });
    expect(o.i).toBeGreaterThan(80);
    expect(o.fault).toEqual({ kind: 'setting', delay: DELAY.setting, soft: false });
  });

  it('B01 at a normal 6 kW load when the inverter limit is at or above the BMS limit', () => {
    for (const lim of [100, 120, 135]) {
      expect(evalS1({ lim, load: 6 }).fault).toEqual({ kind: 'bms', delay: DELAY.bms, soft: false });
    }
  });

  it('an inverter limit below the BMS limit always acts before the BMS (F01 instead of B01)', () => {
    for (let lim = SYS.dischargeSetting.min; lim < SYS.bmsMaxA; lim += 5) {
      for (let load = SYS.loadKW.min; load <= SYS.loadKW.max; load += 0.5) {
        expect(evalS1({ lim, load }).fault?.kind).not.toBe('bms');
      }
    }
    expect(evalS1({ lim: 90, load: 6 }).fault?.kind).toBe('setting');
  });

  it('gives an inverter overload (F02) above 120 % of the rating with a correct limit', () => {
    expect(evalS1({ lim: 90, load: 7.5 }).fault).toEqual({ kind: 'overload', delay: DELAY.overloadHigh, soft: false });
    // 100–120 %: overload is tolerated longer than the setting, so F01 shows first.
    expect(evalS1({ lim: 90, load: 6.5 }).fault?.kind).toBe('setting');
    expect(DELAY.overload).toBeGreaterThan(DELAY.setting);
  });

  it('BMS is the fastest protection in this lab, so it acts first when the limit lets it', () => {
    expect(DELAY.bms).toBeLessThan(DELAY.overloadHigh);
    expect(DELAY.overloadHigh).toBeLessThan(DELAY.setting);
    for (let load = 0.5; load <= SYS.loadKW.max; load += 0.5) {
      const o = evalS1({ lim: 135, load });
      if (o.i > SYS.bmsMaxA) expect(o.fault?.kind).toBe('bms');
    }
  });

  it('firstFault picks the shortest delay, and the earlier entry on a tie', () => {
    expect(firstFault([{ kind: 'a', delay: 3, soft: false }, { kind: 'b', delay: 1, soft: false }])?.kind).toBe('b');
    expect(firstFault([{ kind: 'a', delay: 3, soft: false }, { kind: 'b', delay: 3, soft: false }])?.kind).toBe('a');
    expect(firstFault([false, null])).toBeNull();
  });
});

describe('s2: PV power limit and daily loss', () => {
  it('uses a daily profile worth 5.5 peak sun hours at 1000 W/m²', () => {
    expect(dailySunHours(1000)).toBeCloseTo(SYS.peakSunHours, 3);
    expect(dailySunHours(500)).toBeCloseTo(SYS.peakSunHours / 2, 3);
    expect(irradianceAt(12, 850)).toBeCloseTo(850, 6);
    expect(irradianceAt(5, 850)).toBe(0);
    expect(irradianceAt(19, 850)).toBe(0);
  });

  it('derates the array to 0.8 for an Iraqi summer (STC is 25 °C cell temperature)', () => {
    expect(SYS.pvDerate).toBe(0.8);
    expect(evalS2({ lim: 12, irr: 1000 }).avail).toBeCloseTo(8, 6);
  });

  it('loses nothing when the limit is at or above the array output', () => {
    expect(dailyClip(12, 1000).lostKWh).toBe(0);
    expect(evalS2({ lim: 10, irr: 1000 }).fault).toBeNull();
    expect(evalS2({ lim: 10, irr: 1000 }).dayLossKWh).toBe(0);
  });

  it('computes a plausible daily loss that grows as the limit drops', () => {
    const a = evalS2({ lim: 6, irr: 850 }), b = evalS2({ lim: 4, irr: 850 });
    expect(a.fault?.soft).toBe(true);
    expect(a.dayLossKWh).toBeGreaterThan(0);
    expect(a.dayLossKWh).toBeLessThan(a.dayAvailKWh);
    expect(b.dayLossKWh).toBeGreaterThan(a.dayLossKWh);
    // Daily energy of a 10 kWp array at 0.8 derate on a 5.5 h day: 44 kWh.
    expect(evalS2({ lim: 12, irr: 1000 }).dayAvailKWh).toBeCloseTo(44, 1);
    // Loss can never be more than what the array gives above the limit at noon for the whole day.
    expect(a.dayLossKWh).toBeLessThan(a.lost * SYS.dayHours);
  });
});

describe('s3: grid charging, bypass limit, charger maximum and BMS', () => {
  it('keeps the grid charger below the BMS limit and the setting range at the battery port', () => {
    expect(SYS.invMaxChgA).toBeLessThan(SYS.bmsMaxA);
    expect(SYS.chargeSetting.max).toBe(SYS.invPortA);
  });

  it('is normal at the default values', () => {
    const o = evalS3({ chg: 40, load: 35 });
    expect(o.total).toBeCloseTo(35 + acChargeCurrent(40), 6);
    expect(o.fault).toBeNull();
    expect(evalS3({}).fault).toBeNull();
  });

  it('trips F03 when load + charge pass the 50 A grid limit', () => {
    expect(evalS3({ chg: 70, load: 35 }).fault?.kind).toBe('bypass');
    expect(evalS3({ chg: 130, load: 40 }).fault?.kind).toBe('bypass');
  });

  it('never shows normal above the charger maximum (80 A) or at the BMS limit (100 A)', () => {
    for (let chg = 85; chg <= SYS.chargeSetting.max; chg += 5) {
      for (let load = 0; load <= 50; load += 5) expect(evalS3({ chg, load }).fault).not.toBeNull();
    }
    expect(evalS3({ chg: 90, load: 0 }).fault).toMatchObject({ kind: 'chgLimit', soft: true });
    expect(evalS3({ chg: 100, load: 0 }).fault).toMatchObject({ kind: 'bmsSetting', soft: true });
    expect(evalS3({ chg: 130, load: 0 }).fault).toMatchObject({ kind: 'bmsSetting', soft: true });
  });

  it('never lets the battery charge current pass the charger maximum or the BMS', () => {
    for (let chg = 0; chg <= SYS.chargeSetting.max; chg += 5) {
      const o = evalS3({ chg, load: 0 });
      expect(o.chg).toBeLessThanOrEqual(SYS.invMaxChgA);
      expect(o.chg).toBeLessThan(SYS.bmsMaxA);
    }
  });
});

describe('s4 / s5: frequency and voltage protection', () => {
  it('frequency levels and delays', () => {
    expect(freqProtection(50)).toEqual({ lvl: 0, delay: null });
    expect(freqProtection(48)).toEqual({ lvl: 1, delay: 2 });
    expect(freqProtection(47)).toEqual({ lvl: 2, delay: 0.5 });
    expect(freqProtection(45)).toEqual({ lvl: 3, delay: 0.1 });
    expect(freqProtection(52.5).lvl).toBe(2);
  });

  it('voltage levels and delays', () => {
    expect(voltProtection(230)).toEqual({ lvl: 0, delay: null });
    expect(voltProtection(260)).toEqual({ lvl: 1, delay: 2 });
    expect(voltProtection(270)).toEqual({ lvl: 2, delay: 0.2 });
    expect(voltProtection(190).lvl).toBe(1);
    expect(voltProtection(175).lvl).toBe(2);
  });
});
