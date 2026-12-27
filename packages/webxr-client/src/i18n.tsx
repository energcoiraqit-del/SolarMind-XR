import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type Lang = 'ar' | 'en';
export interface Localized {
  ar: string;
  en: string;
}

/** UI strings. Scenario, fault and tutor texts come from the physics engine and curricula. */
export const STRINGS = {
  appTagline: { ar: 'مختبر تدريبي للطاقة الشمسية الهجينة', en: 'Hybrid solar training lab' },
  languageToggle: { ar: 'English', en: 'العربية' },
  scenario: { ar: 'السيناريو', en: 'Scenario' },
  play: { ar: 'تشغيل', en: 'Play' },
  pause: { ar: 'إيقاف مؤقت', en: 'Pause' },
  restart: { ar: 'إعادة البدء', en: 'Restart' },
  speed: { ar: 'السرعة', en: 'Speed' },
  simTime: { ar: 'زمن المحاكاة', en: 'Sim time' },
  enterVr: { ar: 'دخول الواقع الافتراضي', en: 'Enter VR' },
  noVr: {
    ar: 'لم يتم العثور على نظارة واقع افتراضي. افتح الموقع من متصفح النظارة، أو استمر بالتجربة ثلاثية الأبعاد على الشاشة.',
    en: 'No VR headset found. Open this site in a headset browser, or keep using the 3D view on screen.',
  },
  loading3d: { ar: 'جارٍ تحميل المختبر ثلاثي الأبعاد…', en: 'Loading the 3D lab…' },
  tabTutor: { ar: 'المرشد', en: 'Tutor' },
  tabControls: { ar: 'التحكم', en: 'Controls' },
  tabReadings: { ar: 'القراءات', en: 'Readings' },

  // Impact header
  impactCohort: { ar: 'الدفعة التجريبية', en: 'Pilot cohort' },
  impactCohortValue: { ar: 'الهدف 30 متدرباً', en: 'Target: 30 trainees' },
  impactCohortNote: { ar: 'العدد الحي بعد تفعيل الخادم', en: 'Live count once the backend is enabled' },
  impactFemale: { ar: 'مشاركة الإناث', en: 'Female participation' },
  impactFemaleValue: { ar: 'الهدف 50%', en: 'Target: 50%' },
  impactMastery: { ar: 'درجة الفهم', en: 'Mastery score' },
  impactCo2: { ar: 'CO₂ المُتجنَّب', en: 'CO₂ avoided' },

  // Component names
  compPv: { ar: 'الألواح الشمسية', en: 'PV array' },
  compInverter: { ar: 'الإنفرتر الهجين', en: 'Hybrid inverter' },
  compBattery: { ar: 'بطارية الليثيوم', en: 'LiFePO4 battery' },
  compGenerator: { ar: 'لوحة المولِّد / الشبكة', en: 'Generator / grid panel' },
  compProtection: { ar: 'صندوق الحمايات', en: 'Protection box' },
  compLoads: { ar: 'أحمال البيت', en: 'House loads' },

  // Control groups
  groupInverter: { ar: 'إعدادات الإنفرتر', en: 'Inverter settings' },
  groupEnvironment: { ar: 'الظروف والأحمال', en: 'Conditions and loads' },
  groupGenerator: { ar: 'المولِّد', en: 'Generator' },
  groupInstallation: { ar: 'التركيب والحمايات (IEC)', en: 'Installation and protection (IEC)' },
  groupActions: { ar: 'الإجراءات', en: 'Actions' },
  scenarioControl: { ar: 'مهم في هذا السيناريو', en: 'Key for this scenario' },

  maxChargeCurrent: { ar: 'أقصى تيار شحن للبطارية', en: 'Max battery charge current' },
  acChargeCurrent: { ar: 'تيار الشحن من التيار المتناوب', en: 'AC charge current' },
  batteryComm: { ar: 'اتصال البطارية', en: 'Battery communication' },
  bmsCan: { ar: 'BMS (CAN)', en: 'BMS (CAN)' },
  voltageOnly: { ar: 'الجهد فقط', en: 'Voltage only' },
  genInputLimit: { ar: 'حد سحب المولِّد', en: 'Generator input limit' },
  off: { ar: 'معطّل', en: 'Off' },
  antiBackflow: { ar: 'منع التغذية العكسية إلى المولِّد', en: 'Anti-backflow to generator' },
  irradiance: { ar: 'الإشعاع الشمسي', en: 'Solar irradiance' },
  ambient: { ar: 'درجة الحرارة المحيطة', en: 'Ambient temperature' },
  gridAvailable: { ar: 'الكهرباء الوطنية موجودة', en: 'National grid on' },
  generatorRunning: { ar: 'المولِّد يعمل', en: 'Generator running' },
  criticalLoad: { ar: 'الأحمال الأساسية', en: 'Critical loads' },
  smartLoad: { ar: 'الأحمال الذكية (قابلة للفصل)', en: 'Smart loads (sheddable)' },
  genBreakerLimit: { ar: 'قاطع اشتراك المولِّد', en: 'Generator subscription breaker' },
  dcSpd: { ar: 'جهاز حماية الصواعق (SPD) للتيار المستمر', en: 'DC surge protective device (SPD)' },
  dcIsolator: { ar: 'قاطع عزل التيار المستمر', en: 'DC isolator' },
  batteryBreaker: { ar: 'قاطع البطارية', en: 'Battery breaker' },
  frameEarthing: { ar: 'تأريض الهياكل', en: 'Frame earthing' },
  atsInterlock: { ar: 'مفتاح التحويل التلقائي (ATS)', en: 'ATS / interlock' },
  resetGenBreaker: { ar: 'إعادة تشغيل قاطع المولِّد', en: 'Reset generator breaker' },
  resetBatteryBreaker: { ar: 'إعادة تشغيل قاطع البطارية', en: 'Reset battery breaker' },
  repairInverter: { ar: 'إصلاح الإنفرتر', en: 'Repair inverter' },
  simulateSurge: { ar: 'محاكاة صاعقة', en: 'Simulate lightning surge' },
  surgeDamaged: { ar: 'الصاعقة أتلفت دخل الألواح في الإنفرتر!', en: 'The surge destroyed the inverter PV input!' },
  surgeAbsorbed: { ar: 'جهاز الحماية امتص الصاعقة بأمان.', en: 'The SPD absorbed the surge safely.' },
  surgeNoSpd: { ar: 'السبب: لا يوجد جهاز حماية.', en: 'Reason: no SPD installed.' },
  surgeUnderrated: { ar: 'السبب: جهد جهاز الحماية أقل من المطلوب.', en: 'Reason: the SPD is underrated.' },
  surgeNotEarthed: { ar: 'السبب: جهاز الحماية بلا تأريض.', en: 'Reason: the SPD has no earth path.' },

  // Readings
  mode: { ar: 'وضع التشغيل', en: 'Mode' },
  modeGrid: { ar: 'الشبكة الوطنية', en: 'National grid' },
  modeGenerator: { ar: 'المولِّد', en: 'Generator' },
  modeOffGrid: { ar: 'بطارية وألواح', en: 'Battery + PV' },
  modeOutputOff: { ar: 'الخرج مطفأ', en: 'Output off' },
  loadPower: { ar: 'قدرة الأحمال', en: 'Load power' },
  acChargePower: { ar: 'قدرة الشحن من التيار المتناوب', en: 'AC charging power' },
  pvPower: { ar: 'قدرة الألواح', en: 'PV power' },
  curtailed: { ar: 'طاقة مهدورة (مقيّدة)', en: 'Curtailed' },
  cellTemp: { ar: 'حرارة الخلايا الشمسية', en: 'PV cell temperature' },
  soc: { ar: 'نسبة الشحن', en: 'State of charge' },
  voltage: { ar: 'الجهد', en: 'Voltage' },
  current: { ar: 'التيار', en: 'Current' },
  temperature: { ar: 'الحرارة', en: 'Temperature' },
  cellDelta: { ar: 'فرق جهد الخلايا', en: 'Cell voltage difference' },
  cells: { ar: 'جهود الخلايا الـ 16', en: '16 cell voltages' },
  charging: { ar: 'الشحن', en: 'Charging' },
  discharging: { ar: 'التفريغ', en: 'Discharging' },
  allowed: { ar: 'مسموح', en: 'allowed' },
  blocked: { ar: 'ممنوع', en: 'blocked' },
  ccl: { ar: 'حد الشحن من الـ BMS', en: 'BMS charge limit' },
  breakerHeat: { ar: 'حرارة القاطع', en: 'Breaker heat' },
  tripped: { ar: 'مفصول', en: 'Tripped' },
  frequency: { ar: 'التردد', en: 'Frequency' },
  loading: { ar: 'نسبة التحميل', en: 'Loading' },
  grid: { ar: 'الشبكة', en: 'Grid' },
  gridOff: { ar: 'مقطوعة', en: 'Off' },
  faults: { ar: 'الأعطال والإنذارات', en: 'Faults and alarms' },
  noFaults: { ar: 'لا توجد أعطال', en: 'No faults' },
  audit: { ar: 'تدقيق السلامة IEC', en: 'IEC safety audit' },
  auditPassed: { ar: 'ناجح', en: 'Passed' },
  auditFailed: { ar: 'فاشل', en: 'Failed' },
  pass: { ar: 'ناجح', en: 'Pass' },
  warning: { ar: 'تنبيه', en: 'Warning' },
  fail: { ar: 'فاشل', en: 'Fail' },
  events: { ar: 'آخر الأحداث', en: 'Recent events' },
  raised: { ar: 'ظهر', en: 'raised' },
  cleared: { ar: 'زال', en: 'cleared' },
  inverterDamaged: { ar: 'الإنفرتر تالف', en: 'Inverter damaged' },

  // Tutor
  tutorProgress: { ar: 'التقدم', en: 'Progress' },
  showHint: { ar: 'أعطني تلميحاً', en: 'Give me a hint' },
  hint: { ar: 'تلميح', en: 'Hint' },
  correct: { ar: 'إجابة صحيحة', en: 'Correct' },
  notQuite: { ar: 'ليس تماماً، فكّر مرة أخرى', en: 'Not quite. Think again' },
  taskLabel: { ar: 'مهمة عملية', en: 'Hands-on task' },
  watchLabel: { ar: 'راقب', en: 'Observe' },
  holdProgress: { ar: 'مدة الاستقرار', en: 'Holding' },
  waitingForCondition: { ar: 'بانتظار تحقق الشرط في المحاكاة…', en: 'Waiting for the condition in the simulation…' },
  summaryLabel: { ar: 'الخلاصة', en: 'Summary' },
  restartTutor: { ar: 'إعادة السيناريو', en: 'Restart scenario' },
  nextScenario: { ar: 'السيناريو التالي', en: 'Next scenario' },
  rules: { ar: 'القواعد', en: 'Rules' },

  // Welcome and consent
  welcomeTitle: { ar: 'أهلاً بك في SolarMind-XR', en: 'Welcome to SolarMind-XR' },
  welcomeIntro: {
    ar: 'مختبر تدريبي تتعلم فيه تشغيل منظومات الطاقة الشمسية الهجينة وتشخيص أعطالها بأمان. لقياس أثر البرنامج، نطلب موافقتك على مشاركة إحصائيات مجهولة الهوية. التدريب يعمل بالكامل سواء وافقت أم لا.',
    en: 'A training lab where you learn to run hybrid solar systems and diagnose their faults safely. To measure the programme’s impact, we ask whether you agree to share anonymous statistics. Training works fully either way.',
  },
  welcomeWhat: { ar: 'ماذا نجمع؟', en: 'What do we collect?' },
  collectId: { ar: 'رقم عشوائي لهذا الجهاز، غير مرتبط بك', en: 'A random number for this device, not linked to you' },
  collectGender: { ar: 'الجنس، إذا اخترت ذكره', en: 'Gender, if you choose to give it' },
  collectCohort: { ar: 'رمز الدفعة، إذا أدخلته', en: 'Cohort code, if you enter one' },
  collectResults: {
    ar: 'نتائج السيناريوهات: درجة الفهم، الإكمال، المدة، وCO₂ المُتجنَّب',
    en: 'Scenario results: mastery score, completion, duration and CO₂ avoided',
  },
  collectNever: {
    ar: 'لا نجمع أبداً: الاسم، البريد الإلكتروني، رقم الهاتف أو الموقع.',
    en: 'We never collect your name, email, phone number or location.',
  },
  genderQuestion: { ar: 'الجنس (اختياري، لقياس هدف مشاركة الإناث)', en: 'Gender (optional, to measure the female participation target)' },
  genderFemale: { ar: 'أنثى', en: 'Female' },
  genderMale: { ar: 'ذكر', en: 'Male' },
  genderSkip: { ar: 'أفضّل عدم الإجابة', en: 'Prefer not to say' },
  cohortLabel: { ar: 'رمز الدفعة (اختياري، يعطيه المدرّب)', en: 'Cohort code (optional, from your trainer)' },
  cohortPlaceholder: { ar: 'مثال: PILOT-BAGHDAD-01', en: 'e.g. PILOT-BAGHDAD-01' },
  cohortInvalid: {
    ar: 'الرمز غير صحيح. تأكد منه مع المدرّب، أو امسحه وابدأ بدونه.',
    en: 'This code is not valid. Check it with your trainer, or clear it and start without one.',
  },
  cohortUnchecked: {
    ar: 'لا يمكن التحقق من الرمز الآن (بدون اتصال)، سيُتحقق منه عند الإرسال.',
    en: 'The code cannot be checked right now (offline); it will be checked when sent.',
  },
  startSharing: { ar: 'ابدأ وشارك إحصائيات مجهولة', en: 'Start and share anonymous statistics' },
  startWithout: { ar: 'ابدأ بدون مشاركة', en: 'Start without sharing' },
  checking: { ar: 'جارٍ التحقق…', en: 'Checking…' },

  // Impact tab
  tabImpact: { ar: 'الأثر', en: 'Impact' },
  impactTitle: { ar: 'بيانات الأثر العامة', en: 'Public impact data' },
  impactLiveNote: {
    ar: 'أرقام حية مجمّعة من كل المتدربين المشاركين، بدون أي بيانات شخصية.',
    en: 'Live aggregate figures from all participating trainees, with no personal data.',
  },
  impactOff: {
    ar: 'الإحصائيات العامة غير موصولة في هذه النسخة. المحاكي والمرشد يعملان بالكامل.',
    en: 'Public statistics are not connected in this build. The simulator and tutor work fully.',
  },
  impactMockNote: {
    ar: 'وضع تجريبي: البيانات محفوظة في هذه الصفحة فقط ولا تُرسل لأي خادم.',
    en: 'Demo mode: data stays in this page only and is not sent to any server.',
  },
  impactTrainees: { ar: 'إجمالي المتدربين', en: 'Total trainees' },
  impactVerified: { ar: 'متدربون موثّقون (برمز دفعة)', en: 'Verified trainees (with cohort code)' },
  impactFemaleLive: { ar: 'مشاركة الإناث', en: 'Female participation' },
  impactHidden: { ar: 'تظهر بعد 5 إجابات (لحماية الخصوصية)', en: 'Shown after 5 answers (to protect privacy)' },
  impactAvgMastery: { ar: 'متوسط درجة الفهم', en: 'Average mastery' },
  impactCompleted: { ar: 'سيناريوهات مكتملة', en: 'Scenarios completed' },
  impactCo2Total: { ar: 'CO₂ المُتجنَّب (كل المتدربين)', en: 'CO₂ avoided (all trainees)' },
  impactTarget: { ar: 'الهدف', en: 'Target' },
  impactUpdated: { ar: 'آخر تحديث', en: 'Last updated' },
  impactLoading: { ar: 'جارٍ تحميل الإحصائيات…', en: 'Loading statistics…' },
  syncStatus: { ar: 'حالة المزامنة', en: 'Sync status' },
  syncPending: { ar: 'سجلات بانتظار الإرسال', en: 'Records waiting to be sent' },
  syncOnline: { ar: 'متصل', en: 'Online' },
  syncOffline: { ar: 'بدون اتصال: البيانات محفوظة وستُرسل لاحقاً', en: 'Offline: data is saved and will be sent later' },
  yourParticipation: { ar: 'مشاركتك', en: 'Your participation' },
  sharingOn: { ar: 'تشارك إحصائيات مجهولة', en: 'Sharing anonymous statistics' },
  sharingOff: { ar: 'لا تشارك إحصائيات', en: 'Not sharing statistics' },
  newTrainee: { ar: 'متدرب جديد على هذا الجهاز', en: 'New trainee on this device' },
  newTraineeHint: {
    ar: 'للأجهزة المشتركة في المختبرات: يمسح اختيارات هذا الجهاز وتقدمه حتى يبدأ المتدرب التالي من جديد.',
    en: 'For shared lab computers: clears this device’s choices and progress so the next trainee starts fresh.',
  },
  deleteMyData: { ar: 'احذف بياناتي من الخادم', en: 'Delete my data from the server' },
  deleted: { ar: 'تم حذف بياناتك وإيقاف المشاركة.', en: 'Your data was deleted and sharing is off.' },
  deleteFailed: {
    ar: 'أُوقفت المشاركة، لكن تعذّر الحذف من الخادم الآن (لا اتصال، أو أُعيد تحميل الصفحة فزال رمز الحذف من الذاكرة). يمكنك طلب الحذف من المدرّب.',
    en: 'Sharing is off, but the server copy could not be deleted right now (offline, or the page was reloaded and the delete code was forgotten). You can ask your trainer to delete it.',
  },
  privacyTitle: { ar: 'الخصوصية', en: 'Privacy' },
  privacySummary: {
    ar: 'لا يستطيع أحد قراءة السجلات الفردية من الموقع؛ تُنشر الأرقام المجمّعة فقط، وتُخفى النسب عندما يقل عدد المشاركين عن 5. الرقم العشوائي محفوظ على جهازك فقط، ويمكنك حذف بياناتك من هذه الصفحة ما دامت مفتوحة، وبعد ذلك عن طريق المدرّب.',
    en: 'No one can read individual records from the website; only aggregate figures are published, and percentages are hidden when fewer than 5 people contribute. The random number is stored on your device only. You can delete your data from this page while it is open, and after that through your trainer.',
  },
} as const satisfies Record<string, Localized>;

export type StringKey = keyof typeof STRINGS;

interface LangContextValue {
  lang: Lang;
  dir: 'rtl' | 'ltr';
  setLang: (lang: Lang) => void;
  t: (key: StringKey) => string;
  pick: (text: Localized) => string;
}

const LangContext = createContext<LangContextValue | null>(null);
const STORAGE_KEY = 'solarmind.lang';

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'ar' || saved === 'en') return saved;
  } catch {
    // Storage can be unavailable (private mode); fall back to Arabic.
  }
  return 'ar';
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors.
    }
  }, [lang]);

  const setLang = useCallback((next: Lang) => setLangState(next), []);
  const value = useMemo<LangContextValue>(
    () => ({
      lang,
      dir: lang === 'ar' ? 'rtl' : 'ltr',
      setLang,
      t: (key) => STRINGS[key][lang],
      pick: (text) => text[lang],
    }),
    [lang, setLang],
  );
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang(): LangContextValue {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('useLang must be used inside LangProvider');
  return ctx;
}

/** Formats a number with fixed decimals using Western digits (standard on engineering displays). */
export function fmt(value: number, decimals = 0): string {
  return value.toFixed(decimals);
}
