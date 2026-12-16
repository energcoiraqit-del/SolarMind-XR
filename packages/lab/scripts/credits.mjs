#!/usr/bin/env node
/**
 * Builds public/credits.html (the served Arabic licence register, «سجل التراخيص») from ASSET-CREDITS.md.
 *
 *   node scripts/credits.mjs          write public/credits.html
 *   node scripts/credits.mjs --check  exit 1 if public/credits.html is out of date
 *
 * The lab build runs it first, and test/assets.test.ts checks that the committed page is in sync and that
 * every gallery entry carries the short credit line made by `shortCredit()` below.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const CREDITS_MD = join(ROOT, 'ASSET-CREDITS.md');
export const CREDITS_HTML = join(ROOT, 'public', 'credits.html');

/** Licence name in ASSET-CREDITS.md → Arabic label and the licence deed. */
const LICENCES = {
  'CC BY 4.0': { ar: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  'CC BY 3.0': { ar: 'CC BY 3.0', url: 'https://creativecommons.org/licenses/by/3.0/' },
  'CC BY 2.0': { ar: 'CC BY 2.0', url: 'https://creativecommons.org/licenses/by/2.0/' },
  CC0: { ar: 'CC0', url: 'https://creativecommons.org/publicdomain/zero/1.0/' },
  'Public domain': { ar: 'ملكية عامة', url: 'https://creativecommons.org/publicdomain/mark/1.0/' },
};

/** The team is named generically outside the About screen (Energco appears only there). */
const TEAM_AR = 'فريق مشروع SolarMind-XR';
/** Copyright holder of the project's own work: the registered legal name (Latin letters), trading as Renewable Energy Power of Iraq. */
const HOLDER_AR = `TAQAT ALIRAQ ALMUTAJADEDA COMPANY FOR TRADING AND MAINTENANCE OF AIR CONDITIONING AND ELECTRICAL SYSTEMS LTD (${TEAM_AR})`;

const stripTicks = (s) => s.replace(/`/g, '').trim();

/**
 * Image rows of the `items/` and `textures/` tables:
 * { path, source, author, licence, link, note, kind: 'drawing' | 'team' | 'third' }.
 */
export function parseCredits(md) {
  const out = [];
  for (const line of md.split(/\r?\n/)) {
    const m = /^\|\s*`((?:items|textures)\/[^`]+\.(?:jpe?g|png|webp))`\s*\|(.*)\|\s*$/i.exec(line);
    if (!m) continue;
    const cells = m[2].split('|').map((c) => c.trim());
    if (cells.length < 5) continue;
    const [source, author, licenceRaw, link, ...rest] = cells;
    const licence = licenceRaw.replace(/\*/g, '').trim();
    const kind = /own drawing/i.test(author) ? 'drawing' : /^(Renewable Energy Power of Iraq|TAQAT ALIRAQ ALMUTAJADEDA)/i.test(author) ? 'team' : 'third';
    out.push({ path: m[1], source: stripTicks(source), author: author.trim(), licence, link: /^https?:\/\//.test(link) ? link : '', note: rest.join(' | '), kind });
  }
  return out;
}

/**
 * A Commons account that carries a maker's name is not shown (no brands in the lab): rows whose note says
 * "manufacturer account" are credited to the Commons account generically. Such files are CC0, which needs no attribution.
 */
const COMMONS_ACCOUNT_AR = 'حساب على ويكيميديا كومنز';
const isMakerAccount = (r) => /manufacturer account/i.test(r.note);

/** Author without trailing remarks in brackets, e.g. "Jimbob82 (at en.wikipedia.org)" → "Jimbob82". */
const shortAuthor = (r) => (isMakerAccount(r) ? COMMONS_ACCOUNT_AR : r.author.replace(/\s*\([^)]*\)\s*$/, '').trim());

export const licenceAr = (l) => LICENCES[l]?.ar ?? l;
export const licenceUrl = (l) => LICENCES[l]?.url ?? '';

/** The short credit line shown under a photo in the viewer. */
export function shortCredit(row) {
  if (row.kind === 'drawing') return `رسم المشروع — ${licenceAr(row.licence)}`;
  if (row.kind === 'team') return `تصوير: فريق المشروع — ${licenceAr(row.licence)}`;
  return `تصوير: ${shortAuthor(row)} — ${licenceAr(row.licence)}`;
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function rowHtml(r) {
  const author = r.kind !== 'third' ? TEAM_AR : isMakerAccount(r) ? COMMONS_ACCOUNT_AR : r.author;
  // Commons file titles often carry brand or model names, so the page names them generically and links to the file page.
  const title = r.kind === 'third' ? 'صورة من ويكيميديا كومنز (العنوان الأصلي في صفحة المصدر)' : r.kind === 'drawing' ? `${r.source} (رسم المشروع)` : 'صورة التقطها فريق المشروع للجهاز';
  const url = licenceUrl(r.licence);
  const lic = url ? `<a href="${esc(url)}" rel="license noopener" target="_blank">${esc(licenceAr(r.licence))}</a>` : esc(licenceAr(r.licence));
  const src = r.link ? `<a href="${esc(r.link)}" rel="noopener" target="_blank">ويكيميديا كومنز</a>` : 'عمل المشروع';
  const img = r.path.startsWith('items/') ? `<a href="${esc(r.path)}" target="_blank"><img src="${esc(r.path)}" alt="" loading="lazy" width="96" height="72"></a>` : '';
  return `<tr><td class="th">${img}</td><td><b dir="auto">${esc(title)}</b><br><code dir="ltr">${esc(r.path)}</code></td><td dir="auto">${esc(author)}</td><td>${lic}</td><td>${src}</td></tr>`;
}

/**
 * 15/12/2026: software, models, pages and fonts the lab serves besides the photos (facts from ASSET-CREDITS.md and
 * the repository's NOTICE.md). [name, what it does in the lab, version, licence, copyright holder, source URL].
 */
const COMPONENTS = [
  ['multilingual-e5-small (نموذج الفهم الذكي)', 'يقارن معنى سؤال المتعلم بالفقرات المراجَعة داخل الجهاز، ولا يكتب نصاً. يُحمَّل (نحو ١٥٠ ميغابايت) فقط بعد اختيار المتعلم أو المدرّب. يرافقه نص الرخصة في `models/multilingual-e5-small/LICENSE.txt`', '`614241f622f53c4eeff9890bdc4f31cfecc418b3` (الإيداع المثبَّت)', 'MIT', 'Liang Wang وزملاؤه (Microsoft)، arXiv:2402.05672', 'https://huggingface.co/intfloat/multilingual-e5-small/tree/614241f622f53c4eeff9890bdc4f31cfecc418b3'],
  ['onnxruntime-web', 'يشغّل النموذج بتقنية WebAssembly داخل المتصفح، من خادم المختبر نفسه', '1.31.1', 'MIT', 'Copyright (c) Microsoft Corporation', 'https://github.com/microsoft/onnxruntime'],
  ['@huggingface/tokenizers', 'يقسّم السؤال إلى أجزاء الكلمات التي يفهمها النموذج', '0.2.0', 'Apache-2.0', 'Hugging Face', 'https://github.com/huggingface/tokenizers.js'],
  ['@webxr-input-profiles/assets', 'نماذج يدي المستخدم ووحدات التحكم في نظارة الواقع الافتراضي فقط (`xr-profiles/`)، وتمثّل وحدة التحكم التي يمسكها المستخدم نفسه', '1.0.20', 'MIT', 'Copyright (c) 2019 Amazon', 'https://github.com/immersive-web/webxr-input-profiles'],
  ['صفحات الشرح التفاعلية (`explainers/`)', 'النص والرسم والتفاعل من عمل فريق المشروع، وتضم مكتبة Anatomy kit (MIT، حقوق النشر 2026 Ryan) وخط Cairo', '—', 'CC BY 4.0', HOLDER_AR, ''],
  ['خط Cairo', 'خط واجهة المختبر وصفحة الإحصاءات وصفحات الشرح', '5.3.1', 'SIL OFL 1.1', 'Copyright 2009 The Cairo Project Authors', 'https://github.com/Gue3bara/Cairo'],
];
const SOFT_LICENCES = {
  MIT: 'https://opensource.org/license/mit',
  'Apache-2.0': 'https://www.apache.org/licenses/LICENSE-2.0',
  'SIL OFL 1.1': 'https://openfontlicense.org/',
  'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
};

function componentsHtml() {
  const rows = COMPONENTS.map(([name, what, version, lic, holder, url]) => {
    const l = SOFT_LICENCES[lic] ? `<a href="${esc(SOFT_LICENCES[lic])}" rel="license noopener" target="_blank">${esc(lic)}</a>` : esc(lic);
    const src = url ? `<a href="${esc(url)}" rel="noopener" target="_blank" dir="ltr">${esc(url.replace(/^https:\/\//, '').split('/').slice(0, 3).join('/'))}</a>` : 'عمل المشروع';
    const code = (t) => esc(t).replace(/`([^`]+)`/g, '<code dir="ltr" class="br">$1</code>');
    return `<tr><td><b dir="auto">${code(name)}</b><br>${code(what)}</td><td>${code(version)}</td><td dir="auto">${esc(holder)}</td><td>${l}</td><td>${src}</td></tr>`;
  });
  return `<h2>البرامج والنموذج وصفحات الشرح والخطوط (${COMPONENTS.length})</h2>
<div class="wrap"><table>
<thead><tr><th scope="col">المكوّن ودوره</th><th scope="col">الإصدار</th><th scope="col">صاحب الحقوق</th><th scope="col">الرخصة</th><th scope="col">المصدر</th></tr></thead>
<tbody>
${rows.join('\n')}
</tbody></table></div>
<p>نماذج وحدات التحكم في الواقع الافتراضي تمثّل وحدات تحكم حقيقية لأنها مأخوذة كما هي من مكتبة WebXR المفتوحة، وهذا استثناء موثَّق من قاعدة «لا علامات تجارية»: لا تظهر إلا داخل النظارة، وبوصفها وحدة التحكم التي يمسكها المستخدم نفسه.</p>`;
}

export function buildHtml(md) {
  const rows = parseCredits(md);
  const section = (prefix, heading) => {
    const list = rows.filter((r) => r.path.startsWith(prefix));
    return `<h2>${heading} (${list.length})</h2>
<div class="wrap"><table>
<thead><tr><th scope="col">صورة</th><th scope="col">العنوان والملف</th><th scope="col">المؤلف</th><th scope="col">الرخصة</th><th scope="col">المصدر</th></tr></thead>
<tbody>
${list.map(rowHtml).join('\n')}
</tbody></table></div>`;
  };
  return `<!DOCTYPE html>
<!-- Generated by packages/lab/scripts/credits.mjs from ASSET-CREDITS.md. Do not edit by hand. -->
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>سجل التراخيص: صور مختبر SolarMind</title>
<style>
@font-face{font-family:Cairo;font-weight:400;font-display:swap;src:url(stats/fonts/cairo-arabic-400-normal.woff2) format("woff2")}
@font-face{font-family:Cairo;font-weight:700;font-display:swap;src:url(stats/fonts/cairo-arabic-700-normal.woff2) format("woff2")}
body{font-family:Cairo,system-ui,sans-serif;margin:0;background:#f5f7f8;color:#1c2730;line-height:1.7}
main{max-width:1100px;margin:0 auto;padding:20px 16px 48px}
h1{font-size:26px;margin:8px 0}h2{font-size:20px;margin:28px 0 8px}
.wrap{overflow-x:auto}table{width:100%;border-collapse:collapse;background:#fff;font-size:15px}
th,td{border:1px solid #d5dde2;padding:6px 8px;text-align:start;vertical-align:top}th{background:#e8eef1}
td.th{width:100px}img{display:block;width:96px;height:72px;object-fit:cover;border-radius:4px}
code{font-size:12px;color:#55636e}code.br{word-break:break-all}a{color:#006a9e}
</style>
</head>
<body>
<main>
<h1>سجل التراخيص</h1>
<p>هذه قائمة بكل صورة ورسم في المختبر، ثم البرامج والنموذج والخطوط، مع المؤلف والرخصة والمصدر. صور الطرف الثالث مأخوذة من ويكيميديا كومنز برخص حرة (CC0 أو الملكية العامة أو CC BY)، وقد غطّينا فيها الأسماء التجارية وأرقام الطرازات وصغّرنا حجمها. أما الرسوم وصور الأجهزة التي صنعها فريق المشروع فمرخّصة برخصة CC BY 4.0.</p>
<p>شعار الشركة المطوِّرة علامة تجارية لا تشملها هذه الرخص.</p>
<p><a href="./">العودة إلى المختبر</a></p>
${section('items/', 'صور الأجهزة ورسومها')}
${section('textures/', 'خامات النماذج ثلاثية الأبعاد')}
${componentsHtml()}
</main>
</body>
</html>
`;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const html = buildHtml(readFileSync(CREDITS_MD, 'utf8'));
  if (process.argv.includes('--check')) {
    let cur = '';
    try { cur = readFileSync(CREDITS_HTML, 'utf8'); } catch { /* missing */ }
    if (cur !== html) { console.error('public/credits.html is out of date: run node scripts/credits.mjs'); process.exit(1); }
  } else {
    writeFileSync(CREDITS_HTML, html);
    console.log(`wrote ${CREDITS_HTML}`);
  }
}
