/**
 * Shared types for the SolarMind-XR physics engine.
 *
 * Component spec interfaces mirror the vendor-neutral JSON files in
 * `catalog-cms/components/`. All telemetry types are plain, JSON-serialisable
 * data so snapshots can be sent to the 3D client, the tutor, or a backend.
 */

export interface LocalizedText {
  en: string;
  ar: string;
}

// ---------------------------------------------------------------------------
// Component specs (catalog-cms)
// ---------------------------------------------------------------------------

export interface PvArraySpec {
  schemaVersion: number;
  id: string;
  type: 'pv-array';
  name: LocalizedText;
  module: {
    pmaxStcW: number;
    vmpV: number;
    impA: number;
    vocV: number;
    iscA: number;
    tempCoeffPmaxPctPerC: number;
    tempCoeffVocPctPerC: number;
    tempCoeffIscPctPerC: number;
    noctC: number;
  };
  layout: { modulesPerString: number; strings: number };
  systemDerate: number;
  notes?: string;
}

export interface CurvePoint {
  x: number;
  y: number;
}

export interface BatterySpec {
  schemaVersion: number;
  id: string;
  type: 'battery';
  name: LocalizedText;
  chemistry: 'LiFePO4';
  cellsInSeries: number;
  cellCapacityAh: number;
  nominalCellVoltageV: number;
  cellInternalResistanceOhm: number;
  interconnectResistanceOhm: number;
  ocvCurve: { socPct: number; voltageV: number }[];
  thermal: { heatCapacityJPerK: number; thermalResistanceKPerW: number };
  bms: {
    maxChargeCurrentA: number;
    maxDischargeCurrentA: number;
    overcurrentChargeA: number;
    overcurrentDischargeA: number;
    overcurrentLockoutS: number;
    cellOvervoltageV: number;
    cellOvervoltageRecoverV: number;
    cellUndervoltageV: number;
    cellUndervoltageRecoverV: number;
    cellDiffAlarmV: number;
    cellDiffCutoffV: number;
    cellDiffRecoverV: number;
    cellDiffLockoutS: number;
    chargeTempMinC: number;
    chargeTempMaxC: number;
    dischargeTempMaxC: number;
    overTempRecoverC: number;
    highTempAlarmC: number;
    chargeTaperStartCellV: number;
    chargeTaperCurrentA: number;
    chargeDeratingCurve: { tempC: number; factor: number }[];
  };
  notes?: string;
}

export type AcInputRange = 'ups' | 'appliance';

export interface InverterSpec {
  schemaVersion: number;
  id: string;
  type: 'hybrid-inverter';
  name: LocalizedText;
  ac: {
    ratedPowerW: number;
    surgePowerW: number;
    nominalVoltageV: number;
    frequencyHz: number;
    inputWindowV: Record<AcInputRange, { minV: number; maxV: number }>;
    maxAcInputCurrentA: number;
  };
  pv: {
    maxInputPowerW: number;
    mpptMinV: number;
    mpptMaxV: number;
    maxDcInputV: number;
    mpptCount: number;
    efficiency: number;
  };
  battery: {
    nominalVoltageV: number;
    minVoltageV: number;
    maxVoltageV: number;
    maxChargeCurrentA: number;
    maxDischargeCurrentA: number;
    chargeEfficiency: number;
    dischargeEfficiency: number;
  };
  generatorPort: { maxInputCurrentA: number; peakShavingSupported: boolean };
  upsTransferTimeMs: number;
  smartLoadSupported: boolean;
  selfConsumptionW: number;
  defaultSettings: InverterSettings;
  notes?: string;
}

