import type {
  AuditResult,
  ComponentCatalog,
  EnvironmentState,
  InstallationConfig,
  InverterSettings,
  SafetyAuditReport,
} from './types';
import { stringVoc } from './models/pv';
import { round } from './math';

/**
 * Audits an installation and its inverter settings against the IEC checklist
 * in docs/IEC-COMPLIANCE.md. Rule IDs match that document.
 *
 * Installation rules produce `fail` when violated. Settings-dependent rules
 * that depend on operating conditions produce `warning`.
 */
export function auditInstallation(
  catalog: ComponentCatalog,
  installation: InstallationConfig,
  settings: InverterSettings,
  environment: EnvironmentState,
): SafetyAuditReport {
  const { pvArray, inverter, battery, generator } = catalog;
  const results: AuditResult[] = [];

  // IEC-DC-01: worst-case Voc (coldest morning) within the inverter DC input limit.
  const maxVoc = stringVoc(pvArray, installation.minSiteTemperatureC);
  results.push(
    maxVoc <= inverter.pv.maxDcInputV
      ? {
          ruleId: 'IEC-DC-01',
          status: 'pass',
          message: {
            en: `Worst-case string Voc ${round(maxVoc, 1)} V is within the inverter limit.`,
            ar: `أعلى جهد دائرة مفتوحة للسلسلة ${round(maxVoc, 1)} فولت ضمن حد الإنفرتر.`,
          },
          measured: round(maxVoc, 1),
          required: inverter.pv.maxDcInputV,
        }
      : {
          ruleId: 'IEC-DC-01',
          status: 'fail',
          message: {
            en: `Worst-case string Voc ${round(maxVoc, 1)} V exceeds the inverter maximum DC input of ${inverter.pv.maxDcInputV} V.`,
            ar: `أعلى جهد دائرة مفتوحة للسلسلة ${round(maxVoc, 1)} فولت يتجاوز أقصى جهد دخل للإنفرتر ${inverter.pv.maxDcInputV} فولت.`,
          },
          measured: round(maxVoc, 1),
          required: inverter.pv.maxDcInputV,
        },
  );

  // IEC-DC-02: DC Type II SPD present and rated above worst-case Voc.
  if (!installation.dcSpdInstalled) {
    results.push({
      ruleId: 'IEC-DC-02',
      status: 'fail',
      message: {
        en: 'No DC surge protective device (Type II) is installed on the PV input.',
        ar: 'لا يوجد جهاز حماية من الصواعق (SPD نوع II) على دخل الألواح الشمسية.',
      },
    });
  } else if (installation.dcSpdUcpvV < maxVoc) {
    results.push({
      ruleId: 'IEC-DC-02',
      status: 'fail',
      message: {
        en: `DC SPD rating Ucpv ${installation.dcSpdUcpvV} V is below the worst-case string Voc of ${round(maxVoc, 1)} V.`,
        ar: `جهد تشغيل جهاز الحماية ${installation.dcSpdUcpvV} فولت أقل من أعلى جهد للسلسلة ${round(maxVoc, 1)} فولت.`,
      },
      measured: installation.dcSpdUcpvV,
      required: round(maxVoc, 1),
    });
  } else {
    results.push({
      ruleId: 'IEC-DC-02',
      status: 'pass',
      message: { en: 'DC Type II SPD installed and correctly rated.', ar: 'جهاز حماية الصواعق نوع II مركّب ومناسب.' },
      measured: installation.dcSpdUcpvV,
      required: round(maxVoc, 1),
    });
  }

  // IEC-DC-03: DC isolator.
  results.push({
    ruleId: 'IEC-DC-03',
    status: installation.dcIsolatorInstalled ? 'pass' : 'fail',
    message: installation.dcIsolatorInstalled
      ? { en: 'DC switch-disconnector installed.', ar: 'قاطع العزل للتيار المستمر مركّب.' }
      : {
          en: 'No DC switch-disconnector between the PV array and the inverter.',
          ar: 'لا يوجد قاطع عزل للتيار المستمر بين الألواح والإنفرتر.',
        },
  });

  // IEC-BAT-01: battery breaker >= 1.25 x max continuous current, and <= cable ampacity.
  const maxContinuousA = Math.min(inverter.battery.maxDischargeCurrentA, battery.bms.maxDischargeCurrentA);
  const requiredBreakerA = 1.25 * maxContinuousA;
  const breaker = installation.batteryBreakerRatingA;
  if (breaker < requiredBreakerA) {
    results.push({
      ruleId: 'IEC-BAT-01',
      status: 'fail',
      message: {
        en: `Battery breaker ${breaker} A is undersized: at least ${round(requiredBreakerA, 0)} A is needed (1.25 x ${maxContinuousA} A max continuous current).`,
        ar: `قاطع البطارية ${breaker} أمبير أصغر من المطلوب: يجب ألا يقل عن ${round(requiredBreakerA, 0)} أمبير (1.25 × ${maxContinuousA} أمبير أقصى تيار مستمر).`,
      },
      measured: breaker,
      required: round(requiredBreakerA, 0),
    });
  } else if (breaker > installation.batteryCableAmpacityA) {
    results.push({
      ruleId: 'IEC-BAT-01',
      status: 'fail',
      message: {
        en: `Battery breaker ${breaker} A is larger than the cable ampacity of ${installation.batteryCableAmpacityA} A: the cable is not protected.`,
        ar: `قاطع البطارية ${breaker} أمبير أكبر من تحمّل الكيبل ${installation.batteryCableAmpacityA} أمبير: الكيبل غير محمي.`,
      },
      measured: breaker,
      required: installation.batteryCableAmpacityA,
    });
  } else {
    results.push({
      ruleId: 'IEC-BAT-01',
      status: 'pass',
      message: {
        en: 'Battery breaker correctly sized between load current and cable ampacity.',
        ar: 'قاطع البطارية بحجم صحيح بين تيار الحمل وتحمّل الكيبل.',
      },
      measured: breaker,
      required: round(requiredBreakerA, 0),
    });
  }

  // IEC-BAT-03: charge settings within datasheet limits; temperature derating.
  if (settings.maxChargeCurrentA > battery.bms.maxChargeCurrentA) {
    results.push({
      ruleId: 'IEC-BAT-03',
      status: 'fail',
      message: {
        en: `Inverter max charge current ${settings.maxChargeCurrentA} A exceeds the battery rating of ${battery.bms.maxChargeCurrentA} A.`,
        ar: `أقصى تيار شحن في الإنفرتر ${settings.maxChargeCurrentA} أمبير يتجاوز تحمّل البطارية ${battery.bms.maxChargeCurrentA} أمبير.`,
      },
      measured: settings.maxChargeCurrentA,
      required: battery.bms.maxChargeCurrentA,
    });
  } else if (settings.batteryCommMode === 'voltage-only' && environment.ambientC >= battery.bms.highTempAlarmC) {
    results.push({
      ruleId: 'IEC-BAT-03',
      status: 'warning',
      message: {
        en: `Ambient is ${environment.ambientC} °C but the inverter is in voltage-only mode, so it cannot follow the BMS temperature derating.`,
        ar: `درجة الحرارة ${environment.ambientC} مئوية لكن الإنفرتر بوضع الجهد فقط، فلا يستطيع اتباع تخفيض التيار الذي يطلبه الـ BMS بسبب الحرارة.`,
      },
    });
  } else {
    results.push({
      ruleId: 'IEC-BAT-03',
      status: 'pass',
      message: { en: 'Charge settings respect the battery limits.', ar: 'إعدادات الشحن ضمن حدود البطارية.' },
    });
  }

  // IEC-AC-02: ATS / interlock between sources.
  results.push({
    ruleId: 'IEC-AC-02',
    status: installation.atsInterlockInstalled ? 'pass' : 'fail',
    message: installation.atsInterlockInstalled
      ? { en: 'ATS / interlock prevents paralleling of sources.', ar: 'مفتاح التحويل يمنع ربط المصادر معاً.' }
      : {
          en: 'No ATS or interlock: grid and generator could be paralleled.',
          ar: 'لا يوجد مفتاح تحويل: يمكن أن تُربط الشبكة والمولِّد معاً.',
        },
  });

  // IEC-AC-03: anti-backflow towards the generator.
  results.push({
    ruleId: 'IEC-AC-03',
    status: settings.generatorExportBlocked ? 'pass' : 'fail',
    message: settings.generatorExportBlocked
      ? { en: 'Export to the generator is blocked (anti-backflow).', ar: 'منع التغذية العكسية إلى المولِّد مفعّل.' }
      : {
          en: 'Anti-backflow is disabled: surplus PV can be pushed into the generator.',
          ar: 'منع التغذية العكسية معطّل: فائض الطاقة الشمسية قد يُدفع إلى المولِّد.',
        },
  });

  // IEC-AC-04: AC charging plus the connected loads must fit within the generator subscription.
  // Conservative estimate at nominal voltage, ignoring any PV contribution (e.g. in the evening).
  const limitA = installation.generatorBreakerLimitA;
  const acChargeW =
    (settings.acChargeCurrentA * battery.cellsInSeries * battery.nominalCellVoltageV) / inverter.battery.chargeEfficiency;
  const loadsW = environment.criticalLoadW + environment.smartLoadW + inverter.selfConsumptionW;
  const worstCaseA = (acChargeW + loadsW) / generator.nominalVoltageV;
  const peakShavingOk = settings.generatorInputLimitA !== null && settings.generatorInputLimitA <= limitA;
  results.push(
    worstCaseA > limitA && !peakShavingOk
      ? {
          ruleId: 'IEC-AC-04',
          status: 'warning',
          message: {
            en: `AC charging plus the connected loads can draw about ${round(worstCaseA, 1)} A from the generator, above its ${limitA} A breaker.`,
            ar: `الشحن من التيار المتناوب مع الأحمال الموصولة قد يسحب حوالي ${round(worstCaseA, 1)} أمبير من المولِّد، أعلى من قاطعه ${limitA} أمبير.`,
          },
          measured: round(worstCaseA, 1),
          required: limitA,
        }
      : {
          ruleId: 'IEC-AC-04',
          status: 'pass',
          message: {
            en: 'AC charging and loads fit within the generator subscription.',
            ar: 'الشحن من التيار المتناوب والأحمال ضمن اشتراك المولِّد.',
          },
          measured: round(worstCaseA, 1),
          required: limitA,
        },
  );

  // IEC-EARTH-01: frame and enclosure bonding.
  results.push({
    ruleId: 'IEC-EARTH-01',
    status: installation.frameEarthingConnected ? 'pass' : 'fail',
    message: installation.frameEarthingConnected
      ? { en: 'Frames and enclosures are bonded to earth.', ar: 'هياكل الألواح والأجهزة موصولة بالأرضي.' }
      : {
          en: 'Module frames and enclosures are not bonded to earth.',
          ar: 'هياكل الألواح والأجهزة غير موصولة بالأرضي.',
        },
  });

  const failCount = results.filter((r) => r.status === 'fail').length;
  const warningCount = results.filter((r) => r.status === 'warning').length;
  return { passed: failCount === 0, failCount, warningCount, results };
}
