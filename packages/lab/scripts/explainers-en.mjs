/**
 * Builds the English explainers (public/explainers/en/<id>.html + <id>.js) from the Arabic ones
 * (public/explainers/<id>.html + <id>.js): same page, same drawing and logic, every Arabic string
 * swapped for its English twin below, and the page switched to lang="en" dir="ltr".
 * The page logic lives in the external <id>.js (loaded with <script type="module" src="./<id>.js">) so the
 * site CSP needs no 'unsafe-inline' in script-src; a string may sit in either file.
 *
 * Run after any change to an Arabic explainer:  node scripts/explainers-en.mjs
 * It fails if an Arabic string below is no longer in the page (so a changed sentence
 * cannot slip through untranslated) or if any Arabic letter is left in the output.
 * test/parity.test.ts rebuilds each page in memory and fails if the file on disk differs.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'explainers');
const b = (t) => `<bdi dir="ltr">${t}</bdi>`;

const COMMON = [
  ['استعمل أدوات التحكم أسفل الشكل', 'Use the controls below the figure'],
  ['aria-label="أدوات التحكم"', 'aria-label="Controls"'],
  ['aria-label="القراءات الحية"', 'aria-label="Live readings"'],
  ['جولة تلقائية: تعمل', 'Auto tour: on'],
  ['جولة تلقائية: متوقفة', 'Auto tour: off'],
  ['"الجولة: "', '"Tour: "'],
];

const PAGES = {
  'ats-transfer': [
    ['<title>مفتاح التحويل التلقائي</title>', '<title>Automatic transfer switch</title>'],
    ['كيف ينقل مفتاح التحويل التلقائي (ATS) المنزل بين الشبكة والمولد؟', 'How does an automatic transfer switch (ATS) move the house between the grid and the generator?'],
    [`وحدة التحكم تقيس جهد الشبكة (الجهد الاسمي ${b('230 V')}) باستمرار. ما دام الجهد بين ${b('195 V')} و${b('253 V')} (الحدود المضبوطة في الجهاز) يبقى المقبض على N (الوضع الطبيعي). إذا خرج الجهد عن هذا المدى ابتعد المقبض عن N: إلى R (الاحتياطي) إن كان المولد جاهزًا، وإلا إلى O ليحمي المنزل. وعندما يعود الجهد سليمًا ينتظر مهلة العودة ${b('10 s')} ثم يرجع إلى N. أما المدى الواسع المكتوب على بطاقة الجهاز فهو مدى الضبط المتاح، أي القيم التي يمكن أن نختار منها الحدود، وليس المدى المقبول لأجهزة المنزل.`,
      `The controller measures the grid voltage (nominal ${b('230 V')}) all the time. While the voltage stays between ${b('195 V')} and ${b('253 V')} (the limits set in the device), the handle stays on N (normal). If the voltage leaves this range, the handle moves away from N: to R (reserve) if the generator is ready, otherwise to O to protect the house. When the voltage is healthy again, the switch waits for the return delay of ${b('10 s')}, then goes back to N. The wide range printed on the device label is the setting range, that is, the values the limits can be chosen from; it is not the range that is safe for household appliances.`],
    ['data-corner="fig">شكل 2<', 'data-corner="fig">Fig. 2<'],
    ['data-corner="title">مفتاح التحويل التلقائي<', 'data-corner="title">Automatic transfer switch<'],
    ['شكل تفاعلي لمفتاح التحويل التلقائي', 'Interactive figure of the automatic transfer switch'],
    ['منصة تدريب عليها محوّل جهد متغير يمثل الشبكة، ومفتاح تحويل تلقائي فيه وحدة تحكم ومفتاح ثلاثي الأوضاع (N و O و R) بمقبض دوّار، ومولد كهربائي، ولوحة منزل فيها قواطع ومصابيح.',
      'A training stand with a variable transformer that stands for the grid, an automatic transfer switch with a controller and a three-position switch (N, O and R) with a rotary handle, a generator, and a house distribution board with breakers and lamps.'],
    ['<label>جهد الشبكة<', '<label>Grid voltage<'],
    ['المولد: متوقف', 'Generator: off'],
    ['المولد: يعمل', 'Generator: running'],
    ['</i>جهد الشبكة</b>', '</i>Grid voltage</b>'],
    ['</i>جهد المولد</b>', '</i>Generator voltage</b>'],
    ['</i>المنزل</b>', '</i>House</b>'],
    ['<b>مهلة العودة</b>', '<b>Return delay</b>'],
    [`المقبض الدوّار في وسط المفتاح يبين وضعه: الوضع N يصل المنزل بالشبكة (الأزرق)، والوضع O يفصله عن المصدرين، والوضع R يصله بالمولد (البرتقالي). لا يصل المفتاح المصدرين معًا أبدًا، فهو يمر دائمًا بالوضع O. يبدأ التحويل بعد ${b('1 s')} من خروج الجهد عن المدى، ويحتاج المولد ${b('3 s')} ليستقر جهده قبل أن يُوصل. مؤشر المحوّل على اليسار يمثل جهد الشبكة، والقوس الأخضر هو المدى المقبول ${b('195–253 V')}.`,
      `The rotary handle in the middle of the switch shows its position: N connects the house to the grid (blue), O disconnects it from both sources, and R connects it to the generator (orange). The switch never connects both sources at once: it always passes through O. Transfer starts ${b('1 s')} after the voltage leaves the range, and the generator needs ${b('3 s')} for its voltage to settle before it is connected. The dial on the transformer at the left shows the grid voltage, and the green arc is the acceptable range ${b('195–253 V')}.`],
    [`مهلة العودة في الجهاز ${b('10 s')}، وتجري في الشكل أسرع مرتين (${b('5 s')} من الزمن الحقيقي). حدود الجهد والمهل قابلة للضبط في الأجهزة الحقيقية؛ القيم هنا للتعليم.`,
      `The device's return delay is ${b('10 s')}; the figure runs it twice as fast (${b('5 s')} of real time). Voltage limits and delays are adjustable on real devices; the values here are for teaching.`],
    ['الوضع الطبيعي: الشبكة سليمة والمقبض على N', 'Normal: the grid is healthy and the handle is on N'],
    ['هبط جهد الشبكة إلى 150 V تحت الحد 195 V ولا مولد: المقبض إلى O ليحمي المنزل', 'Grid voltage fell to 150 V, below the 195 V limit, and no generator: the handle goes to O to protect the house'],
    ['تشغيل المولد: بعد استقرار جهده ينتقل المقبض إلى R', 'Generator started: once its voltage settles, the handle moves to R'],
    ['عاد جهد الشبكة: مهلة العودة 10 s ثم الرجوع إلى N', 'Grid voltage is back: 10 s return delay, then back to N'],
    ['جهد مرتفع 270 V فوق الحد 253 V: التحويل إلى R', 'High voltage, 270 V, above the 253 V limit: transfer to R'],
    ['عاد الجهد إلى المدى: انتظار المهلة ثم N', 'Voltage back in range: wait for the delay, then N'],
    ['إيقاف المولد والمنزل على الشبكة', 'Generator stopped, the house is on the grid'],
    ['يعود المقبض إلى N', 'Handle returning to N'],
    ['يتحول المقبض إلى R', 'Handle transferring to R'],
    ['يفصل المقبض إلى O', 'Handle disconnecting to O'],
    ['الوضع الطبيعي: الشبكة تغذي المنزل', 'Normal: the grid supplies the house'],
    ['`الجهد ${pv} V خارج المدى`', '`Voltage ${pv} V out of range`'],
    ['`الشبكة سليمة: العودة بعد ${Math.ceil(out.waiting)} s`', '`Grid healthy: returning in ${Math.ceil(out.waiting)} s`'],
    ['الاحتياطي: المولد يغذي المنزل', 'Reserve: the generator supplies the house'],
    ['المقبض على O: المولد يبدأ', 'Handle on O: generator starting'],
    ['`المقبض على O: العودة بعد ${Math.ceil(out.waiting)} s`', '`Handle on O: returning in ${Math.ceil(out.waiting)} s`'],
    ['المقبض على O: لا مصدر صالح', 'Handle on O: no healthy source'],
  ],
  'hybrid-flow': [
    ['<title>تدفق الطاقة في العاكس الهجين</title>', '<title>Power flow in a hybrid inverter</title>'],
    ['كيف يوزّع العاكس الهجين الطاقة؟', 'How does a hybrid inverter share out the energy?'],
    [`عاكس هجين بقدرة ${b('6 kW')} نُزع غطاؤه الأمامي. تدخل طاقة الألواح من اليسار إلى مرحلة تتبّع نقطة القدرة القصوى (MPPT)، ثم إلى ناقل التيار المستمر (المكثفات الأربعة)، ومنه إلى البطارية أو إلى جسر العاكس الذي يغذي المنزل ويتبادل الطاقة مع الشبكة.`,
      `A ${b('6 kW')} hybrid inverter with its front cover removed. PV power enters from the left into the maximum power point tracking (MPPT) stage, then into the DC bus (the four capacitors), and from there to the battery or to the inverter bridge, which supplies the house and exchanges power with the grid.`],
    ['data-corner="fig">شكل 1<', 'data-corner="fig">Fig. 1<'],
    ['data-corner="title">تدفق الطاقة في العاكس الهجين<', 'data-corner="title">Power flow in a hybrid inverter<'],
    ['شكل تفاعلي للعاكس الهجين', 'Interactive figure of the hybrid inverter'],
    ['منصة تدريب عليها لوح شمسي تحت مصباح، وعاكس هجين بقدرة 6 kW نُزع غطاؤه، وبطارية ليثيوم 51.2 V، وصندوق ربط بالشبكة فيه مقياس تيار ومفتاح عزل، وحمل منزلي فيه مصابيح ومقبض. خطوط متحركة على قضبان النحاس تبين اتجاه الطاقة ومقدارها.',
      'A training stand with a PV module under a lamp, a 6 kW hybrid inverter with its cover removed, a 51.2 V lithium battery, a grid connection box with a current meter and an isolator, and a household load with lamps and a control knob. Moving lines on the copper busbars show the direction and size of the power flow.'],
    ['<label>شدة الشمس<', '<label>Sunlight<'],
    ['<label>حمل المنزل<', '<label>House load<'],
    ['الشبكة: موصولة', 'Grid: connected'],
    ['الشبكة: مقطوعة', 'Grid: outage'],
    ['</i>الألواح</b>', '</i>PV</b>'],
    ['</i>البطارية</b>', '</i>Battery</b>'],
    ['</i>الشبكة</b>', '</i>Grid</b>'],
    ['</i>حمل المنزل</b>', '</i>House load</b>'],
    [`الخطوط المتقطعة المتحركة فوق قضبان النحاس تتجه مع الطاقة، وتسرع كلما زادت القدرة: الأصفر طاقة الألواح، والأخضر البطارية، والأزرق الشبكة، والداكن تيار متناوب إلى المنزل. تبدأ الألواح بتغذية المنزل، ويشحن الفائض البطارية حتى حد الشحن المضبوط في العاكس (${b('90 A')}، نحو 0.5C)، وهو أقل من حد نظام إدارة البطارية (BMS) وهو ${b('100 A')}، فإن بقي فائض صُدّر إلى الشبكة إذا وافقت جهة تشغيل الشبكة على التصدير، وإلا يُضبط العاكس على صفر تصدير فيقلّص إنتاج الألواح. وحد التفريغ مضبوط أيضاً على ${b('90 A')}. إذا زاد تيار الشبكة على ${b('50 A')}، أو زاد الحمل على قدرة العاكس (${b('6 kW')}) أو على ما تعطيه الألواح والبطارية عند انقطاع الشبكة، فصل العاكس وأضاء المصباح الأحمر، ثم يعود بعد 3 ثوانٍ من زوال السبب.`,
      `The moving dashed lines on the copper busbars follow the power and move faster as the power rises: yellow is PV power, green the battery, blue the grid, and dark the AC supply to the house. The PV modules supply the house first; the surplus charges the battery up to the charge limit set in the inverter (${b('90 A')}, about 0.5C), which is below the battery management system (BMS) limit of ${b('100 A')}. Any surplus left is exported to the grid if the grid operator allows export; otherwise the inverter is set to zero export and curtails the PV output. The discharge limit is also set to ${b('90 A')}. If the grid current goes above ${b('50 A')}, or the load goes above the inverter rating (${b('6 kW')}) or above what the PV and battery can give during a grid outage, the inverter trips and the red lamp lights; it restarts 3 seconds after the cause is cleared.`],
    [`أرقام تعليمية مبسطة: الألواح ${b('9 kWp')}، والبطارية ${b('51.2 V')} بسعة ${b('200 Ah')}، والشبكة ${b('230 V')}، ولا تُحسب الفواقد. يجري زمن الشحن في الشكل أسرع من الواقع 60 مرة.`,
      `Simplified teaching numbers: PV array ${b('9 kWp')}, battery ${b('51.2 V')} ${b('200 Ah')}, grid ${b('230 V')}, losses not counted. Charging time in the figure runs 60 times faster than in reality.`],
    ['الصباح: الألواح تغذي المنزل والفائض يشحن البطارية', 'Morning: PV supplies the house and the surplus charges the battery'],
    ['الظهر: الشحن عند الحد المضبوط 90 A والباقي يُصدَّر', 'Noon: charging at the set limit of 90 A and the rest is exported'],
    ['غيوم وحمل أكبر: البطارية تساعد الألواح', 'Clouds and a bigger load: the battery helps the PV'],
    ['ليلًا مع انقطاع الشبكة: البطارية وحدها تغذي المنزل', 'Night with a grid outage: the battery alone supplies the house'],
    ['حمل 8 kW أكبر من قدرة العاكس 6 kW: فصل', '8 kW load, above the 6 kW inverter rating: trip'],
    ['عادت الشبكة وخفّ الحمل', 'The grid is back and the load is lighter'],
    ['حمل 19 kW: تيار الشبكة يتجاوز 50 A فيفصل العاكس', '19 kW load: grid current goes above 50 A, so the inverter trips'],
    ['زال السبب فعاد التشغيل', 'Cause cleared, running again'],
    ['فصل: تيار الشبكة تجاوز 50 A', 'Trip: grid current above 50 A'],
    ['فصل: الحمل أكبر من 6 kW', 'Trip: load above 6 kW'],
    ['فصل: البطارية عند حدها الأدنى', 'Trip: battery at its low limit'],
    ['فصل: تيار التفريغ تجاوز الحد المضبوط 90 A', 'Trip: discharge current above the set limit of 90 A'],
    ['الشحن عند الحد المضبوط 90 A', 'Charging at the set limit of 90 A'],
    ['شحن البطارية وتصدير الفائض', 'Charging the battery and exporting the surplus'],
    ['"الفائض يشحن البطارية"', '"The surplus charges the battery"'],
    ['البطارية ممتلئة: تصدير الفائض', 'Battery full: exporting the surplus'],
    ['البطارية والشبكة تغذيان المنزل', 'Battery and grid supply the house'],
    ['"البطارية تغذي المنزل"', '"The battery supplies the house"'],
    ['"الشبكة تغذي المنزل"', '"The grid supplies the house"'],
    ['"الألواح تغذي المنزل"', '"PV supplies the house"'],
    ['"لا حمل"', '"No load"'],
  ],
};

const ARABIC = /\p{Script=Arabic}/u;
/** Explainer ids that have a translation table. */
export const EXPLAINER_IDS = Object.keys(PAGES);

