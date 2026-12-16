/**
 * "Inverter settings" scenario: five options. All maths lives in src/sim
 * (shared with the live-readings monitor); all wording lives in
 * src/content/<lang>/scenarios.ts. This file only joins the two.
 * Every number is a training example (see src/sim/system.ts).
 */
import { C, fill } from '../content';
import { SYS, evalS1, evalS2, evalS3, freqProtection, voltProtection, type Fault } from '../sim';

export interface Control { id: string; label: string; min: number; max: number; step: number; def: number; unit: string }

export interface Why { options: string[]; answer: number; tip: string }

export interface SimResult {
  rows: [string, string][];
  /** [value, limit, scale max] for the bar on the console. */
  bar: [number, number, number];
  /** Seconds until trip while the condition holds; null = normal. */
  delay: number | null;
  code: string;
  /** Not a hard trip (power or charge clipping). */
  soft?: boolean;
  /** Which protection is active (s1: 'setting' | 'overload' | 'bms'; s3: 'bypass' | 'chgLimit' | 'bmsSetting'). */
  cause?: string;
  /** The "why did it trip?" question for this cause. Use `r.why ?? sc.why`. */
  why?: Why;
}

export interface Scenario {
  id: string;
  title: string;
  context: string;
  /** What Soly asks the trainee to try. */
  task: string;
  controls: Control[];
  limits?: string[][];
  run: (v: Record<string, number>) => SimResult;
  /**
   * The "why" question. For scenarios with more than one fault (s1, s3) this
   * follows the last fault that run() reported, so the question matches what
   * tripped even where the caller reads sc.why rather than r.why.
   */
  readonly why: Why;
}

type Id = keyof typeof C.scenarios;
const fmt = (n: number, d = 0) => n.toFixed(d);
const T = C.scenarios;
const W = C.scenarioWords;
const lvlText = (lvl: number) => (lvl ? fill(W.level, { n: lvl }) : W.normal);
/** Pair each row label (from content) with its computed value. */
const rows = (id: Id, values: string[]): [string, string][] => T[id].rows.map((l, i) => [l, values[i] ?? '']);
const ctl = (id: Id, cid: string, min: number, max: number, step: number, def: number, unit: string): Control =>
  ({ id: cid, label: (T[id].controls as Record<string, string>)[cid] ?? cid, min, max, step, def, unit });
const text = (id: Id) => {
  const t = T[id];
  return { id, title: t.title, context: t.context, task: t.task, limits: 'limits' in t ? t.limits : undefined };
};

/**
 * Code and why-question for the active fault. The scenario's main fault uses
 * its top-level `code`/`why`; the others come from its `faults` map.
 */
function faultText(id: 's1' | 's3', fault: Fault<string> | null, main: string) {
  const t = T[id];
  const extra = fault && fault.kind !== main ? (t.faults as Record<string, { code: string; why: Why }>)[fault.kind] : undefined;
  return { code: extra?.code ?? t.code, why: extra?.why ?? t.why };
}

/** Scenario with several faults: remembers the last one reported so `why` matches it. */
function multiFault(base: Omit<Scenario, 'why'>, fallback: Why): Scenario {
  let last: Why = fallback;
  return {
    ...base,
    run: (v) => { const r = base.run(v); if (r.why && r.delay != null) last = r.why; return r; },
    get why() { return last; },
  };
}

export const SCENARIOS: Scenario[] = [
  multiFault({
    ...text('s1'),
    controls: [
      ctl('s1', 'lim', SYS.dischargeSetting.min, SYS.dischargeSetting.max, 5, 80, 'A'),
      ctl('s1', 'load', SYS.loadKW.min, SYS.loadKW.max, 0.5, 3, 'kW'),
    ],
    run: (v) => {
      const o = evalS1(v);
      const { code, why } = faultText('s1', o.fault, 'setting');
      return {
        rows: rows('s1', [`${fmt(o.i)} A`, `${o.lim} A`, `${SYS.bmsMaxA} A`, `${fmt(o.loadKW, 1)} / ${SYS.invRatedKW} kW`]),
        bar: [o.i, o.lim, 180], delay: o.fault?.delay ?? null, code, cause: o.fault?.kind, why,
      };
    },
  }, T.s1.why),
  {
    ...text('s2'),
    why: T.s2.why,
    controls: [ctl('s2', 'lim', 2, SYS.pvInverterKW, 0.5, 6, 'kW'), ctl('s2', 'irr', 200, 1000, 50, 850, 'W/m²')],
    run: (v) => {
      const o = evalS2(v);
      return {
        rows: rows('s2', [`${fmt(o.avail, 1)} kW`, `${fmt(o.out, 1)} kW`, `${fmt(o.lost, 1)} kW`, `${fmt(o.dayLossKWh, 1)} kWh`]),
        bar: [o.avail, o.lim, 12], delay: o.fault?.delay ?? null, code: T.s2.code, soft: true, cause: o.fault?.kind, why: T.s2.why,
      };
    },
  },
  multiFault({
    ...text('s3'),
    controls: [
      ctl('s3', 'chg', SYS.chargeSetting.min, SYS.chargeSetting.max, 5, 40, 'A'),
      ctl('s3', 'load', 0, 50, 1, 35, 'A'),
    ],
    run: (v) => {
      const o = evalS3(v);
      const { code, why } = faultText('s3', o.fault, 'bypass');
      return {
        rows: rows('s3', [`${o.load} A`, `${fmt(o.ac, 1)} A`, `${fmt(o.total, 1)} A`, `${SYS.gridMaxA} A`, `${o.chg} A`]),
        bar: [o.total, SYS.gridMaxA, 75], delay: o.fault?.delay ?? null, code, soft: o.fault?.soft, cause: o.fault?.kind, why,
      };
    },
  }, T.s3.why),
  {
    ...text('s4'),
    why: T.s4.why,
    controls: [ctl('s4', 'f', 40, 55, 0.5, 50, 'Hz')],
    run: (v) => {
      const f = v.f ?? 50;
      const { lvl, delay } = freqProtection(f);
      return { rows: rows('s4', [`${fmt(f, 1)} Hz`, lvlText(lvl)]), bar: [f - 40, 10, 15], delay, code: fill(T.s4.code, { n: lvl }), why: T.s4.why };
    },
  },
  {
    ...text('s5'),
    why: T.s5.why,
    controls: [ctl('s5', 'u', 150, 290, 5, 230, 'V')],
    run: (v) => {
      const u = v.u ?? 230;
      const { lvl, delay } = voltProtection(u);
      return { rows: rows('s5', [`${u} V`, lvlText(lvl)]), bar: [u - 150, 80, 140], delay, code: fill(T.s5.code, { n: lvl }), why: T.s5.why };
    },
  },
];

export const defaults = (s: Scenario) => Object.fromEntries(s.controls.map((c) => [c.id, c.def]));
