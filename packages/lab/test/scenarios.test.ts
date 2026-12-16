import { describe, expect, it } from 'vitest';
import { SCENARIOS, defaults } from '../src/data/scenarios';
import { C } from '../src/content';

const sc = (id: string) => SCENARIOS.find((s) => s.id === id)!;

describe('scenario wiring (sim → console text)', () => {
  it('s1 slider limits: discharge setting up to the 135 A port (past the 100 A BMS), load reaches past 6 kW', () => {
    const [lim, load] = sc('s1').controls;
    expect(lim!.max).toBe(135);
    expect(lim!.max).toBeGreaterThan(100);
    expect(lim!.min).toBeLessThan(90);
    expect(load!.max).toBeGreaterThan(6);
    expect(load!.max).toBeLessThanOrEqual(8);
  });

  it('s1 defaults are normal', () => {
    expect(sc('s1').run(defaults(sc('s1'))).delay).toBeNull();
  });

  it('each s1 fault has its own code and a matching "why" question', () => {
    const s1 = sc('s1');
    const set = s1.run({ lim: 80, load: 4.5 });
    expect(set.code).toMatch(/^F01/);
    expect(set.why!.answer).toBe(2);
    const ol = s1.run({ lim: 90, load: 7.5 });
    expect(ol.code).toMatch(/^F02/);
    expect(ol.why!.answer).toBe(0);
    expect(s1.why).toBe(ol.why);
    // B01 at a normal 6 kW load when the inverter limit is not below the BMS limit.
    const bms = s1.run({ lim: 120, load: 6 });
    expect(bms.code).toMatch(/^B01/);
    expect(bms.why!.answer).toBe(1);
    expect(s1.why).toBe(bms.why);
    expect(new Set([set.code, ol.code, bms.code]).size).toBe(3);
  });

  it('s3 shows a non-normal state above the 80 A charger maximum and keeps F03 for the bypass', () => {
    const s3 = sc('s3');
    expect(s3.run({ chg: 70, load: 35 }).code).toMatch(/^F03/);
    const lim = s3.run({ chg: 90, load: 0 });
    expect(lim.delay).not.toBeNull();
    expect(lim.soft).toBe(true);
    const bms = s3.run({ chg: 110, load: 0 });
    expect(bms.code).not.toBe(lim.code);
  });

  it('every row label gets a value', () => {
    for (const s of SCENARIOS) {
      const r = s.run(defaults(s));
      expect(r.rows.length).toBe(C.scenarios[s.id as keyof typeof C.scenarios].rows.length);
      for (const [, v] of r.rows) expect(v).not.toBe('');
    }
  });

  it('"why" questions: answer in range, spread over 0/1/2, tip not an option', () => {
    const whys = Object.values(C.scenarios).flatMap((t) => [t.why, ...('faults' in t ? Object.values(t.faults).map((f) => f.why) : [])]);
    const count = [0, 0, 0];
    for (const w of whys) {
      expect(w.answer).toBeGreaterThanOrEqual(0);
      expect(w.answer).toBeLessThan(w.options.length);
      expect(w.options).not.toContain(w.tip);
      count[w.answer]!++;
    }
    expect(Math.max(...count) - Math.min(...count)).toBeLessThanOrEqual(1);
    // The five main scenarios must not share one answer index.
    expect(new Set(Object.values(C.scenarios).map((t) => t.why.answer)).size).toBe(3);
  });

  it('fixes that touch equipment carry the full safe-work sequence', () => {
    const t = C.scenarios.s1.faults;
    for (const tip of [t.bms.why.tip, t.overload.why.tip]) expect(tip).toContain(C.scenarioWords.safeWork);
    for (const step of ['نفصل كل المصادر', 'نقفل القواطع', 'تفرغ مكثفاته', 'بجهاز القياس', 'فنّي مؤهَّل']) {
      expect(C.scenarioWords.safeWork).toContain(step);
    }
  });

  it('uses the decided numbers in the scenario text (BMS 100 A, no 150 A / 190 A, 1 s only as a lab value)', () => {
    const all = JSON.stringify(C.scenarios);
    expect(all).not.toMatch(/150 ?A|190 ?A/);
    expect(all).toContain('100A');
    expect(C.scenarios.s1.faults.bms.why.tip).toContain('في هذا المختبر');
  });
});
