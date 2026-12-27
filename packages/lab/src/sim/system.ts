/**
 * Ratings of the training system used by the inverter-settings scenarios.
 * Every number here is a TRAINING EXAMPLE (plausible for this class of
 * equipment), not the datasheet of any real product.
 *
 * - Hybrid inverter: 6 kW rated output, 50 A max grid (bypass) input,
 *   battery port up to about 135 A, and a grid charger that gives at most
 *   80 A to the battery (about 4.2 kW; the charger is smaller than the port).
 * - Battery: LiFePO4 16S, 51.2 V nominal, 200 Ah; its BMS allows 100 A at
 *   most (0.5C). A full 6 kW load draws about 124 A, so an inverter limit left
 *   at or above 100 A lets the BMS trip at a normal load (the B01 lesson).
 *   The recommended inverter limits sit below the BMS limit (e.g. 90 A).
 * - PV scenario (s2): 10 kWp array on a 12 kW inverter.
 * - Peak sun hours: 5.5 kWh/m²/day, a rounded annual average for central
 *   and southern Iraq (global horizontal irradiation is roughly
 *   5–6 kWh/m²/day across most of the country). Used for the s2 daily loss.
 */
export const SYS = {
  battV: 51.2,
  /** Inverter efficiency between the battery and the AC side. */
  invEff: 0.94,
  invRatedKW: 6,
  gridV: 230,
  gridMaxA: 50,
  /** Max battery charge current the inverter's charger gives from the grid (below the BMS limit). */
  invMaxChgA: 80,
  /** Battery management system hard limit (charge and discharge): the last protection. */
  bmsMaxA: 100,
  /** Max battery current of the inverter's battery port (label rating). */
  invPortA: 135,
  /** Recommended inverter discharge / charge limit: below the BMS limit. */
  recommendedLimA: 90,
  /**
   * Range of the inverter's discharge-limit setting (A): up to the battery-port
   * rating, so a trainee can (wrongly) set it at or above the BMS limit and see B01.
   */
  dischargeSetting: { min: 20, max: 135 },
  /** Range of the grid-charge setting (A): up to the battery-port rating printed on the inverter label. */
  chargeSetting: { min: 0, max: 135 },
  /** Load slider (kW): goes past the 6 kW rating so the overload can be shown. */
  loadKW: { min: 0.5, max: 8 },
  pvArrayKWp: 10,
  /**
   * Losses between the array's STC rating and the inverter input on an Iraqi
   * summer day: mainly heat (STC is 25 °C CELL temperature; in summer the
   * cells reach about 65–70 °C, at about −0.35 %/°C that alone is ≈ 14 %),
   * plus dust, wiring and mismatch. Typical performance ratio 0.75–0.8.
   */
  pvDerate: 0.8,
  pvInverterKW: 12,
  peakSunHours: 5.5,
  /** Hours of daylight in the simple daily profile (06:00–18:00). */
  dayHours: 12,
} as const;

/**
 * Protection delays in seconds. Shortened for training so the trainee sees
 * the result within a few seconds; real devices differ by model.
 */
export const DELAY = {
  /**
   * BMS over-current: the battery's own protection, set fastest in this lab.
   * Real BMS delays vary by model (seconds at the first level, far less for a
   * short circuit); read them in the maker's datasheet.
   */
  bms: 1,
  /**
   * Inverter overload: 100–120 % of rating is tolerated for a while (real
   * units: tens of seconds; shortened here), above 120 % it trips fast.
   */
  overload: 10,
  overloadHigh: 1.5,
  /** Inverter discharge-limit setting exceeded (F01). */
  setting: 3,
  /** Grid input (bypass) current exceeded (F03). */
  bypass: 2,
  /** Soft limits (power or charge clipping): no trip, only a notice. */
  clip: 2,
} as const;