export interface GeneratorSpec {
  schemaVersion: number;
  id: string;
  type: 'generator';
  name: LocalizedText;
  fuel: string;
  nominalVoltageV: number;
  frequencyHz: number;
  breaker: {
    defaultLimitA: number;
    minLimitA: number;
    maxLimitA: number;
    tripCurveConstantS: number;
    coolingConstantS: number;
    pickupMultiple: number;
  };
  sourceResistanceOhm: number;
  frequencyDroopHzAtLimit: number;
  voltageSagWarningPct: number;
  emissionFactorKgCo2PerKwh: number;
  notes?: string;
}

export interface ComponentCatalog {
  pvArray: PvArraySpec;
  battery: BatterySpec;
  inverter: InverterSpec;
  generator: GeneratorSpec;
}

// ---------------------------------------------------------------------------
// Trainee-adjustable configuration
// ---------------------------------------------------------------------------

export type BatteryCommMode = 'bms-can' | 'voltage-only';

/** Inverter settings the trainee can change from the LCD / configuration panel. */
export interface InverterSettings {
  /** Total battery charge current limit (DC amps), from PV and AC combined. */
  maxChargeCurrentA: number;
  /** Battery charge current allowed from the grid or generator (DC amps). */
  acChargeCurrentA: number;
  /** With BMS communication, the inverter follows the BMS charge current limit. */
  batteryCommMode: BatteryCommMode;
  /** Generator peak shaving: cap on total AC current drawn from the generator, or null if disabled. */
  generatorInputLimitA: number | null;
  /** Anti-backflow: never export power into the generator. */
  generatorExportBlocked: boolean;
  /** Allow surplus PV export to the national grid. */
  gridExportAllowed: boolean;
  /** Below this SOC (on battery only), smart loads are shed. */
  smartLoadShedSocPct: number;
  /** AC input acceptance window. */
  acInputRange: AcInputRange;
  /** Below this SOC the inverter stops discharging the battery. */
  lowBatteryCutoffSocPct: number;
}

/** Physical installation choices, audited against the IEC checklist. */
export interface InstallationConfig {
  dcSpdInstalled: boolean;
  /** Maximum continuous operating voltage of the DC SPD (Ucpv). */
  dcSpdUcpvV: number;
  dcIsolatorInstalled: boolean;
  batteryBreakerRatingA: number;
  batteryCableAmpacityA: number;
  frameEarthingConnected: boolean;
  atsInterlockInstalled: boolean;
  /** Subscriber breaker limit of the neighbourhood generator (amps). */
  generatorBreakerLimitA: number;
  /** Lowest expected site temperature, used for worst-case Voc. */
  minSiteTemperatureC: number;
}

/** Environment and load conditions (driven by the scenario or UI sliders). */
export interface EnvironmentState {
  irradianceWm2: number;
  ambientC: number;
  gridAvailable: boolean;
  gridVoltageV: number;
  generatorRunning: boolean;
  criticalLoadW: number;
  smartLoadW: number;
}

/** Per-cell variation used to model aged or imbalanced packs. Arrays are indexed by cell. */
export interface CellProfile {
  capacityFactors?: number[];
  resistanceFactors?: number[];
  socOffsetsPct?: number[];
}

export interface BatteryInitialState {
  socPct: number;
  temperatureC: number;
  cellProfile?: CellProfile;
}

export interface SolverConfig {
  catalog: ComponentCatalog;
  settings?: Partial<InverterSettings>;
  installation?: Partial<InstallationConfig>;
  environment?: Partial<EnvironmentState>;
  battery?: Partial<BatteryInitialState>;
}

// ---------------------------------------------------------------------------
// Faults and safety audit
// ---------------------------------------------------------------------------

