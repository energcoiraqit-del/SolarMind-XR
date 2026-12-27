import type {
  AcSource,
  ActiveFault,
  ComponentCatalog,
  EnvironmentState,
  FaultCode,
  InstallationConfig,
  InverterMode,
  InverterSettings,
  SafetyAuditReport,
  SimulationEvent,
  SimulationTelemetryState,
  SolverConfig,
} from './types';
import { computePv, stringVoc, type PvOutput } from './models/pv';
import { LiFePO4Pack } from './models/battery';
import { GeneratorModel } from './models/generator';
import { ThermalBreaker } from './models/breaker';
import { auditInstallation } from './safety-audit';
import { FAULT_CATALOG } from './faults';
import { clamp, round } from './math';

/** Power flows computed by the dispatcher for one tick. Battery power is DC (positive = charging). */
interface Dispatch {
  source: AcSource;
  pvHarvestDcW: number;
  pvCurtailedDcW: number;
  batteryDcW: number;
  /** Power drawn from the AC source (W). Negative means export. */
  sourceAcW: number;
  acChargeAcW: number;
  loadServed: boolean;
  overload: boolean;
}

export interface SurgeResult {
  damaged: boolean;
  reason: 'no-spd' | 'spd-underrated' | 'spd-not-earthed' | 'absorbed-by-spd';
}

const MAX_EVENTS = 50;

/**
 * Real-time solver for a hybrid solar microgrid: PV array, hybrid inverter,
 * LiFePO4 battery with BMS, critical and smart loads, an unstable national
 * grid and an amperage-limited neighbourhood generator.
 *
 * Call `step(dt)` at a fixed interval; each call returns a JSON-serialisable
 * `SimulationTelemetryState` snapshot for the 3D client and the tutor.
 * Faults are not scripted: they emerge from the physics (current limits,
 * thermal integrators, cell voltages, temperatures) and the safety audit.
 */
export class HybridMicrogridSolver {
  readonly catalog: ComponentCatalog;
  private settingsState: InverterSettings;
  private installationState: InstallationConfig;
  private environmentState: EnvironmentState;
  readonly pack: LiFePO4Pack;
  readonly generator: GeneratorModel;
  readonly batteryBreaker: ThermalBreaker;

  private timeS = 0;
  private tick = 0;
  private inverterDamaged = false;
  private generatorReversePowerLatched = false;
  private readonly faults = new Map<FaultCode, ActiveFault>();
  private readonly events: SimulationEvent[] = [];
  private metrics = { pvEnergyKwh: 0, generatorEnergyKwh: 0, gridEnergyKwh: 0, co2AvoidedKg: 0 };
  private lastPv: PvOutput = { cellTemperatureC: 0, dcPowerW: 0, stringVmpV: 0, stringVocV: 0 };
  private lastDispatch: Dispatch = {
    source: 'none',
    pvHarvestDcW: 0,
    pvCurtailedDcW: 0,
    batteryDcW: 0,
    sourceAcW: 0,
    acChargeAcW: 0,
    loadServed: true,
    overload: false,
  };
  private lastLoadW = 0;
  private lastSmartShed = false;
  private lastPvAvailableW = 0;
  private lastWithinMppt = false;
  private lastGenRejected = false;
  private lastAudit: SafetyAuditReport;
  private lastSnapshot: SimulationTelemetryState;

  constructor(config: SolverConfig) {
    this.catalog = config.catalog;
    const { inverter, generator, battery } = config.catalog;

    this.settingsState = { ...inverter.defaultSettings, ...config.settings };
    this.installationState = {
      dcSpdInstalled: true,
      dcSpdUcpvV: 600,
      dcIsolatorInstalled: true,
      batteryBreakerRatingA: 250,
      batteryCableAmpacityA: 280,
      frameEarthingConnected: true,
      atsInterlockInstalled: true,
      generatorBreakerLimitA: generator.breaker.defaultLimitA,
      minSiteTemperatureC: -5,
      ...config.installation,
    };
    this.environmentState = {
      irradianceWm2: 800,
      ambientC: 30,
      gridAvailable: true,
      gridVoltageV: 220,
      generatorRunning: false,
      criticalLoadW: 800,
      smartLoadW: 400,
      ...config.environment,
    };

    this.pack = new LiFePO4Pack(battery, {
      socPct: config.battery?.socPct ?? 60,
      temperatureC: config.battery?.temperatureC ?? this.environmentState.ambientC,
      ...(config.battery?.cellProfile ? { cellProfile: config.battery.cellProfile } : {}),
    });
    this.generator = new GeneratorModel(generator, this.installationState.generatorBreakerLimitA);
    this.batteryBreaker = new ThermalBreaker({
      ratingA: this.installationState.batteryBreakerRatingA,
      tripConstantS: 60,
      coolingConstantS: 300,
      pickupMultiple: 1.05,
    });

    this.lastAudit = this.runAudit();
    this.updateFaults(false);
    this.lastSnapshot = this.buildSnapshot();
  }

