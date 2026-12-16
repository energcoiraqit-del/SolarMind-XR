import { describe, expect, it } from 'vitest';
import { SCENARIO_LIST, createScenarioSolver, type FaultCode, type HybridMicrogridSolver } from '../src';

const hasFault = (solver: HybridMicrogridSolver, code: FaultCode) =>
  solver.snapshot().faults.some((f) => f.code === code);

/** Steps until the predicate holds or the time limit passes; returns elapsed seconds or null. */
function runUntil(solver: HybridMicrogridSolver, maxS: number, done: () => boolean): number | null {
  for (let t = 1; t <= maxS; t++) {
    solver.step(1);
    if (done()) return t;
  }
  return null;
}

describe('scenario catalogue', () => {
  it('defines three numbered, bilingual scenarios', () => {
    expect(SCENARIO_LIST.map((s) => s.number)).toEqual([1, 2, 3]);
    for (const s of SCENARIO_LIST) {
      expect(s.title.ar && s.title.en && s.summary.ar && s.summary.en).toBeTruthy();
      expect(s.iecRuleIds.length).toBeGreaterThan(0);
    }
  });
});

describe('Scenario 1: generator overload and voltage sag', () => {
  it('sags the generator voltage and then trips its 15 A breaker', () => {
    const solver = createScenarioSolver('generator-overload');
    const first = solver.step(1);
    expect(first.generator.currentA).toBeGreaterThan(15);
    expect(first.generator.voltageV).toBeLessThan(198);
    expect(hasFault(solver, 'GEN_VOLTAGE_SAG')).toBe(true);
    expect(hasFault(solver, 'GEN_OVERLOAD')).toBe(true);

    const tripAt = runUntil(solver, 120, () => solver.snapshot().generator.breakerTripped);
    expect(tripAt).not.toBeNull();
    expect(tripAt!).toBeLessThan(60);
    expect(hasFault(solver, 'GEN_BREAKER_TRIPPED')).toBe(true);
    // After the trip the house falls back to the battery.
    expect(solver.snapshot().inverter.mode).toBe('off-grid');
  });

  it('is resolved by lowering the AC charge current', () => {
    const solver = createScenarioSolver('generator-overload');
    solver.updateSettings({ acChargeCurrentA: 20 });
    const final = solver.run(600);
    expect(final.generator.breakerTripped).toBe(false);
    expect(final.generator.currentA).toBeLessThanOrEqual(15);
    expect(hasFault(solver, 'GEN_VOLTAGE_SAG')).toBe(false);
  });

  it('is resolved by enabling generator peak shaving, which still charges as fast as the subscription allows', () => {
    const solver = createScenarioSolver('generator-overload');
    solver.updateSettings({ generatorInputLimitA: 14 });
    const final = solver.run(600);
    expect(final.generator.breakerTripped).toBe(false);
    expect(final.generator.currentA).toBeLessThanOrEqual(14.05);
    expect(final.battery.currentA).toBeGreaterThan(0);
  });

  it('needs a manual breaker reset after the trip', () => {
    const solver = createScenarioSolver('generator-overload');
    runUntil(solver, 120, () => solver.snapshot().generator.breakerTripped);
    solver.updateSettings({ acChargeCurrentA: 20 });
    expect(solver.run(30).generator.breakerTripped).toBe(true);
    solver.resetGeneratorBreaker();
    const final = solver.run(300);
    expect(final.generator.breakerTripped).toBe(false);
    expect(final.inverter.mode).toBe('generator');
  });
});

