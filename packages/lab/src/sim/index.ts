/**
 * Shared, pure maths for the inverter-settings scenarios (s1–s5).
 * No text and no React here: data/scenarios.ts turns these results into the
 * console rows and fault codes, and scene/LiveReadings.tsx turns them into
 * meter channels. Both read the same numbers, so the formulas live only here.
 */
import { DELAY, SYS } from './system';

export { DELAY, SYS } from './system';

/** A protection that is active now: which one, how long until it acts, and whether it trips (hard) or only limits (soft). */
export interface Fault<K extends string> { kind: K; delay: number; soft: boolean }

/** The protection that acts first: shortest delay; on a tie, the earlier one in the list (higher priority). */
export function firstFault<K extends string>(active: (Fault<K> | null | false)[]): Fault<K> | null {
  let best: Fault<K> | null = null;
  for (const f of active) if (f && (!best || f.delay < best.delay)) best = f;
  return best;
}

/* ---------- s1: battery discharge at night (no grid, no PV) ---------- */

/** Battery terminal voltage with a small sag (about 12 mΩ) under discharge. */
export const battVoltageDischarging = (i: number) => 53.2 - 0.012 * i;

/**
 * DC battery current that an AC load draws through the inverter, at the
 * terminal voltage the meter shows (one fixed-point step from the nominal
 * 51.2 V), so P ≈ V × I × η holds on screen.
 */
export const battCurrentFromLoad = (loadKW: number) => {
  const i0 = (loadKW * 1000) / (SYS.battV * SYS.invEff);
  return (loadKW * 1000) / (battVoltageDischarging(i0) * SYS.invEff);
};

export type S1Kind = 'bms' | 'overload' | 'setting';
export interface S1Out {
  /** Discharge-limit setting actually used (clamped to the setting range). */
  lim: number;
  loadKW: number;
  /** Battery current (A). */
  i: number;
  /** Load as a fraction of the inverter rating (1 = 100 %). */
  loadRatio: number;
  fault: Fault<S1Kind> | null;
}

/**
 * s1 protections. The inverter watches its discharge limit all the time and
 * never draws more than it, so when the limit is set BELOW the BMS limit the
 * battery current cannot reach the BMS limit: the inverter stops first (F01).
 * Only a limit at or above the BMS limit lets the BMS trip (B01), and with
 * 100 A that already happens at a normal 6 kW load (about 124 A).
 */
export function evalS1(v: { lim?: number; load?: number }): S1Out {
  const lim = clamp(v.lim ?? 80, SYS.dischargeSetting.min, SYS.dischargeSetting.max);
  const loadKW = v.load ?? 3;
  const i = battCurrentFromLoad(loadKW);
  const loadRatio = loadKW / SYS.invRatedKW;
  const fault = firstFault<S1Kind>([
    i > SYS.bmsMaxA && lim >= SYS.bmsMaxA && { kind: 'bms', delay: DELAY.bms, soft: false },
    loadRatio > 1 && { kind: 'overload', delay: loadRatio > 1.2 ? DELAY.overloadHigh : DELAY.overload, soft: false },
    i > lim && { kind: 'setting', delay: DELAY.setting, soft: false },
  ]);
  return { lim, loadKW, i, loadRatio, fault };
}

/* ---------- s2: PV power limit (clipping) ---------- */

/** PV power available (kW) at a given irradiance (W/m²). */
export const pvAvailableKW = (irr: number) => (SYS.pvArrayKWp * irr) / 1000 * SYS.pvDerate;

const STEPS = 144; // 5-minute steps over the 12 h day
/** Integrate f(hour) over the daylight hours with the midpoint rule (result in unit·h). */
function overDay(f: (hour: number) => number) {
  const dt = SYS.dayHours / STEPS, start = 12 - SYS.dayHours / 2;
  let s = 0;
  for (let k = 0; k < STEPS; k++) s += f(start + (k + 0.5) * dt) * dt;
  return s;
}

/**
 * Exponent of the clear-day shape sin(π·x)^p, chosen once so that a day with
 * 1000 W/m² at noon gives exactly SYS.peakSunHours (5.5 h). p ≈ 2.5.
 */
