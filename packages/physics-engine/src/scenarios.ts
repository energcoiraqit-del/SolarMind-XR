import type { ComponentCatalog, FaultCode, LocalizedText, SolverConfig } from './types';
import { DEFAULT_CATALOG } from './catalog';
import { HybridMicrogridSolver } from './HybridMicrogridSolver';

export type ScenarioId = 'generator-overload' | 'summer-bms-cutoff' | 'iec-safety-audit';

/** Settings, installation or environment fields the trainee may change during a scenario. */
export type ScenarioControl =
  | 'settings.maxChargeCurrentA'
  | 'settings.acChargeCurrentA'
  | 'settings.batteryCommMode'
  | 'settings.generatorInputLimitA'
  | 'settings.generatorExportBlocked'
  | 'installation.generatorBreakerLimitA'
  | 'installation.dcSpdInstalled'
  | 'installation.batteryBreakerRatingA'
  | 'installation.frameEarthingConnected'
  | 'environment.ambientC'
  | 'environment.irradianceWm2';

export interface ScenarioDefinition {
  id: ScenarioId;
  number: 1 | 2 | 3;
  title: LocalizedText;
  summary: LocalizedText;
  /** The fault this scenario is designed to produce from its initial (mis)configuration. */
  targetFault: FaultCode;
  iecRuleIds: string[];
  controls: ScenarioControl[];
  config: Omit<SolverConfig, 'catalog'>;
}

const CELLS = 16;
const WEAK_CELL = 6; // cell #7 in the rack (0-based index 6)

/** One aged cell: lower capacity, higher internal resistance, slightly ahead in SOC. */
function agedCellProfile() {
  const ones = () => Array.from({ length: CELLS }, () => 1);
  const capacityFactors = ones();
  const resistanceFactors = ones();
  const socOffsetsPct = Array.from({ length: CELLS }, () => 0);
  capacityFactors[WEAK_CELL] = 0.88;
  resistanceFactors[WEAK_CELL] = 2.5;
  socOffsetsPct[WEAK_CELL] = 3;
  return { capacityFactors, resistanceFactors, socOffsetsPct };
}

export const SCENARIOS: Record<ScenarioId, ScenarioDefinition> = {
  'generator-overload': {
    id: 'generator-overload',
    number: 1,
    title: {
      en: 'Generator overload and voltage sag',
      ar: 'تحميل زائد على المولِّد وهبوط الجهد',
    },
    summary: {
      en: 'Evening, national grid is off, and the house runs on a 15 A neighbourhood generator subscription. The inverter is set to charge the battery from AC at 60 A. Watch the generator current and voltage.',
      ar: 'في المساء، والشبكة الوطنية منقطعة، والمنزل يعمل على اشتراك مولِّد أهلي 15 أمبير. العاكس مضبوط على شحن البطارية من التيار المتناوب بـ 60 أمبير. راقب تيار المولِّد وجهده.',
    },
    targetFault: 'GEN_BREAKER_TRIPPED',
    iecRuleIds: ['IEC-AC-04', 'IEC-AC-03'],
    controls: [
      'settings.acChargeCurrentA',
      'settings.generatorInputLimitA',
      'installation.generatorBreakerLimitA',
      'settings.generatorExportBlocked',
    ],
    config: {
      environment: {
        irradianceWm2: 150,
        ambientC: 32,
        gridAvailable: false,
        generatorRunning: true,
        criticalLoadW: 900,
        smartLoadW: 500,
      },
      settings: {
        maxChargeCurrentA: 100,
        acChargeCurrentA: 60,
        batteryCommMode: 'bms-can',
        generatorInputLimitA: null,
      },
      installation: { generatorBreakerLimitA: 15 },
      battery: { socPct: 35, temperatureC: 30 },
    },
  },

  'summer-bms-cutoff': {
    id: 'summer-bms-cutoff',
    number: 2,
    title: {
      en: 'Summer heat and BMS cell-imbalance cutoff',
      ar: 'حرارة الصيف وفصل الـ BMS بسبب عدم توازن الخلايا',
    },
    summary: {
      en: 'A July afternoon at 50 °C. The battery room is hot, the grid is on, and the inverter is in voltage-only mode with a 160 A maximum charge current. The battery stops charging before it is full. Find out why.',
      ar: 'ظهر يوم من تموز والحرارة 50 مئوية. غرفة البطارية حارة، والكهرباء الوطنية موجودة، والإنفرتر بوضع الجهد فقط وأقصى تيار شحن 160 أمبير. البطارية توقف شحن قبل ما تمتلئ. اكتشف السبب.',
    },
    targetFault: 'BMS_CELL_DIFF_CUTOFF',
    iecRuleIds: ['IEC-BAT-03', 'IEC-BAT-04', 'IEC-BAT-05'],
    controls: ['settings.maxChargeCurrentA', 'settings.acChargeCurrentA', 'settings.batteryCommMode', 'environment.ambientC'],
    config: {
      environment: {
        irradianceWm2: 950,
        ambientC: 50,
        gridAvailable: true,
        gridVoltageV: 215,
        generatorRunning: false,
        criticalLoadW: 1200,
        smartLoadW: 800,
      },
      settings: {
        maxChargeCurrentA: 160,
        acChargeCurrentA: 120,
        batteryCommMode: 'voltage-only',
      },
      battery: { socPct: 55, temperatureC: 45, cellProfile: agedCellProfile() },
    },
  },

  'iec-safety-audit': {
    id: 'iec-safety-audit',
    number: 3,
    title: {
      en: 'IEC safety audit',
      ar: 'تدقيق السلامة حسب معايير IEC',
    },
    summary: {
      en: 'You are inspecting an installation done by someone else. It is night and the family turns on the air conditioners. Check the installation against the IEC checklist before something fails.',
      ar: 'إنت تفحص منظومة ركّبها شخص ثاني. الوقت بالليل والعائلة شغّلت المكيفات. افحص التركيب حسب قائمة IEC قبل ما يصير عطل.',
    },
    targetFault: 'IEC_AUDIT_FAILED',
    iecRuleIds: ['IEC-DC-02', 'IEC-BAT-01', 'IEC-EARTH-01'],
    controls: [
      'installation.dcSpdInstalled',
      'installation.batteryBreakerRatingA',
      'installation.frameEarthingConnected',
    ],
    config: {
      environment: {
        irradianceWm2: 0,
        ambientC: 28,
        gridAvailable: false,
        generatorRunning: false,
        criticalLoadW: 3000,
        smartLoadW: 4000,
      },
      installation: {
        dcSpdInstalled: false,
        batteryBreakerRatingA: 125,
        frameEarthingConnected: false,
      },
      battery: { socPct: 80, temperatureC: 28 },
    },
  },
};

export const SCENARIO_LIST: ScenarioDefinition[] = Object.values(SCENARIOS).sort((a, b) => a.number - b.number);

/** Creates a solver initialised with a scenario's (deliberately faulty) configuration. */
export function createScenarioSolver(id: ScenarioId, catalog: ComponentCatalog = DEFAULT_CATALOG): HybridMicrogridSolver {
  const scenario = SCENARIOS[id];
  // Deep copy so that a running solver can never mutate the shared scenario definition.
  const config = JSON.parse(JSON.stringify(scenario.config)) as ScenarioDefinition['config'];
  return new HybridMicrogridSolver({ catalog, ...config });
}