describe('Scenario 2: summer heat and BMS cell-imbalance cutoff', () => {
  it('cuts off charging on cell differential at about 85% SOC', () => {
    const solver = createScenarioSolver('summer-bms-cutoff');
    const cutAt = runUntil(solver, 4 * 3600, () => hasFault(solver, 'BMS_CELL_DIFF_CUTOFF'));
    expect(cutAt).not.toBeNull();
    const state = solver.snapshot();
    expect(state.battery.socPct).toBeGreaterThan(80);
    expect(state.battery.socPct).toBeLessThan(90);
    expect(state.battery.temperatureC).toBeGreaterThan(45);
    expect(state.battery.bms.chargeEnabled).toBe(false);
    // The aged cell (#7) is the one that runs away.
    expect(state.battery.weakestCellIndex).toBe(6);
  });

  it('shows the warning signs before the cutoff: high temperature and a growing cell differential', () => {
    const solver = createScenarioSolver('summer-bms-cutoff');
    const early = solver.run(60);
    expect(early.battery.bms.alarms).toContain('BMS_HIGH_TEMPERATURE');
    expect(early.battery.bms.alarms).toContain('BMS_CELL_DIFF_HIGH');
    expect(early.safetyAudit.results.find((r) => r.ruleId === 'IEC-BAT-03')?.status).toBe('fail');
  });

  it('is resolved by enabling BMS communication so the inverter follows the temperature derating', () => {
    const solver = createScenarioSolver('summer-bms-cutoff');
    solver.updateSettings({ batteryCommMode: 'bms-can', maxChargeCurrentA: 150 });
    const reached = runUntil(
      solver,
      4 * 3600,
      () => solver.snapshot().battery.socPct >= 86 || hasFault(solver, 'BMS_CELL_DIFF_CUTOFF'),
    );
    expect(reached).not.toBeNull();
    const state = solver.snapshot();
    expect(hasFault(solver, 'BMS_CELL_DIFF_CUTOFF')).toBe(false);
    expect(hasFault(solver, 'BMS_CHARGE_OVER_TEMP')).toBe(false);
    expect(state.battery.socPct).toBeGreaterThanOrEqual(86);
    // Current was derated well below the 160 A the trainee had set.
    expect(state.battery.currentA).toBeLessThan(80);
  });
});

describe('Scenario 3: IEC safety audit', () => {
  it('fails the audit on the missing SPD, undersized battery breaker and missing earthing', () => {
    const solver = createScenarioSolver('iec-safety-audit');
    const state = solver.snapshot();
    expect(state.safetyAudit.passed).toBe(false);
    const failed = state.safetyAudit.results.filter((r) => r.status === 'fail').map((r) => r.ruleId);
    expect(failed.sort()).toEqual(['IEC-BAT-01', 'IEC-DC-02', 'IEC-EARTH-01']);
    const auditFault = state.faults.find((f) => f.code === 'IEC_AUDIT_FAILED');
    expect(auditFault?.iecRuleIds.sort()).toEqual(['IEC-BAT-01', 'IEC-DC-02', 'IEC-EARTH-01']);
  });

  it('has a physical consequence: the undersized battery breaker trips under the night-time AC load', () => {
    const solver = createScenarioSolver('iec-safety-audit');
    const tripAt = runUntil(solver, 900, () => solver.snapshot().battery.breakerTripped);
    expect(tripAt).not.toBeNull();
    expect(hasFault(solver, 'BATTERY_BREAKER_TRIPPED')).toBe(true);
    expect(hasFault(solver, 'LOAD_UNSERVED')).toBe(true);
  });

  it('does not trip with a correctly sized breaker', () => {
    const solver = createScenarioSolver('iec-safety-audit');
    solver.updateInstallation({ batteryBreakerRatingA: 250 });
    expect(solver.run(900).battery.breakerTripped).toBe(false);
  });

  it('lets a lightning surge destroy the inverter PV input without an SPD, or with an SPD that is not earthed', () => {
    const noSpd = createScenarioSolver('iec-safety-audit');
    expect(noSpd.injectSurge()).toEqual({ damaged: true, reason: 'no-spd' });
    expect(hasFault(noSpd, 'INVERTER_SURGE_DAMAGE')).toBe(true);

    const notEarthed = createScenarioSolver('iec-safety-audit');
    notEarthed.updateInstallation({ dcSpdInstalled: true });
    expect(notEarthed.injectSurge()).toEqual({ damaged: true, reason: 'spd-not-earthed' });

    const fixed = createScenarioSolver('iec-safety-audit');
    fixed.updateInstallation({ dcSpdInstalled: true, frameEarthingConnected: true, batteryBreakerRatingA: 250 });
    expect(fixed.injectSurge()).toEqual({ damaged: false, reason: 'absorbed-by-spd' });
    expect(fixed.snapshot().safetyAudit.passed).toBe(true);
  });
});