export type FaultCode =
  | 'GEN_VOLTAGE_SAG'
  | 'GEN_OVERLOAD'
  | 'GEN_BREAKER_TRIPPED'
  | 'GEN_REVERSE_POWER'
  | 'GEN_REJECTED_VOLTAGE'
  | 'BMS_CELL_DIFF_HIGH'
  | 'BMS_CELL_DIFF_CUTOFF'
  | 'BMS_HIGH_TEMPERATURE'
  | 'BMS_CHARGE_OVER_TEMP'
  | 'BMS_CHARGE_UNDER_TEMP'
  | 'BMS_DISCHARGE_OVER_TEMP'
  | 'BMS_CELL_OVERVOLTAGE'
  | 'BMS_CELL_UNDERVOLTAGE'
  | 'BMS_OVERCURRENT'
  | 'BATTERY_BREAKER_TRIPPED'
  | 'INVERTER_OVERLOAD'
  | 'INVERTER_SURGE_DAMAGE'
  | 'PV_OVERVOLTAGE'
  | 'LOAD_UNSERVED'
  | 'IEC_AUDIT_FAILED';

export type FaultSeverity = 'info' | 'warning' | 'critical';

export interface ActiveFault {
  code: FaultCode;
  severity: FaultSeverity;
  /** IEC checklist rule IDs (docs/IEC-COMPLIANCE.md) related to this fault. */
  iecRuleIds: string[];
  /** Simulation time (s) when this fault became active. */
  sinceS: number;
}

export type AuditStatus = 'pass' | 'warning' | 'fail';

export interface AuditResult {
  ruleId: string;
  status: AuditStatus;
  message: LocalizedText;
  /** Optional measured vs required values, for display and tutoring. */
  measured?: number;
  required?: number;
}

export interface SafetyAuditReport {
  passed: boolean;
  failCount: number;
  warningCount: number;
  results: AuditResult[];
}

// ---------------------------------------------------------------------------
// Telemetry snapshot
// ---------------------------------------------------------------------------

export type InverterMode = 'grid' | 'generator' | 'off-grid' | 'output-off';
export type AcSource = 'grid' | 'generator' | 'none';

export interface SimulationEvent {
  timeS: number;
  code: FaultCode;
  kind: 'raised' | 'cleared';
}

export interface SimulationTelemetryState {
  schemaVersion: 1;
  timeS: number;
  tick: number;
  environment: EnvironmentState;
  settings: InverterSettings;
  installation: InstallationConfig;
  pv: {
    irradianceWm2: number;
    cellTemperatureC: number;
    availableDcPowerW: number;
    harvestedDcPowerW: number;
    curtailedDcPowerW: number;
    stringVmpV: number;
    stringVocV: number;
    withinMpptWindow: boolean;
  };
  battery: {
    socPct: number;
    packVoltageV: number;
    /** Positive while charging, negative while discharging. */
    currentA: number;
    powerW: number;
    temperatureC: number;
    cellVoltagesV: number[];
    cellMinV: number;
    cellMaxV: number;
    cellDeltaMv: number;
    weakestCellIndex: number;
    breakerTripped: boolean;
    breakerHeatPct: number;
    bms: {
      chargeEnabled: boolean;
      dischargeEnabled: boolean;
      chargeCurrentLimitA: number;
      alarms: FaultCode[];
    };
  };
  inverter: {
    mode: InverterMode;
    acSource: AcSource;
    acOutputVoltageV: number;
    loadPowerW: number;
    acChargePowerW: number;
    damaged: boolean;
  };
  generator: {
    running: boolean;
    connected: boolean;
    breakerLimitA: number;
    breakerTripped: boolean;
    currentA: number;
    voltageV: number;
    frequencyHz: number;
    powerW: number;
    loadingPct: number;
    breakerHeatPct: number;
  };
  grid: {
    available: boolean;
    voltageV: number;
    accepted: boolean;
    powerW: number;
  };
  loads: {
    criticalW: number;
    smartW: number;
    smartLoadShed: boolean;
    served: boolean;
  };
  safetyAudit: SafetyAuditReport;
  faults: ActiveFault[];
  recentEvents: SimulationEvent[];
  metrics: {
    pvEnergyKwh: number;
    generatorEnergyKwh: number;
    gridEnergyKwh: number;
    co2AvoidedKg: number;
  };
}
