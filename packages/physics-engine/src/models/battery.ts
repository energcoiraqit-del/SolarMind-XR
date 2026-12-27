import type { BatteryInitialState, BatterySpec, FaultCode } from '../types';
import { clamp, interpolate } from '../math';

/**
 * LiFePO4 pack model with a cell-level BMS.
 *
 * Electrical: each series cell has its own capacity, internal resistance and
 * state of charge, so an aged or imbalanced cell behaves differently from its
 * neighbours. Terminal cell voltage = OCV(SOC) + I * R(T), with I positive
 * while charging.
 *
 * Thermal: one lumped thermal mass for the pack,
 *   C dT/dt = I^2 * R_total - (T - T_ambient) / R_th
 *
 * BMS: charge and discharge enable flags driven by cell voltage, cell voltage
 * differential, temperature and current, each with recovery hysteresis, plus a
 * temperature-derated charge current limit (CCL) that an inverter can follow
 * when BMS communication is enabled.
 */

interface Cell {
  soc: number; // 0..1
  capacityAh: number;
  resistanceOhm: number;
  voltageV: number;
}

export interface BmsState {
  chargeEnabled: boolean;
  dischargeEnabled: boolean;
  chargeCurrentLimitA: number;
  alarms: Set<FaultCode>;
  /** Protection latches, each with the simulation time at which it may recover. */
  latches: Map<FaultCode, number>;
}

/** Charge-blocking protections. */
const CHARGE_BLOCKERS: FaultCode[] = [
  'BMS_CELL_DIFF_CUTOFF',
  'BMS_CHARGE_OVER_TEMP',
  'BMS_CHARGE_UNDER_TEMP',
  'BMS_CELL_OVERVOLTAGE',
  'BMS_OVERCURRENT',
];

/** Discharge-blocking protections. */
const DISCHARGE_BLOCKERS: FaultCode[] = ['BMS_CELL_UNDERVOLTAGE', 'BMS_DISCHARGE_OVER_TEMP', 'BMS_OVERCURRENT'];

export class LiFePO4Pack {
  readonly cells: Cell[];
  temperatureC: number;
  currentA = 0;
  readonly bms: BmsState;
  private readonly ocvPoints: { x: number; y: number }[];
  private readonly deratingPoints: { x: number; y: number }[];

  constructor(
    readonly spec: BatterySpec,
    initial: BatteryInitialState,
  ) {
    this.ocvPoints = spec.ocvCurve.map((p) => ({ x: p.socPct / 100, y: p.voltageV }));
    this.deratingPoints = spec.bms.chargeDeratingCurve.map((p) => ({ x: p.tempC, y: p.factor }));
    const profile = initial.cellProfile ?? {};
    this.cells = Array.from({ length: spec.cellsInSeries }, (_, i) => {
      const soc = clamp((initial.socPct + (profile.socOffsetsPct?.[i] ?? 0)) / 100, 0, 1);
      return {
        soc,
        capacityAh: spec.cellCapacityAh * (profile.capacityFactors?.[i] ?? 1),
        resistanceOhm: spec.cellInternalResistanceOhm * (profile.resistanceFactors?.[i] ?? 1),
        voltageV: 0,
      };
    });
    this.temperatureC = initial.temperatureC;
    this.bms = {
      chargeEnabled: true,
      dischargeEnabled: true,
      chargeCurrentLimitA: spec.bms.maxChargeCurrentA,
      alarms: new Set(),
      latches: new Map(),
    };
    for (const cell of this.cells) cell.voltageV = this.ocv(cell.soc);
    this.evaluateBms(0);
  }

  ocv(soc: number): number {
    return interpolate(this.ocvPoints, clamp(soc, 0, 1));
  }

  /** Resistance rises when cold (LiFePO4 conductivity drops at low temperature). */
  private temperatureResistanceFactor(): number {
    return 1 + 0.02 * Math.max(0, 25 - this.temperatureC);
  }

  get socPct(): number {
    const total = this.cells.reduce((sum, c) => sum + c.soc * c.capacityAh, 0);
    const capacity = this.cells.reduce((sum, c) => sum + c.capacityAh, 0);
    return (total / capacity) * 100;
  }

  get packVoltageV(): number {
    return this.cells.reduce((sum, c) => sum + c.voltageV, 0) + this.currentA * this.spec.interconnectResistanceOhm;
  }

  /** Resting (open-circuit) pack voltage, used by the inverter to convert power to current. */
  get openCircuitVoltageV(): number {
    return this.cells.reduce((sum, c) => sum + this.ocv(c.soc), 0);
  }

  get cellMinV(): number {
    return Math.min(...this.cells.map((c) => c.voltageV));
  }

  get cellMaxV(): number {
    return Math.max(...this.cells.map((c) => c.voltageV));
  }

  get cellDeltaV(): number {
    return this.cellMaxV - this.cellMinV;
  }

