/*
 * Public training statistics page. Plain JavaScript, no dependencies.
 * Calls the public database function get_public_stats_v2 (aggregates only,
 * groups under 5 hidden) with the anon key from config.js, every 60 seconds.
 * Without a config it shows an honest "not connected yet" state and demo
 * numbers labelled as demo data. With ?demo=1 it shows the same demo numbers
 * even when a config is present, and then fetches nothing at all: demo and real
 * numbers are never shown together. Demo numbers come from demo.js
 * (synthetic, generated in the page, no network) and always carry a banner.
 */
(function () {
  'use strict';

  var REFRESH_MS = 60000;
  var cfg = window.SOLARMIND_STATS_CONFIG || {};
  var url = String(cfg.supabaseUrl || '').replace(/\/+$/, '');
  var key = String(cfg.anonKey || '');
  var connected = !!(url && key);
  // Demo mode: ?demo=1, or no database configured yet. Decided once; it never changes while the page is open.
  var DEMO_LIB = window.SolarMindStatsDemo || null;
  var FORCED = new URLSearchParams(location.search).get('demo') === '1';
  var MODE = DEMO_LIB ? DEMO_LIB.mode(location.search, cfg) : { demo: FORCED || !connected, forced: FORCED, connected: connected };
  var demoMode = MODE.demo;

  // ---- Language (Arabic default, English with ?lang=en). Every label on the page comes from STR. ----
  var LANG = /^en\b/i.test(new URLSearchParams(location.search).get('lang') || '') ? 'en' : 'ar';
  var STR = {
    ar: {
      title: 'إحصاءات التدريب العامة | SolarMind-XR',
      description: 'إحصاءات عامة مجمَّعة لتدريب الشباب في مختبر الطاقة الشمسية الافتراضي SolarMind-XR.',
      locale: 'ar-u-nu-latn',
      switchLabel: 'English', switchLang: 'en',
      demoMark: 'بيانات تجريبية',
      demoBannerTitle: 'بيانات تجريبية للعرض فقط — ليست نتائج حقيقية',
      demoBannerText: 'أرقام مُولَّدة داخل الصفحة لعرض شكلها فقط، ولا تُستخدم في أي تقرير.',
      demoBannerAlt: 'Demo data for illustration only — not real results',
      demoBannerAltLang: 'en',
      tableShow: 'عرض البيانات جدولًا',
      colAge: 'الفئة العمرية',
      colGov: 'المحافظة',
      colTrainees: 'عدد المتدرّبين',
      colShare: 'النسبة من المتدرّبين الموثّقين',
      kicker: 'SolarMind-XR · مختبر الطاقة الشمسية الافتراضي',
      h1: 'إحصاءات التدريب العامة',
      lead: 'أرقام حيّة مجمَّعة عن تدريب الشباب في المختبر، تتحدّث تلقائيًا كل دقيقة.',
      loading: 'جارٍ التحميل…',
      keyFigures: 'الأرقام الرئيسية',
      traineesVerified: 'المتدرّبون الموثّقون (في صفوف بإشراف مدرّب)',
      traineesLegacy: 'المتدرّبون (غير مُتحقَّق منهم)',
      femaleH: 'نسبة الإناث',
      femaleSub: 'من المتدرّبين الذين أجابوا عن الجنس',
      scenH: 'السيناريوهات المحلولة',
      scenSub: 'أعطال إعدادات العاكس التي حُلّت',
      scopeVerified: 'في صفوف بإشراف مدرّب فقط',
      firstTryH: 'الحلّ من المحاولة الأولى',
      firstTrySub: 'من السيناريوهات المحلولة',
      itemsH: 'المعدّات التي فُهمت',
      itemsSub: 'بطاقات معدّات أكّد المتدرّب فهمها',
      checkH: 'أسئلة الفهم الصحيحة',
      checkLine: 'من المحاولة الأولى، بعد شرح كل قطعة',
      answers: ' ({n} إجابة)',
      quizH: 'مكسب التعلّم (الاختبار القبلي والبعدي)',
      quizSub: 'يُحسب التحسّن فقط للمتدرّب نفسه في الصف نفسه، إذا أدّى الاختبارين كليهما.',
      preAvg: 'متوسط الاختبار القبلي',
      postAvg: 'متوسط الاختبار البعدي',
      gainAvg: 'متوسط التحسّن',
      arrow: '←',
      ageH: 'حسب الفئة العمرية',
      agesScope: 'المتدرّبون في صفوف بإشراف مدرّب فقط.',
      govH: 'حسب المحافظة',
      govNote: 'تُعرف المحافظة من رمز الصف الذي يعطيه المدرّب فقط.',
      privH: 'الخصوصية',
      priv1: 'الأرقام المنشورة مجمَّعة: لا أسماء ولا نصوص مكتوبة ولا عناوين IP ولا بصمات أجهزة.',
      priv2: 'تُخفى كل مجموعة تضمّ أقل من 5 أشخاص، وتظهر عبارة «مخفيّ» بدل الرقم.',
      priv3: 'رقم المتدرّب في الصف (من 1 إلى 60) يُستعمل فقط لربط اختباره القبلي بالبعدي، ولا يظهر في أي مكان.',
      priv4: 'لا يُسجَّل من هم دون 18 سنة إلا داخل صف بإشراف مدرّب وبموافقة وليّ الأمر الورقية لدى المدرسة.',
      priv4Demo: 'مرحلة من هم دون 18 سنة مؤجَّلة: التجربة الأولى (3/1/2027–14/1/2027) في أربيل لطلبة الجامعات من 18 إلى 24 سنة فقط. وحين تبدأ تلك المرحلة لن يُسجَّل من هم دون 18 سنة إلا داخل صف بإشراف مدرّب وبموافقة وليّ الأمر الورقية لدى المدرسة.',
      priv5: 'لا نحسب أي انبعاثات كربون متجنَّبة للتدريب، لأن التمرين لا يخفّض الانبعاثات.',
      updatedLabel: 'آخر تحديث:',
      source: 'المصدر: الدالة العامة get_public_stats_v2',
      hidden: 'مخفيّ',
      hiddenLong: 'مخفيّ (أقل من 5)',
      hiddenTitle: 'أقل من 5 أشخاص، فيُخفى الرقم لحماية الخصوصية',
      pctSuffix: '٪',
      pointsSuffix: ' نقطة',
      people: 'من {n} متدرّبًا',
      empty: 'لا توجد مجموعة بلغت 5 أشخاص بعد.',
      unverifiedNote: 'غير مُتحقَّق منه: يشمل تسجيلات ذاتية بلا رمز صف',
      legacyVerifiedOf: '. منهم {n} ضمن صفوف بإشراف مدرّب',
      reach: 'الرقم المعتمد للوصول',
      reachPlus: 'الرقم المعتمد للوصول. إضافةً إلى {n} تسجيلًا ذاتيًا غير مُتحقَّق منه (لا يُحسب)',
      otherGovs: 'محافظات أخرى',
      demoTitlePrefix: 'بيانات تجريبية للعرض | ',
      updatedDemo: '— (بيانات تجريبية للعرض)',
      sourceDemo: 'المصدر: بيانات تجريبية مُولَّدة داخل الصفحة (ليست من قاعدة البيانات)',
      statusOff: 'غير متصلة بعد',
      statusDemo: 'وضع العرض التجريبي',
      noticeOff: 'لم تُربط هذه الصفحة بقاعدة البيانات بعد، لذلك كل الأرقام أدناه <strong>تجريبية</strong> لعرض شكل الصفحة فقط.',
      noticeDemo: 'هذه الصفحة في وضع العرض التجريبي (\u2066?demo=1\u2069): كل الأرقام أدناه <strong>تجريبية</strong>، ولم يُطلب أي رقم من قاعدة البيانات. لرؤية الأرقام الحقيقية افتح الصفحة من دون \u2066?demo=1\u2069.',
      statusLive: 'متصلة · تحديث تلقائي كل دقيقة',
      statusErr: 'تعذّر التحديث',
      errWithData: 'تعذّر الوصول إلى الخادم الآن. تُعرض آخر أرقام وصلت، وسنحاول مجددًا بعد دقيقة.',
      errNoData: 'تعذّر الوصول إلى الخادم الآن. سنحاول مجددًا بعد دقيقة.',
      gov: {
        BGD: 'بغداد', BSR: 'البصرة', NIN: 'نينوى', ERB: 'أربيل', SUL: 'السليمانية', DHK: 'دهوك',
        KRK: 'كركوك', ANB: 'الأنبار', DIY: 'ديالى', SAL: 'صلاح الدين', BBL: 'بابل', KRB: 'كربلاء',
        NJF: 'النجف', QAD: 'القادسية', MTH: 'المثنى', DQR: 'ذي قار', MSN: 'ميسان', WST: 'واسط', HLB: 'حلبجة'
      },
      ages: { '15-17': 'من 15 إلى 17 سنة', '18-24': 'من 18 إلى 24 سنة', '25+': '25 سنة فأكثر' }
    },
    en: {
      title: 'Public training statistics | SolarMind-XR',
      description: 'Aggregate public statistics on youth training in the SolarMind-XR virtual solar lab.',
      locale: 'en',
      switchLabel: 'العربية', switchLang: 'ar',
      demoMark: 'Demo data',
      demoBannerTitle: 'Demo data for illustration only — not real results',
      demoBannerText: 'Numbers generated inside the page only to show its layout. Do not use them in any report.',
      demoBannerAlt: 'بيانات تجريبية للعرض فقط — ليست نتائج حقيقية',
      demoBannerAltLang: 'ar',
      tableShow: 'Show the data as a table',
      colAge: 'Age group',
      colGov: 'Governorate',
      colTrainees: 'Trainees',
      colShare: 'Share of verified trainees',
      kicker: 'SolarMind-XR · Virtual solar lab',
      h1: 'Public training statistics',
      lead: 'Live, aggregate numbers on youth training in the lab. Updated automatically every minute.',
      loading: 'Loading…',
      keyFigures: 'Key figures',
      traineesVerified: 'Trainees in trainer-led classes',
      traineesLegacy: 'Trainees (not verified)',
      femaleH: 'Female share',
      femaleSub: 'Of trainees who answered the gender question',
      scenH: 'Scenarios solved',
      scenSub: 'Inverter-settings faults fixed',
      scopeVerified: 'Trainer-led classes only',
      firstTryH: 'Solved on the first try',
      firstTrySub: 'Of solved scenarios',
      itemsH: 'Equipment understood',
      itemsSub: 'Equipment cards the trainee confirmed they understood',
      checkH: 'Understanding questions answered correctly',
      checkLine: 'On the first try, after each item is explained',
      answers: ' ({n} answers)',
      quizH: 'Learning gain (pre-test and post-test)',
      quizSub: 'Gain is counted only for the same trainee in the same class, when they took both tests.',
      preAvg: 'Pre-test average',
      postAvg: 'Post-test average',
      gainAvg: 'Average gain',
      arrow: '→',
      ageH: 'By age group',
      agesScope: 'Trainees in trainer-led classes only.',
      govH: 'By governorate',
      govNote: 'The governorate is known only from the class code the trainer gives.',
      privH: 'Privacy',
      priv1: 'The published figures are aggregate: no names, no free text, no IP addresses, no device fingerprints.',
      priv2: 'Any group of fewer than 5 people is hidden, and "Hidden" is shown instead of the number.',
      priv3: 'The trainee number in a class (1 to 60) is used only to link their pre-test to their post-test, and is never shown.',
      priv4: 'People under 18 are recorded only in a trainer-led class, with a signed paper guardian consent kept by the school.',
      priv4Demo: 'The under-18 phase is postponed: Pilot 0 (3/1/2027–14/1/2027) is in Erbil, for university students aged 18 to 24 only. When that phase starts, people under 18 will be recorded only in a trainer-led class, with a signed paper guardian consent kept by the school.',
      priv5: 'We do not count any avoided carbon emissions for training, because the exercise does not reduce emissions.',
      updatedLabel: 'Last update:',
      source: 'Source: public function get_public_stats_v2',
      hidden: 'Hidden',
      hiddenLong: 'Hidden (under 5)',
      hiddenTitle: 'Fewer than 5 people, so the number is hidden to protect privacy',
      pctSuffix: '%',
      pointsSuffix: ' points',
      people: 'of {n} trainees',
      empty: 'No group has reached 5 people yet.',
      unverifiedNote: 'Not verified: includes self-registrations without a class code',
      legacyVerifiedOf: '. Of these, {n} in trainer-led classes',
      reach: 'Official reach figure',
      reachPlus: 'Official reach figure. Plus {n} unverified self-registrations (not counted)',
      otherGovs: 'Other governorates',
      demoTitlePrefix: 'Demo data | ',
      updatedDemo: '— (demo data)',
      sourceDemo: 'Source: demo data generated inside the page (not from the database)',
      statusOff: 'Not connected yet',
      statusDemo: 'Demo mode',
      noticeOff: 'This page is not linked to the database yet, so all numbers below are <strong>demo data</strong>, only to show the page layout.',
      noticeDemo: 'This page is in demo mode (?demo=1): all numbers below are <strong>demo data</strong>, and nothing was requested from the database. To see the real numbers, open the page without ?demo=1.',
      statusLive: 'Connected · updates every minute',
      statusErr: 'Update failed',
      errWithData: 'The server cannot be reached right now. Showing the last numbers received; we will try again in a minute.',
      errNoData: 'The server cannot be reached right now. We will try again in a minute.',
      gov: {
        BGD: 'Baghdad', BSR: 'Basra', NIN: 'Nineveh', ERB: 'Erbil', SUL: 'Sulaymaniyah', DHK: 'Duhok',
        KRK: 'Kirkuk', ANB: 'Anbar', DIY: 'Diyala', SAL: 'Salah al-Din', BBL: 'Babil', KRB: 'Karbala',
        NJF: 'Najaf', QAD: 'Al-Qadisiyah', MTH: 'Muthanna', DQR: 'Dhi Qar', MSN: 'Maysan', WST: 'Wasit', HLB: 'Halabja'
      },
      ages: { '15-17': '15 to 17 years', '18-24': '18 to 24 years', '25+': '25 years and over' }
    }
  };
  var L = STR[LANG];
  /** A label from the table; {n} is replaced by the second argument. */
  var t = function (k, n) { var s = L[k]; return n == null ? s : String(s).replace('{n}', n); };

  // Put the chosen language on the static parts of the page (marked data-i18n / data-i18n-aria in stats.html).
  (function applyStatic() {
    var root = document.documentElement;
    root.lang = LANG;
    root.dir = LANG === 'ar' ? 'rtl' : 'ltr';
    document.title = t('title');
    var desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', t('description'));
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (el) {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n-aria]'), function (el) {
      el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
    });
    var alt = document.getElementById('demo-banner-alt');
    if (alt) {
      alt.setAttribute('lang', L.demoBannerAltLang);
      alt.setAttribute('dir', L.demoBannerAltLang === 'ar' ? 'rtl' : 'ltr');
    }
    var sw = document.getElementById('lang-switch');
    if (sw) {
      var q = new URLSearchParams(location.search);
      if (L.switchLang === 'ar') q.delete('lang'); else q.set('lang', L.switchLang);
      var qs = q.toString();
      // Collapse leading slashes: a page opened as https://host//evil.example/stats.html has the pathname
      // "//evil.example/stats.html", which as an href would be a protocol-relative link to another site.
      var path = location.pathname.replace(/^\/+/, '/');
      sw.setAttribute('href', path + (qs ? '?' + qs : '') + location.hash);
      sw.setAttribute('lang', L.switchLang);
      sw.setAttribute('hreflang', L.switchLang);
      sw.textContent = L.switchLabel;
    }
  })();

  // Governorate prefixes of class codes (AAA-XXXX). See packages/lab/src/telemetry/README.md.
  var GOV = L.gov;
  var AGES = [['15-17', L.ages['15-17']], ['18-24', L.ages['18-24']], ['25+', L.ages['25+']]];

  // SYNTHETIC demo numbers from demo.js (same shape as get_public_stats_v2, k = 5, Pilot 0: Erbil only, ages 18-24 only).
  // Shown only in demo mode, always with the banner and watermark «بيانات تجريبية للعرض فقط — ليست نتائج حقيقية».

  var fmt = function (n, digits) {
    return Number(n).toLocaleString(L.locale, { maximumFractionDigits: digits || 0 });
  };
  var HIDDEN = t('hidden');
  var $ = function (sel) { return document.querySelector(sel); };
  var set = function (k, text, hidden) {
    var el = document.querySelector('[data-k="' + k + '"]');
    if (!el) return;
    el.textContent = text;
    el.classList.toggle('hidden-val', !!hidden);
    if (hidden) el.title = t('hiddenTitle');
    else el.removeAttribute('title');
  };
  var HIDDEN_LONG = t('hiddenLong');
  var count = function (k, v) { v == null ? set(k, HIDDEN_LONG, true) : set(k, fmt(v)); };
  var pct = function (k, v, sign) {
    if (v == null) return set(k, HIDDEN_LONG, true);
    set(k, (sign && v > 0 ? '+' : '') + fmt(v, 1) + (sign ? t('pointsSuffix') : t('pctSuffix')));
  };
  var people = function (k, v) {
    var el = document.querySelector('[data-k="' + k + '"]');
    if (el) el.textContent = v == null ? '' : t('people', fmt(v));
  };

  function stamp(d) {
    var p = function (x) { return (x < 10 ? '0' : '') + x; };
    return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  // Table alternative to each bar chart (inside a <details> under the chart), same rows and values.
  function table(bodyId, rows, total) {
    var tb = document.getElementById(bodyId);
    if (!tb) return;
    tb.textContent = '';
    if (!rows.length) {
      var tr0 = document.createElement('tr');
      var td0 = document.createElement('td');
      td0.colSpan = 3;
      td0.textContent = t('empty');
      tr0.appendChild(td0);
      tb.appendChild(tr0);
      return;
    }
    rows.forEach(function (r) {
      var tr = document.createElement('tr');
      var th = document.createElement('th');
      th.scope = 'row';
      th.textContent = r.label;
      var n = document.createElement('td');
      var share = document.createElement('td');
      if (r.value == null) {
        n.textContent = HIDDEN_LONG;
        share.textContent = HIDDEN;
        n.className = share.className = 'hidden-val';
      } else {
        n.textContent = fmt(r.value);
        share.textContent = total ? fmt((100 * r.value) / total, 1) + t('pctSuffix') : '—';
      }
      tr.appendChild(th);
      tr.appendChild(n);
      tr.appendChild(share);
      tb.appendChild(tr);
    });
  }

  function bars(listId, rows, total) {
    table(listId + '-table', rows, total);
    var ul = document.getElementById(listId);
    ul.textContent = '';
    if (!rows.length) {
      var li = document.createElement('li');
      li.className = 'empty';
      li.textContent = t('empty');
      ul.appendChild(li);
      return;
    }
    rows.forEach(function (r) {
      var li = document.createElement('li');
      var label = document.createElement('span');
      label.className = 'b-label';
      label.textContent = r.label;
      var track = document.createElement('span');
      track.className = 'b-track';
      track.setAttribute('aria-hidden', 'true');
      var fill = document.createElement('span');
      fill.className = 'b-fill';
      fill.style.width = !r.value || !total ? '0%' : Math.max(2, Math.round((100 * r.value) / total)) + '%';
      track.appendChild(fill);
      var val = document.createElement('span');
      val.className = 'b-val' + (r.value == null ? ' hidden-val' : '');
      val.textContent = r.value == null ? HIDDEN : fmt(r.value);
      li.appendChild(label);
      li.appendChild(track);
      li.appendChild(val);
      ul.appendChild(li);
    });
  }

  var REAL_TITLE = t('title');
  var REAL_SOURCE = t('source');

  // Reach = VERIFIED trainees only (class sessions with a valid class code).
  // Backends from 16/12/2026 send headline 'verifiedTrainees', unverifiedTrainees
  // and verified.{trainees, byAgeBand, scenariosSolved, itemsUnderstood}. An older
  // backend lacks them: then the old totals are shown, clearly marked unverified.
  // Backends from 17/12/2026 also send the RATES for class sessions only:
  // verified.{genderReported, femalePct, firstTryPct, quiz, itemChecks}. Without
  // them (16/12 backend or older) the all-session rates are shown, marked unverified.
  function view(s) {
    var v = s.verified;
    var hasV = !!(v && typeof v === 'object');
    var rv = hasV && Object.prototype.hasOwnProperty.call(v, 'femalePct');
    var rates = {
      ratesVerified: rv,
      femalePct: rv ? v.femalePct : s.femalePct,
      firstTryPct: rv ? v.firstTryPct : s.firstTryPct,
      quiz: (rv ? v.quiz : s.quiz) || {},
      itemChecks: (rv ? v.itemChecks : s.itemChecks) || {}
    };
    var out = hasV ? {
      legacy: false,
      trainees: s.verifiedTrainees != null ? s.verifiedTrainees : v.trainees,
      unverified: s.unverifiedTrainees,
      byAgeBand: v.byAgeBand,
      scenariosSolved: v.scenariosSolved,
      itemsUnderstood: v.itemsUnderstood
    } : {
      legacy: true,
      trainees: s.trainees,
      oldVerified: s.verifiedTrainees,
      byAgeBand: s.byAgeBand,
      scenariosSolved: s.scenariosSolved,
      itemsUnderstood: s.itemsUnderstood
    };
    for (var k in rates) out[k] = rates[k];
    return out;
  }

  // Scope line under a rate (female %, first try, item checks, quiz). stats.html
  // has no slot for these, so one is added once to the tile or panel of `numKey`.
  function rateScope(numKey, scopeKey, verified) {
    var el = document.querySelector('[data-k="' + scopeKey + '"]');
    if (!el) {
      var num = document.querySelector('[data-k="' + numKey + '"]');
      var box = num && (num.closest('article, section') || num.parentElement);
      if (!box) return;
      el = document.createElement('p');
      el.className = 'sub scope';
      el.setAttribute('data-k', scopeKey);
      box.appendChild(el);
    }
    el.textContent = verified ? t('scopeVerified') : t('unverifiedNote');
    el.classList.toggle('unverified', !verified);
  }

  var UNVERIFIED_NOTE = t('unverifiedNote');
  var text = function (k, t) {
    var el = document.querySelector('[data-k="' + k + '"]');
    if (el) { el.textContent = t || ''; el.hidden = !t; }
  };

  function render(s, demo) {
    document.body.classList.toggle('demo', demo);
    $('#demo-banner').hidden = !demo;
    $('#demo-mark').hidden = !demo;
    document.title = demo ? t('demoTitlePrefix') + REAL_TITLE : REAL_TITLE;
    var src = document.getElementById('source');
    if (src) src.textContent = demo ? t('sourceDemo') : REAL_SOURCE;
    if (demo) {
      // Demo only: the under-18 (school) phase is postponed, so say so. The real page keeps priv4 as it is.
      var p4 = document.querySelector('[data-i18n="priv4"]');
      if (p4) p4.textContent = t('priv4Demo');
    }
    var v = view(s);
    document.body.classList.toggle('legacy', v.legacy);
    text('traineesLabel', v.legacy ? t('traineesLegacy') : t('traineesVerified'));
    count('trainees', v.trainees);
    if (v.legacy) {
      text('verifiedLine', UNVERIFIED_NOTE + (v.oldVerified != null
        ? t('legacyVerifiedOf', fmt(v.oldVerified))
        : ''));
    } else {
      text('verifiedLine', v.unverified == null ? t('reach')
        : t('reachPlus', fmt(v.unverified)));
    }
    text('scenariosScope', v.legacy ? UNVERIFIED_NOTE : t('scopeVerified'));
    text('itemsScope', v.legacy ? UNVERIFIED_NOTE : t('scopeVerified'));
    text('agesScope', v.legacy ? UNVERIFIED_NOTE : t('agesScope'));
    pct('femalePct', v.femalePct);
    count('scenariosSolved', v.scenariosSolved);
    pct('firstTryPct', v.firstTryPct);
    count('itemsUnderstood', v.itemsUnderstood);
    rateScope('femalePct', 'femaleScope', v.ratesVerified);
    rateScope('firstTryPct', 'firstTryScope', v.ratesVerified);
    rateScope('checkFirstTryPct', 'checkScope', v.ratesVerified);
    rateScope('gainPct', 'quizScope', v.ratesVerified);
    var ic = v.itemChecks;
    pct('checkFirstTryPct', ic.firstTryPct);
    var cl = document.querySelector('[data-k="checkLine"]');
    if (cl) cl.textContent = t('checkLine') + (ic.answered ? t('answers', fmt(ic.answered)) : '');

    var q = v.quiz;
    pct('preAvgPct', q.preAvgPct);
    pct('postAvgPct', q.postAvgPct);
    pct('gainPct', q.gainPct, true);
    people('preCount', q.preCount);
    people('postCount', q.postCount);
    people('pairedCount', q.pairedCount);

    var ages = AGES.map(function (a) { return { label: a[1], value: v.byAgeBand ? v.byAgeBand[a[0]] : null }; });
    bars('ages', ages, v.trainees);

    var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
    var govs = (Array.isArray(s.byGovernorate) ? s.byGovernorate : []).map(function (g) {
      g = g || {};
      return { label: own(GOV, g.code) ? GOV[g.code] : String(g.code == null ? '' : g.code), value: g.trainees };
    });
    if (s.otherGovernorates != null) govs.push({ label: t('otherGovs'), value: s.otherGovernorates });
    bars('govs', govs, v.trainees);

    $('#updated').textContent = demo ? t('updatedDemo') : stamp(s.updatedAt ? new Date(s.updatedAt) : new Date());
  }

  function status(kind, text) {
    var el = $('#status');
    el.className = 'status ' + kind;
    $('#status-text').textContent = text;
  }

  // Plain text only (no innerHTML): the one <strong>…</strong> in a label from STR is built as an element.
  function notice(msg) {
    var el = $('#notice');
    if (!msg) { el.hidden = true; return; }
    el.hidden = false;
    el.textContent = '';
    var m = /^([\s\S]*?)<strong>([\s\S]*?)<\/strong>([\s\S]*)$/.exec(msg);
    if (!m) { el.textContent = msg; return; }
    var strong = document.createElement('strong');
    strong.textContent = m[2];
    el.appendChild(document.createTextNode(m[1]));
    el.appendChild(strong);
    el.appendChild(document.createTextNode(m[3]));
  }

  var hasData = false;

  function load() {
    if (demoMode) {
      // Demo numbers only; the database is never contacted in this mode.
      status('off', MODE.forced ? t('statusDemo') : t('statusOff'));
      notice(MODE.forced ? t('noticeDemo') : t('noticeOff'));
      if (DEMO_LIB) render(DEMO_LIB.build(), true);
      else render({ byGovernorate: [] }, true);
      return;
    }
    fetch(url + '/rest/v1/rpc/get_public_stats_v2', {
      method: 'POST',
      headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: '{}',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store'
    })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (s) {
        hasData = true;
        render(s, false);
        notice(null);
        status('live', t('statusLive'));
      })
      .catch(function () {
        status('err', t('statusErr'));
        notice(hasData
          ? t('errWithData')
          : t('errNoData'));
      });
  }

  load();
  if (!demoMode) {
    setInterval(function () { if (document.visibilityState !== 'hidden') load(); }, REFRESH_MS);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') load(); });
  }
})();
