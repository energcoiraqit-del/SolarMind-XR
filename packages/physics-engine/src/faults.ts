import type { FaultCode, FaultSeverity, LocalizedText } from './types';

export interface FaultInfo {
  severity: FaultSeverity;
  iecRuleIds: string[];
  label: LocalizedText;
}

/** Static metadata for every fault code: severity, linked IEC rules and a short label. */
export const FAULT_CATALOG: Record<FaultCode, FaultInfo> = {
  GEN_VOLTAGE_SAG: {
    severity: 'warning',
    iecRuleIds: ['IEC-AC-04'],
    label: { en: 'Generator voltage sag', ar: 'هبوط جهد المولِّد' },
  },
  GEN_OVERLOAD: {
    severity: 'warning',
    iecRuleIds: ['IEC-AC-04'],
    label: { en: 'Generator breaker overloaded', ar: 'تحميل زائد على قاطع المولِّد' },
  },
  GEN_BREAKER_TRIPPED: {
    severity: 'critical',
    iecRuleIds: ['IEC-AC-04'],
    label: { en: 'Generator breaker tripped', ar: 'فصل قاطع المولِّد' },
  },
  GEN_REVERSE_POWER: {
    severity: 'critical',
    iecRuleIds: ['IEC-AC-03', 'IEC-AC-02'],
    label: { en: 'Reverse power into generator', ar: 'تغذية عكسية إلى المولِّد' },
  },
  GEN_REJECTED_VOLTAGE: {
    severity: 'warning',
    iecRuleIds: ['IEC-AC-04'],
    label: { en: 'Generator voltage outside inverter window', ar: 'جهد المولِّد خارج نطاق قبول الإنفرتر' },
  },
  BMS_CELL_DIFF_HIGH: {
    severity: 'warning',
    iecRuleIds: ['IEC-BAT-05'],
    label: { en: 'High cell voltage difference', ar: 'فرق جهد مرتفع بين الخلايا' },
  },
  BMS_CELL_DIFF_CUTOFF: {
    severity: 'critical',
    iecRuleIds: ['IEC-BAT-05', 'IEC-BAT-03'],
    label: { en: 'BMS charge cutoff: cell imbalance', ar: 'فصل الشحن من الـ BMS: عدم توازن الخلايا' },
  },
  BMS_HIGH_TEMPERATURE: {
    severity: 'warning',
    iecRuleIds: ['IEC-BAT-03', 'IEC-BAT-04'],
    label: { en: 'Battery temperature high', ar: 'حرارة البطارية مرتفعة' },
  },
  BMS_CHARGE_OVER_TEMP: {
    severity: 'critical',
    iecRuleIds: ['IEC-BAT-03', 'IEC-BAT-04'],
    label: { en: 'BMS charge cutoff: over-temperature', ar: 'فصل الشحن من الـ BMS: حرارة زائدة' },
  },
  BMS_CHARGE_UNDER_TEMP: {
    severity: 'warning',
    iecRuleIds: ['IEC-BAT-03'],
    label: { en: 'BMS charge blocked: too cold', ar: 'منع الشحن من الـ BMS: برودة شديدة' },
  },
  BMS_DISCHARGE_OVER_TEMP: {
    severity: 'critical',
    iecRuleIds: ['IEC-BAT-04'],
    label: { en: 'BMS discharge cutoff: over-temperature', ar: 'فصل التفريغ من الـ BMS: حرارة زائدة' },
  },
  BMS_CELL_OVERVOLTAGE: {
    severity: 'info',
    iecRuleIds: ['IEC-BAT-02'],
    label: { en: 'Battery full: cell overvoltage protection', ar: 'البطارية ممتلئة: حماية الجهد الزائد للخلية' },
  },
  BMS_CELL_UNDERVOLTAGE: {
    severity: 'warning',
    iecRuleIds: ['IEC-BAT-02'],
    label: { en: 'Battery empty: cell undervoltage protection', ar: 'البطارية فارغة: حماية انخفاض جهد الخلية' },
  },
  BMS_OVERCURRENT: {
    severity: 'critical',
    iecRuleIds: ['IEC-BAT-01', 'IEC-BAT-02'],
    label: { en: 'BMS over-current disconnect', ar: 'فصل الـ BMS بسبب تيار زائد' },
  },
  BATTERY_BREAKER_TRIPPED: {
    severity: 'critical',
    iecRuleIds: ['IEC-BAT-01'],
    label: { en: 'Battery DC breaker tripped', ar: 'فصل قاطع البطارية' },
  },
  INVERTER_OVERLOAD: {
    severity: 'critical',
    iecRuleIds: ['IEC-AC-01'],
    label: { en: 'Inverter overload', ar: 'تحميل زائد على الإنفرتر' },
  },
  INVERTER_SURGE_DAMAGE: {
    severity: 'critical',
    iecRuleIds: ['IEC-DC-02', 'IEC-EARTH-03'],
    label: { en: 'Inverter PV input damaged by surge', ar: 'تلف دخل الألواح في الإنفرتر بسبب صاعقة' },
  },
  PV_OVERVOLTAGE: {
    severity: 'critical',
    iecRuleIds: ['IEC-DC-01'],
    label: { en: 'PV voltage above inverter limit', ar: 'جهد الألواح أعلى من حد الإنفرتر' },
  },
  LOAD_UNSERVED: {
    severity: 'critical',
    iecRuleIds: [],
    label: { en: 'Loads without power', ar: 'الأحمال بدون كهرباء' },
  },
  IEC_AUDIT_FAILED: {
    severity: 'warning',
    iecRuleIds: [],
    label: { en: 'IEC safety audit failed', ar: 'فشل تدقيق السلامة IEC' },
  },
};
