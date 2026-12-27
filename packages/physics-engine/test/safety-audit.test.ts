import { describe, expect, it } from 'vitest';
import { DEFAULT_CATALOG, HybridMicrogridSolver, type AuditStatus } from '../src';

function statusOf(solver: HybridMicrogridSolver, ruleId: string): AuditStatus | undefined {
  return solver.snapshot().safetyAudit.results.find((r) => r.ruleId === ruleId)?.status;
}

describe('IEC safety audit', () => {
  it('passes for the default, correctly built installation', () => {
    const solver = new HybridMicrogridSolver({ catalog: DEFAULT_CATALOG });
    const audit = solver.snapshot().safetyAudit;
    expect(audit.passed).toBe(true);
    expect(audit.failCount).toBe(0);
  });

  it('fails IEC-DC-02 without a DC SPD, or with an underrated one', () => {
    const solver = new HybridMicrogridSolver({ catalog: DEFAULT_CATALOG, installation: { dcSpdInstalled: false } });
    expect(statusOf(solver, 'IEC-DC-02')).toBe('fail');
    solver.updateInstallation({ dcSpdInstalled: true, dcSpdUcpvV: 250 });
    expect(statusOf(solver, 'IEC-DC-02')).toBe('fail');
    solver.updateInstallation({ dcSpdUcpvV: 600 });
    expect(statusOf(solver, 'IEC-DC-02')).toBe('pass');
  });

  it('fails IEC-BAT-01 for an undersized breaker or one larger than the cable ampacity', () => {
    const solver = new HybridMicrogridSolver({ catalog: DEFAULT_CATALOG, installation: { batteryBreakerRatingA: 125 } });
    expect(statusOf(solver, 'IEC-BAT-01')).toBe('fail');
    solver.updateInstallation({ batteryBreakerRatingA: 300, batteryCableAmpacityA: 280 });
    expect(statusOf(solver, 'IEC-BAT-01')).toBe('fail');
    solver.updateInstallation({ batteryBreakerRatingA: 250 });
    expect(statusOf(solver, 'IEC-BAT-01')).toBe('pass');
  });

  it('fails IEC-EARTH-01 without frame bonding and IEC-AC-02 without an interlock', () => {
    const solver = new HybridMicrogridSolver({
      catalog: DEFAULT_CATALOG,
      installation: { frameEarthingConnected: false, atsInterlockInstalled: false },
    });
    expect(statusOf(solver, 'IEC-EARTH-01')).toBe('fail');
    expect(statusOf(solver, 'IEC-AC-02')).toBe('fail');
  });

  it('fails IEC-AC-03 when anti-backflow is disabled', () => {
    const solver = new HybridMicrogridSolver({ catalog: DEFAULT_CATALOG, settings: { generatorExportBlocked: false } });
    expect(statusOf(solver, 'IEC-AC-03')).toBe('fail');
  });

  it('checks IEC-BAT-03 charge limits and warns about voltage-only mode in the heat', () => {
    const solver = new HybridMicrogridSolver({ catalog: DEFAULT_CATALOG, settings: { maxChargeCurrentA: 160 } });
    expect(statusOf(solver, 'IEC-BAT-03')).toBe('fail');
    solver.updateSettings({ maxChargeCurrentA: 100, batteryCommMode: 'voltage-only' });
    solver.updateEnvironment({ ambientC: 50 });
    expect(statusOf(solver, 'IEC-BAT-03')).toBe('warning');
    solver.updateSettings({ batteryCommMode: 'bms-can' });
    expect(statusOf(solver, 'IEC-BAT-03')).toBe('pass');
  });

  it('warns on IEC-AC-04 when AC charging alone exceeds the generator subscription, unless peak shaving is set', () => {
    const solver = new HybridMicrogridSolver({ catalog: DEFAULT_CATALOG, settings: { acChargeCurrentA: 60 } });
    expect(statusOf(solver, 'IEC-AC-04')).toBe('warning');
    solver.updateSettings({ generatorInputLimitA: 14 });
    expect(statusOf(solver, 'IEC-AC-04')).toBe('pass');
  });

  it('provides bilingual messages for every rule', () => {
    const solver = new HybridMicrogridSolver({ catalog: DEFAULT_CATALOG, installation: { dcSpdInstalled: false } });
    for (const result of solver.snapshot().safetyAudit.results) {
      expect(result.message.en.length).toBeGreaterThan(0);
      expect(result.message.ar.length).toBeGreaterThan(0);
    }
  });
});