  // -------------------------------------------------------------------------
  // Trainee controls
  // -------------------------------------------------------------------------

  get settings(): Readonly<InverterSettings> {
    return this.settingsState;
  }

  get installation(): Readonly<InstallationConfig> {
    return this.installationState;
  }

  get environment(): Readonly<EnvironmentState> {
    return this.environmentState;
  }

  updateSettings(patch: Partial<InverterSettings>): void {
    this.settingsState = { ...this.settingsState, ...patch };
    this.refresh();
  }

  updateInstallation(patch: Partial<InstallationConfig>): void {
    const next = { ...this.installationState, ...patch };
    const { minLimitA, maxLimitA } = this.catalog.generator.breaker;
    next.generatorBreakerLimitA = clamp(next.generatorBreakerLimitA, minLimitA, maxLimitA);
    this.installationState = next;
    this.refresh();
  }

  updateEnvironment(patch: Partial<EnvironmentState>): void {
    this.environmentState = { ...this.environmentState, ...patch };
    this.refresh();
  }

  /** Manually resets the generator subscriber breaker (as the trainee would at the panel). */
  resetGeneratorBreaker(): void {
    this.generator.breaker.reset();
    this.generator.voltageV = this.catalog.generator.nominalVoltageV;
    this.generatorReversePowerLatched = false;
    this.refresh();
  }

  resetBatteryBreaker(): void {
    this.batteryBreaker.reset();
    this.refresh();
  }

  /** Replaces the damaged inverter PV input stage (used after fixing the root cause). */
  repairInverter(): void {
    this.inverterDamaged = false;
    this.refresh();
  }

  /**
   * Simulates an induced lightning surge on the PV DC cables. The SPD only
   * protects if it is installed, rated above worst-case Voc, and earthed.
   */
  injectSurge(): SurgeResult {
    const inst = this.installationState;
    const maxVoc = stringVoc(this.catalog.pvArray, inst.minSiteTemperatureC);
    let result: SurgeResult;
    if (!inst.dcSpdInstalled) result = { damaged: true, reason: 'no-spd' };
    else if (inst.dcSpdUcpvV < maxVoc) result = { damaged: true, reason: 'spd-underrated' };
    else if (!inst.frameEarthingConnected) result = { damaged: true, reason: 'spd-not-earthed' };
    else result = { damaged: false, reason: 'absorbed-by-spd' };
    if (result.damaged) this.inverterDamaged = true;
    this.refresh();
    return result;
  }

  /** Latest snapshot without advancing time. */
  snapshot(): SimulationTelemetryState {
    return this.lastSnapshot;
  }

  // -------------------------------------------------------------------------
  // Simulation
  // -------------------------------------------------------------------------