export const PROFILE_EXP = (() => {
  const shape = (p: number) => overDay((h) => Math.sin(Math.PI * (h - (12 - SYS.dayHours / 2)) / SYS.dayHours) ** p);
  let lo = 0.5, hi = 6;
  for (let n = 0; n < 50; n++) { const mid = (lo + hi) / 2; if (shape(mid) > SYS.peakSunHours) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
})();

/** Irradiance (W/m²) at a clock hour on a clear day whose noon value is gNoon. */
export function irradianceAt(hour: number, gNoon: number) {
  const x = (hour - (12 - SYS.dayHours / 2)) / SYS.dayHours;
  if (x <= 0 || x >= 1) return 0;
  return gNoon * Math.sin(Math.PI * x) ** PROFILE_EXP;
}

/**
 * Peak sun hours of a day whose noon irradiance is gNoon (5.5 h at 1000 W/m²,
 * close to Iraq's ANNUAL average; a clear summer day gives about 7–8 h).
 */
export const dailySunHours = (gNoon: number) => overDay((h) => irradianceAt(h, gNoon)) / 1000;

/** Energy (kWh) the array could give over the day, and the part cut off by the power limit. */
export function dailyClip(limKW: number, gNoon: number) {
  const avail = overDay((h) => pvAvailableKW(irradianceAt(h, gNoon)));
  const lost = overDay((h) => Math.max(0, pvAvailableKW(irradianceAt(h, gNoon)) - limKW));
  return { availKWh: avail, lostKWh: lost };
}

export type S2Kind = 'clip';
export interface S2Out { lim: number; irr: number; avail: number; out: number; lost: number; dayLossKWh: number; dayAvailKWh: number; fault: Fault<S2Kind> | null }

export function evalS2(v: { lim?: number; irr?: number }): S2Out {
  const lim = Math.min(v.lim ?? 6, SYS.pvInverterKW), irr = v.irr ?? 850;
  const avail = pvAvailableKW(irr), out = Math.min(avail, lim), lost = avail - out;
  const day = dailyClip(lim, irr);
  return {
    lim, irr, avail, out, lost, dayLossKWh: day.lostKWh, dayAvailKWh: day.availKWh,
    fault: lost > 0.05 ? { kind: 'clip', delay: DELAY.clip, soft: true } : null,
  };
}

/* ---------- s3: grid (bypass) input current while charging from the grid ---------- */

/** Battery voltage lifted a little by charging. */
export const battVoltageCharging = (i: number) => 52.0 + 0.01 * i;

/** AC grid current needed to push a DC charge current into the battery, at the shown charging voltage. */
export const acChargeCurrent = (chgA: number) => (chgA * battVoltageCharging(chgA)) / (SYS.gridV * SYS.invEff);

export type S3Kind = 'bypass' | 'bmsSetting' | 'chgLimit';
export interface S3Out {
  /** Charge current set by the trainee. */
  chgSet: number;
  /** Charge current that actually flows (the charger stops at its maximum). */
  chg: number;
  load: number;
  /** Grid-side current of the charger. */
  ac: number;
  /** Total grid input current: load + charger. */
  total: number;
  fault: Fault<S3Kind> | null;
}

/**
 * s3 protections. The grid charger gives at most invMaxChgA (80 A), which is
 * below the BMS limit (100 A), so a setting at or above the BMS limit does not
 * trip the BMS here, but it is still wrong (PV + grid charging together could
 * pass it). A setting between the charger maximum and the BMS limit is only
 * capped by the charger.
 */
export function evalS3(v: { chg?: number; load?: number }): S3Out {
  const chgSet = clamp(v.chg ?? 40, SYS.chargeSetting.min, SYS.chargeSetting.max);
  const load = v.load ?? 35;
  const chg = Math.min(chgSet, SYS.invMaxChgA);
  const ac = acChargeCurrent(chg), total = load + ac;
  const fault = firstFault<S3Kind>([
    total > SYS.gridMaxA && { kind: 'bypass', delay: DELAY.bypass, soft: false },
    chgSet >= SYS.bmsMaxA && { kind: 'bmsSetting', delay: DELAY.clip, soft: true },
    chgSet > SYS.invMaxChgA && { kind: 'chgLimit', delay: DELAY.clip, soft: true },
  ]);
  return { chgSet, chg, load, ac, total, fault };
}

/* ---------- s4 / s5: grid frequency and voltage protection ---------- */

export interface LevelOut { lvl: number; delay: number | null }

/**
 * Frequency protection levels (Hz) on the hybrid inverter's AC input:
 * 49–51 normal; three stages, faster the further out. These are example
 * limits for a GRID input; for a generator input the window is usually set
 * wider, because generator frequency drifts more.
 */
export function freqProtection(f: number): LevelOut {
  if (f < 46 || f > 53) return { lvl: 3, delay: 0.1 };
  if (f < 47.5 || f > 52) return { lvl: 2, delay: 0.5 };
  if (f < 49 || f > 51) return { lvl: 1, delay: 2 };
  return { lvl: 0, delay: null };
}

/** Voltage protection levels (V): 195–253 normal (about −15 % / +10 % of 230 V); two stages. */
export function voltProtection(u: number): LevelOut {
  if (u < 180 || u > 265) return { lvl: 2, delay: 0.2 };
  if (u < 195 || u > 253) return { lvl: 1, delay: 2 };
  return { lvl: 0, delay: null };
}

/** Normal bands, for the limit marks on the meters. */
export const FREQ_BAND: [number, number] = [49, 51];
export const VOLT_BAND: [number, number] = [195, 253];

function clamp(x: number, lo: number, hi: number) { return Math.min(hi, Math.max(lo, x)); }