  /** Index of the cell whose voltage deviates most from the pack median direction of current. */
  get weakestCellIndex(): number {
    const voltages = this.cells.map((c) => c.voltageV);
    const target = this.currentA >= 0 ? Math.max(...voltages) : Math.min(...voltages);
    return voltages.indexOf(target);
  }

  get totalResistanceOhm(): number {
    const factor = this.temperatureResistanceFactor();
    return this.cells.reduce((sum, c) => sum + c.resistanceOhm * factor, 0) + this.spec.interconnectResistanceOhm;
  }

  /**
   * Advances the pack by dt seconds with the given current (A, positive = charging).
   * The caller is responsible for respecting the BMS enable flags; this method
   * applies whatever current it is given and then re-evaluates the BMS.
   */
  step(currentA: number, ambientC: number, timeS: number, dtS: number): void {
    this.currentA = currentA;
    const rFactor = this.temperatureResistanceFactor();

    for (const cell of this.cells) {
      cell.soc = clamp(cell.soc + (currentA * dtS) / 3600 / cell.capacityAh, 0, 1);
      cell.voltageV = this.ocv(cell.soc) + currentA * cell.resistanceOhm * rFactor;
    }

    const { heatCapacityJPerK, thermalResistanceKPerW } = this.spec.thermal;
    const heatW = currentA * currentA * this.totalResistanceOhm;
    const coolingW = (this.temperatureC - ambientC) / thermalResistanceKPerW;
    this.temperatureC += ((heatW - coolingW) / heatCapacityJPerK) * dtS;

    this.evaluateBms(timeS);
  }

  private latch(code: FaultCode, recoverAtS: number): void {
    if (!this.bms.latches.has(code)) this.bms.latches.set(code, recoverAtS);
  }

  private evaluateBms(timeS: number): void {
    const b = this.spec.bms;
    const { latches, alarms } = this.bms;
    const charging = this.currentA > 1;
    const delta = this.cellDeltaV;
    const maxCell = this.cellMaxV;
    const minCell = this.cellMinV;
    const t = this.temperatureC;

    // --- Raise protections -------------------------------------------------
    if (maxCell >= b.cellOvervoltageV) this.latch('BMS_CELL_OVERVOLTAGE', timeS);
    if (minCell <= b.cellUndervoltageV) this.latch('BMS_CELL_UNDERVOLTAGE', timeS);
    if (charging && delta >= b.cellDiffCutoffV) this.latch('BMS_CELL_DIFF_CUTOFF', timeS + b.cellDiffLockoutS);
    if (t >= b.chargeTempMaxC) this.latch('BMS_CHARGE_OVER_TEMP', timeS);
    if (t < b.chargeTempMinC) this.latch('BMS_CHARGE_UNDER_TEMP', timeS);
    if (t >= b.dischargeTempMaxC) this.latch('BMS_DISCHARGE_OVER_TEMP', timeS);
    if (this.currentA > b.overcurrentChargeA || -this.currentA > b.overcurrentDischargeA) {
      this.latch('BMS_OVERCURRENT', timeS + b.overcurrentLockoutS);
    }

    // --- Recover protections (hysteresis + minimum lockout) ----------------
    for (const [code, recoverAtS] of latches) {
      if (timeS < recoverAtS) continue;
      const recovered =
        (code === 'BMS_CELL_OVERVOLTAGE' && maxCell <= b.cellOvervoltageRecoverV) ||
        (code === 'BMS_CELL_UNDERVOLTAGE' && minCell >= b.cellUndervoltageRecoverV) ||
        (code === 'BMS_CELL_DIFF_CUTOFF' && delta <= b.cellDiffRecoverV) ||
        (code === 'BMS_CHARGE_OVER_TEMP' && t <= b.overTempRecoverC) ||
        (code === 'BMS_CHARGE_UNDER_TEMP' && t >= b.chargeTempMinC + 3) ||
        (code === 'BMS_DISCHARGE_OVER_TEMP' && t <= b.overTempRecoverC) ||
        code === 'BMS_OVERCURRENT';
      if (recovered) latches.delete(code);
    }

    // --- Alarms (informational, do not block) ------------------------------
    alarms.clear();
    if (delta >= b.cellDiffAlarmV) alarms.add('BMS_CELL_DIFF_HIGH');
    if (t >= b.highTempAlarmC) alarms.add('BMS_HIGH_TEMPERATURE');
    for (const code of latches.keys()) alarms.add(code);

    this.bms.chargeEnabled = !CHARGE_BLOCKERS.some((code) => latches.has(code));
    this.bms.dischargeEnabled = !DISCHARGE_BLOCKERS.some((code) => latches.has(code));

    // --- Charge current limit (sent to the inverter over CAN/RS485) --------
    let ccl = b.maxChargeCurrentA * interpolate(this.deratingPoints, t);
    if (maxCell >= b.chargeTaperStartCellV) ccl = Math.min(ccl, b.chargeTaperCurrentA);
    this.bms.chargeCurrentLimitA = this.bms.chargeEnabled ? Math.max(0, ccl) : 0;
  }
}