  /** Advances the simulation by dtS seconds and returns the new telemetry snapshot. */
  step(dtS = 1): SimulationTelemetryState {
    if (!(dtS > 0)) throw new Error('step: dtS must be positive');
    this.timeS += dtS;
    this.tick += 1;

    const { inverter: inv, pvArray, generator: genSpec } = this.catalog;
    const env = this.environmentState;
    const s = this.settingsState;
    const inst = this.installationState;

    this.generator.breakerLimitA = inst.generatorBreakerLimitA;
    this.batteryBreaker.params.ratingA = inst.batteryBreakerRatingA;

    // --- PV ---------------------------------------------------------------
    const pv = computePv(pvArray, env.irradianceWm2, env.ambientC);
    const pvOvervoltage = pv.stringVocV > inv.pv.maxDcInputV;
    const withinMppt = pv.stringVmpV >= inv.pv.mpptMinV && pv.stringVmpV <= inv.pv.mpptMaxV;
    const pvAvailableW =
      this.inverterDamaged || pvOvervoltage || !withinMppt ? 0 : Math.min(pv.dcPowerW, inv.pv.maxInputPowerW);

    // --- AC source selection ---------------------------------------------
    const window = inv.ac.inputWindowV[s.acInputRange];
    const gridAccepted = env.gridAvailable && env.gridVoltageV >= window.minV && env.gridVoltageV <= window.maxV;
    const generatorAvailable = env.generatorRunning && !this.generator.breaker.tripped;
    let source: AcSource = gridAccepted ? 'grid' : generatorAvailable ? 'generator' : 'none';

    // --- Loads ------------------------------------------------------------
    const smartShed = source === 'none' && this.pack.socPct < s.smartLoadShedSocPct;
    const loadW = env.criticalLoadW + (smartShed ? 0 : env.smartLoadW) + inv.selfConsumptionW;

    // --- Dispatch ---------------------------------------------------------
    let dispatch = this.dispatch(source, pvAvailableW, loadW);
    let genRejected = false;
    if (source === 'generator' && dispatch.sourceAcW > 0) {
      // The inverter drops the generator if its terminal voltage would fall outside the acceptance window.
      const r = genSpec.sourceResistanceOhm;
      const disc = genSpec.nominalVoltageV ** 2 - 4 * r * dispatch.sourceAcW;
      if (disc >= 0) {
        const expectedV = genSpec.nominalVoltageV - ((genSpec.nominalVoltageV - Math.sqrt(disc)) / (2 * r)) * r;
        if (expectedV < window.minV) {
          genRejected = true;
          source = 'none';
          dispatch = this.dispatch(source, pvAvailableW, loadW);
        }
      }
    }

    // --- Generator --------------------------------------------------------
    const genResult = this.generator.step(source === 'generator' ? dispatch.sourceAcW : 0, env.generatorRunning, dtS);
    if (genResult.reversePower) this.generatorReversePowerLatched = true;
    if (genResult.trippedThisStep) {
      // The inverter's UPS transfer (a few ms) moves the house to battery within the same tick.
      source = 'none';
      dispatch = this.dispatch(source, pvAvailableW, loadW);
    }

    // --- Battery ----------------------------------------------------------
    const vBat = Math.max(this.pack.openCircuitVoltageV, 1);
    let batteryCurrentA = this.batteryBreaker.tripped ? 0 : dispatch.batteryDcW / vBat;
    if (!this.batteryBreaker.tripped && this.batteryBreaker.update(batteryCurrentA, dtS)) {
      // Battery disconnected this tick: re-dispatch without it.
      dispatch = this.dispatch(source, pvAvailableW, loadW);
      batteryCurrentA = 0;
    }
    this.pack.step(batteryCurrentA, env.ambientC, this.timeS, dtS);

    // --- Energy metrics ---------------------------------------------------
    const hours = dtS / 3600;
    this.metrics.pvEnergyKwh += (dispatch.pvHarvestDcW * hours) / 1000;
    if (source === 'generator' && genResult.deliveredPowerW > 0) {
      this.metrics.generatorEnergyKwh += (genResult.deliveredPowerW * hours) / 1000;
    }
    if (source === 'grid' && dispatch.sourceAcW > 0) this.metrics.gridEnergyKwh += (dispatch.sourceAcW * hours) / 1000;
    this.metrics.co2AvoidedKg = this.metrics.pvEnergyKwh * genSpec.emissionFactorKgCo2PerKwh;

    this.lastPv = pv;
    this.lastPvAvailableW = pvAvailableW;
    this.lastWithinMppt = withinMppt;
    this.lastDispatch = dispatch;
    this.lastLoadW = loadW;
    this.lastSmartShed = smartShed;
    this.lastGenRejected = genRejected;
    this.lastAudit = this.runAudit();
    this.updateFaults(pvOvervoltage);
    this.lastSnapshot = this.buildSnapshot();
    return this.lastSnapshot;
  }

  /** Runs `seconds` of simulation in fixed steps and returns the final snapshot. */
  run(seconds: number, dtS = 1): SimulationTelemetryState {
    let snapshot = this.lastSnapshot;
    for (let t = 0; t < seconds; t += dtS) snapshot = this.step(dtS);
    return snapshot;
  }

  // -------------------------------------------------------------------------
  // Internals
  // -------------------------------------------------------------------------

