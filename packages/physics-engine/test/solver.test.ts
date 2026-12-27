import { describe, expect, it } from 'vitest';
import { DEFAULT_CATALOG, HybridMicrogridSolver, validateCatalog } from '../src';

describe('HybridMicrogridSolver', () => {
  it('emits a JSON-serialisable telemetry snapshot every tick', () => {
    const solver = new HybridMicrogridSolver({ catalog: DEFAULT_CATALOG });
    const snapshot = solver.step(1);
    expect(snapshot.schemaVersion).toBe(1);
    expect(snapshot.tick).toBe(1);
    expect(JSON.parse(JSON.stringify(snapshot))).toEqual(snapshot);
    expect(snapshot.battery.cellVoltagesV).toHaveLength(16);
  });

  it('serves the load from the battery at night when off-grid, with conversion losses', () => {
    const solver = new HybridMicrogridSolver({
      catalog: DEFAULT_CATALOG,
      environment: { irradianceWm2: 0, gridAvailable: false, generatorRunning: false, criticalLoadW: 1000, smartLoadW: 0 },
      battery: { socPct: 70 },
    });
    const state = solver.step(1);
    expect(state.inverter.mode).toBe('off-grid');
    expect(state.loads.served).toBe(true);
    const loadW = 1000 + DEFAULT_CATALOG.inverter.selfConsumptionW;
    const expectedDcW = loadW / DEFAULT_CATALOG.inverter.battery.dischargeEfficiency;
    // Battery power at the terminals includes the I²R drop, so allow a small margin.
    expect(-state.battery.powerW).toBeGreaterThan(expectedDcW * 0.97);
    expect(-state.battery.powerW).toBeLessThan(expectedDcW * 1.03);
  });

  it('charges the battery from PV first and does not import when PV covers everything', () => {
    const solver = new HybridMicrogridSolver({
      catalog: DEFAULT_CATALOG,
      environment: { irradianceWm2: 900, ambientC: 25, gridAvailable: true, criticalLoadW: 500, smartLoadW: 0 },
      settings: { acChargeCurrentA: 0 },
      battery: { socPct: 50 },
    });
    const state = solver.step(1);
    expect(state.inverter.mode).toBe('grid');
    expect(state.battery.currentA).toBeGreaterThan(0);
    expect(state.grid.powerW).toBeLessThanOrEqual(0);
  });

  it('sheds smart loads on battery when SOC is below the threshold', () => {
    const solver = new HybridMicrogridSolver({
      catalog: DEFAULT_CATALOG,
      environment: { irradianceWm2: 0, gridAvailable: false, criticalLoadW: 600, smartLoadW: 900 },
      settings: { smartLoadShedSocPct: 40 },
      battery: { socPct: 30 },
    });
    const state = solver.step(1);
    expect(state.loads.smartLoadShed).toBe(true);
    expect(state.inverter.loadPowerW).toBe(600 + DEFAULT_CATALOG.inverter.selfConsumptionW);
  });

  it('turns the output off on inverter overload when off-grid', () => {
    const solver = new HybridMicrogridSolver({
      catalog: DEFAULT_CATALOG,
      environment: { irradianceWm2: 0, gridAvailable: false, criticalLoadW: 9000, smartLoadW: 0 },
    });
    const state = solver.step(1);
    expect(state.inverter.mode).toBe('output-off');
    expect(state.faults.map((f) => f.code)).toEqual(expect.arrayContaining(['INVERTER_OVERLOAD', 'LOAD_UNSERVED']));
  });

  it('trips the generator on reverse power when anti-backflow is disabled', () => {
    const solver = new HybridMicrogridSolver({
      catalog: DEFAULT_CATALOG,
      environment: {
        irradianceWm2: 1000,
        ambientC: 25,
        gridAvailable: false,
        generatorRunning: true,
        criticalLoadW: 200,
        smartLoadW: 0,
      },
      settings: { generatorExportBlocked: false },
      battery: { socPct: 100 },
    });
    const state = solver.step(1);
    expect(state.generator.breakerTripped).toBe(true);
    expect(state.faults.map((f) => f.code)).toContain('GEN_REVERSE_POWER');
  });

  it('curtails surplus PV instead of exporting when anti-backflow is enabled', () => {
    const solver = new HybridMicrogridSolver({
      catalog: DEFAULT_CATALOG,
      environment: {
        irradianceWm2: 1000,
        ambientC: 25,
        gridAvailable: false,
        generatorRunning: true,
        criticalLoadW: 200,
        smartLoadW: 0,
      },
      battery: { socPct: 100 },
    });
    const state = solver.step(1);
    expect(state.generator.breakerTripped).toBe(false);
    expect(state.pv.curtailedDcPowerW).toBeGreaterThan(0);
  });

  it('records raised and cleared events', () => {
    const solver = new HybridMicrogridSolver({ catalog: DEFAULT_CATALOG, installation: { dcSpdInstalled: false } });
    solver.step(1);
    solver.updateInstallation({ dcSpdInstalled: true });
    const events = solver.step(1).recentEvents.filter((e) => e.code === 'IEC_AUDIT_FAILED');
    expect(events.map((e) => e.kind)).toEqual(['raised', 'cleared']);
  });

  it('accumulates PV energy and CO2 avoided', () => {
    const solver = new HybridMicrogridSolver({
      catalog: DEFAULT_CATALOG,
      environment: { irradianceWm2: 800, gridAvailable: true },
    });
    const state = solver.run(3600);
    expect(state.metrics.pvEnergyKwh).toBeGreaterThan(1);
    expect(state.metrics.co2AvoidedKg).toBeCloseTo(
      state.metrics.pvEnergyKwh * DEFAULT_CATALOG.generator.emissionFactorKgCo2PerKwh,
      2,
    );
  });

  it('clamps the generator breaker limit to the subscription range', () => {
    const solver = new HybridMicrogridSolver({ catalog: DEFAULT_CATALOG });
    solver.updateInstallation({ generatorBreakerLimitA: 50 });
    expect(solver.installation.generatorBreakerLimitA).toBe(DEFAULT_CATALOG.generator.breaker.maxLimitA);
  });

  it('rejects a non-positive time step', () => {
    const solver = new HybridMicrogridSolver({ catalog: DEFAULT_CATALOG });
    expect(() => solver.step(0)).toThrow();
  });

  it('rejects a catalog spec of the wrong type', () => {
    expect(() =>
      validateCatalog({ ...DEFAULT_CATALOG, battery: { ...DEFAULT_CATALOG.battery, type: 'pv-array' } }),
    ).toThrow(/expected "battery"/);
  });
});