/** The English page and script built from the Arabic ones, or the problems that stop them. */
export function buildEnglish(id, arabicHtml, arabicJs) {
  const own = PAGES[id];
  if (!own) return { errors: [`${id}: no translation table in scripts/explainers-en.mjs`] };
  const errors = [];
  const head = '<html lang="ar" dir="rtl">';
  if (!arabicHtml.includes(head)) return { errors: [`${id}: missing ${head}`] };
  if (typeof arabicJs !== 'string') return { errors: [`${id}: missing the page script ${id}.js`] };
  let html = arabicHtml.replace(head, '<html lang="en" dir="ltr">');
  let js = arabicJs;
  // Longest first, so a short label never cuts into a longer sentence that contains it.
  for (const [ar, en] of [...own, ...COMMON].sort((x, y) => y[0].length - x[0].length)) {
    if (!html.includes(ar) && !js.includes(ar)) { errors.push(`${id}: Arabic text not found (changed?): ${ar.slice(0, 80)}`); continue; }
    html = html.split(ar).join(en);
    js = js.split(ar).join(en);
  }
  // Cheap check first: the "where" regex is slow over the long base64 font lines.
  for (const [name, text] of [[`${id}.html`, html], [`${id}.js`, js]]) {
    if (!ARABIC.test(text)) continue;
    const left = text.split('\n').filter((l) => ARABIC.test(l)).flatMap((l) => l.match(/[^<>"`]*\p{Script=Arabic}[^<>"`]*/gu) ?? []);
    errors.push(`${name}: untranslated Arabic left:\n  ${left.map((x) => x.trim()).join('\n  ')}`);
  }
  return errors.length ? { errors } : { html, js, errors };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  let failed = false;
  for (const id of EXPLAINER_IDS) {
    const { html, js, errors } = buildEnglish(id, readFileSync(join(DIR, `${id}.html`), 'utf8'), readFileSync(join(DIR, `${id}.js`), 'utf8'));
    if (errors.length) { console.error(errors.join('\n')); failed = true; continue; }
    mkdirSync(join(DIR, 'en'), { recursive: true });
    writeFileSync(join(DIR, 'en', `${id}.html`), html);
    writeFileSync(join(DIR, 'en', `${id}.js`), js);
    console.log(`wrote public/explainers/en/${id}.html and ${id}.js`);
  }
  if (failed) process.exit(1);
}