  /**
   * Hybrid inverter energy management for one tick. Priority: PV feeds loads
   * first, then charges the battery; the AC source covers the remaining load
   * plus AC charging; on battery only, the battery covers the deficit.
   */
  private dispatch(source: AcSource, pvAvailableW: number, loadW: number): Dispatch {
    const { inverter: inv } = this.catalog;
    const s = this.settingsState;
    const pvEff = inv.pv.efficiency;
    const chEff = inv.battery.chargeEfficiency;
    const disEff = inv.battery.dischargeEfficiency;

    const pack = this.pack;
    const batteryConnected = !this.batteryBreaker.tripped;
    const vBat = Math.max(pack.openCircuitVoltageV, 1);

    let chargeLimitA = Math.min(s.maxChargeCurrentA, inv.battery.maxChargeCurrentA);
    if (s.batteryCommMode === 'bms-can') chargeLimitA = Math.min(chargeLimitA, pack.bms.chargeCurrentLimitA);
    if (!pack.bms.chargeEnabled || !batteryConnected) chargeLimitA = 0;
    let dischargeLimitA = inv.battery.maxDischargeCurrentA;
    if (!pack.bms.dischargeEnabled || !batteryConnected || pack.socPct <= s.lowBatteryCutoffSocPct) {
      dischargeLimitA = 0;
    }
    const maxChargeDcW = Math.max(0, chargeLimitA) * vBat;
    const maxDischargeDcW = dischargeLimitA * vBat;

    const pvToLoadAc = Math.min(pvAvailableW * pvEff, loadW);
    let pvUsedDc = pvToLoadAc / pvEff;
    const remainingLoadAc = loadW - pvToLoadAc;

    if (source !== 'none') {
      const pvChargeDc = Math.min((pvAvailableW - pvUsedDc) * pvEff, maxChargeDcW);
      pvUsedDc += pvChargeDc / pvEff;

      let acChargeDc = clamp(Math.min(s.acChargeCurrentA * vBat, maxChargeDcW - pvChargeDc), 0, Infinity);
      let acChargeAc = acChargeDc / chEff;
      let batteryDc = pvChargeDc + acChargeDc;
      let sourceAc = remainingLoadAc + acChargeAc;

      // Generator peak shaving: reduce AC charging first, then let the battery assist the load.
      if (source === 'generator' && s.generatorInputLimitA !== null) {
        const limitW = s.generatorInputLimitA * this.generator.voltageAtCurrent(s.generatorInputLimitA);
        if (sourceAc > limitW) {
          const reduceAc = Math.min(acChargeAc, sourceAc - limitW);
          acChargeAc -= reduceAc;
          acChargeDc = acChargeAc * chEff;
          batteryDc = pvChargeDc + acChargeDc;
          sourceAc -= reduceAc;
          if (sourceAc > limitW) {
            const assistDc = (sourceAc - limitW) / disEff;
            const headroomDc = batteryDc + maxDischargeDcW;
            const usedDc = Math.min(assistDc, headroomDc);
            batteryDc -= usedDc;
            sourceAc -= usedDc * disEff;
          }
        }
      }

      // Any PV left over is exported (if allowed) or curtailed.
      const leftoverDc = pvAvailableW - pvUsedDc;
      let curtailedDc = 0;
      if (leftoverDc > 1) {
        const exportAllowed =
          (source === 'grid' && s.gridExportAllowed) || (source === 'generator' && !s.generatorExportBlocked);
        if (exportAllowed) {
          sourceAc -= leftoverDc * pvEff;
          pvUsedDc += leftoverDc;
        } else {
          curtailedDc = leftoverDc;
        }
      }

      return {
        source,
        pvHarvestDcW: pvUsedDc,
        pvCurtailedDcW: curtailedDc,
        batteryDcW: batteryDc,
        sourceAcW: sourceAc,
        acChargeAcW: acChargeAc,
        loadServed: true,
        overload: false,
      };
    }

    // --- Off-grid: battery and PV only ---
    const overload = loadW > inv.ac.ratedPowerW;
    const deficitDc = remainingLoadAc / disEff;
    if (!overload && deficitDc <= maxDischargeDcW) {
      let batteryDc = -deficitDc;
      let curtailedDc = 0;
      if (deficitDc <= 0) {
        const pvChargeDc = Math.min((pvAvailableW - pvUsedDc) * pvEff, maxChargeDcW);
        pvUsedDc += pvChargeDc / pvEff;
        batteryDc = pvChargeDc;
        curtailedDc = Math.max(0, pvAvailableW - pvUsedDc);
      }
      return {
        source,
        pvHarvestDcW: pvUsedDc,
        pvCurtailedDcW: curtailedDc,
        batteryDcW: batteryDc,
        sourceAcW: 0,
        acChargeAcW: 0,
        loadServed: true,
        overload: false,
      };
    }

    // Output off (overload, or not enough battery + PV): PV can still charge the battery.
    const pvChargeDc = Math.min(pvAvailableW * pvEff, maxChargeDcW);
    return {
      source,
      pvHarvestDcW: pvChargeDc / pvEff,
      pvCurtailedDcW: Math.max(0, pvAvailableW - pvChargeDc / pvEff),
      batteryDcW: pvChargeDc,
      sourceAcW: 0,
      acChargeAcW: 0,
      loadServed: false,
      overload,
    };
  }

  private runAudit(): SafetyAuditReport {
    return auditInstallation(this.catalog, this.installationState, this.settingsState, this.environmentState);
  }

  /** Recomputes audit, faults and snapshot after a control change, without advancing time. */
  private refresh(): void {
    this.lastAudit = this.runAudit();
    this.updateFaults(this.lastPv.stringVocV > this.catalog.inverter.pv.maxDcInputV);
    this.lastSnapshot = this.buildSnapshot();
  }

  private updateFaults(pvOvervoltage: boolean): void {
    const active = new Set<FaultCode>();
    const genSpec = this.catalog.generator;
    const d = this.lastDispatch;

    if (d.source === 'generator' && this.generator.voltageV > 0) {
      if (this.generator.voltageV < genSpec.nominalVoltageV * (1 - genSpec.voltageSagWarningPct / 100)) {
        active.add('GEN_VOLTAGE_SAG');
      }
      if (this.generator.currentA > this.generator.breakerLimitA * genSpec.breaker.pickupMultiple) {
        active.add('GEN_OVERLOAD');
      }
    }
    if (this.generator.breaker.tripped && this.environmentState.generatorRunning) active.add('GEN_BREAKER_TRIPPED');
    if (this.generatorReversePowerLatched) active.add('GEN_REVERSE_POWER');
    if (this.lastGenRejected) active.add('GEN_REJECTED_VOLTAGE');

    for (const alarm of this.pack.bms.alarms) active.add(alarm);
    if (this.batteryBreaker.tripped) active.add('BATTERY_BREAKER_TRIPPED');
    if (d.overload) active.add('INVERTER_OVERLOAD');
    if (this.inverterDamaged) active.add('INVERTER_SURGE_DAMAGE');
    if (pvOvervoltage) active.add('PV_OVERVOLTAGE');
    if (!d.loadServed) active.add('LOAD_UNSERVED');
    if (!this.lastAudit.passed) active.add('IEC_AUDIT_FAILED');

    for (const code of active) {
      if (!this.faults.has(code)) {
        const info = FAULT_CATALOG[code];
        this.faults.set(code, {
          code,
          severity: info.severity,
          iecRuleIds: info.iecRuleIds,
          sinceS: this.timeS,
        });
        this.pushEvent({ timeS: this.timeS, code, kind: 'raised' });
      }
    }
    for (const code of [...this.faults.keys()]) {
      if (!active.has(code)) {
        this.faults.delete(code);
        this.pushEvent({ timeS: this.timeS, code, kind: 'cleared' });
      }
    }

    // The audit fault carries the IDs of the rules that actually failed.
    const auditFault = this.faults.get('IEC_AUDIT_FAILED');
    if (auditFault) {
      auditFault.iecRuleIds = this.lastAudit.results.filter((r) => r.status === 'fail').map((r) => r.ruleId);
    }
  }

  private pushEvent(event: SimulationEvent): void {
    this.events.push(event);
    if (this.events.length > MAX_EVENTS) this.events.shift();
  }

  private buildSnapshot(): SimulationTelemetryState {
    const pack = this.pack;
    const gen = this.generator;
    const d = this.lastDispatch;
    const env = this.environmentState;
    const inv = this.catalog.inverter;

    const loadServed = d.loadServed;
    const mode: InverterMode = !loadServed
      ? 'output-off'
      : d.source === 'grid'
        ? 'grid'
        : d.source === 'generator'
          ? 'generator'
          : 'off-grid';
    const acOutputVoltageV =
      mode === 'grid'
        ? env.gridVoltageV
        : mode === 'generator'
          ? gen.voltageV
          : mode === 'off-grid'
            ? inv.ac.nominalVoltageV
            : 0;

    const genConnected = d.source === 'generator' && gen.voltageV > 0;
    const genPowerW = genConnected ? gen.currentA * gen.voltageV : 0;
    const window = inv.ac.inputWindowV[this.settingsState.acInputRange];
    const gridAccepted = env.gridAvailable && env.gridVoltageV >= window.minV && env.gridVoltageV <= window.maxV;
    const vPack = pack.packVoltageV;

    return {
      schemaVersion: 1,
      timeS: round(this.timeS, 2),
      tick: this.tick,
      environment: { ...env },
      settings: { ...this.settingsState },
      installation: { ...this.installationState },
      pv: {
        irradianceWm2: env.irradianceWm2,
        cellTemperatureC: round(this.lastPv.cellTemperatureC, 1),
        availableDcPowerW: round(this.lastPvAvailableW, 0),
        harvestedDcPowerW: round(d.pvHarvestDcW, 0),
        curtailedDcPowerW: round(d.pvCurtailedDcW, 0),
        stringVmpV: round(this.lastPv.stringVmpV, 1),
        stringVocV: round(this.lastPv.stringVocV, 1),
        withinMpptWindow: this.lastWithinMppt,
      },
      battery: {
        socPct: round(pack.socPct, 2),
        packVoltageV: round(vPack, 2),
        currentA: round(pack.currentA, 2),
        powerW: round(pack.currentA * vPack, 0),
        temperatureC: round(pack.temperatureC, 2),
        cellVoltagesV: pack.cells.map((c) => round(c.voltageV, 4)),
        cellMinV: round(pack.cellMinV, 4),
        cellMaxV: round(pack.cellMaxV, 4),
        cellDeltaMv: round(pack.cellDeltaV * 1000, 1),
        weakestCellIndex: pack.weakestCellIndex,
        breakerTripped: this.batteryBreaker.tripped,
        breakerHeatPct: round(this.batteryBreaker.heat * 100, 1),
        bms: {
          chargeEnabled: pack.bms.chargeEnabled,
          dischargeEnabled: pack.bms.dischargeEnabled,
          chargeCurrentLimitA: round(pack.bms.chargeCurrentLimitA, 1),
          alarms: [...pack.bms.alarms],
        },
      },
      inverter: {
        mode,
        acSource: d.source,
        acOutputVoltageV: round(acOutputVoltageV, 1),
        loadPowerW: round(loadServed ? this.lastLoadW : 0, 0),
        acChargePowerW: round(d.acChargeAcW, 0),
        damaged: this.inverterDamaged,
      },
      generator: {
        running: env.generatorRunning,
        connected: genConnected,
        breakerLimitA: gen.breakerLimitA,
        breakerTripped: gen.breaker.tripped,
        currentA: round(genConnected ? gen.currentA : 0, 2),
        voltageV: round(gen.voltageV, 1),
        frequencyHz: round(gen.frequencyHz, 2),
        powerW: round(genPowerW, 0),
        loadingPct: round(genConnected ? (gen.currentA / gen.breakerLimitA) * 100 : 0, 1),
        breakerHeatPct: round(gen.breaker.heat * 100, 1),
      },
      grid: {
        available: env.gridAvailable,
        voltageV: env.gridAvailable ? env.gridVoltageV : 0,
        accepted: gridAccepted,
        powerW: round(d.source === 'grid' ? d.sourceAcW : 0, 0),
      },
      loads: {
        criticalW: env.criticalLoadW,
        smartW: env.smartLoadW,
        smartLoadShed: this.lastSmartShed,
        served: loadServed,
      },
      safetyAudit: {
        ...this.lastAudit,
        results: this.lastAudit.results.map((r) => ({ ...r, message: { ...r.message } })),
      },
      faults: [...this.faults.values()].map((f) => ({ ...f, iecRuleIds: [...f.iecRuleIds] })),
      recentEvents: this.events.slice(-20).map((e) => ({ ...e })),
      metrics: {
        pvEnergyKwh: round(this.metrics.pvEnergyKwh, 4),
        generatorEnergyKwh: round(this.metrics.generatorEnergyKwh, 4),
        gridEnergyKwh: round(this.metrics.gridEnergyKwh, 4),
        co2AvoidedKg: round(this.metrics.co2AvoidedKg, 4),
      },
    };
  }
}
