# Glossary: Arabic ↔ English technical terms

This glossary lists every technical term used in the SolarMind Lab, and (sections 9 and 10) the project terms used in the Arabic policy, consent, pilot and curriculum documents. The Arabic is فصحى. Technical terms are as they appear in `packages/lab/src/content/ar/`; project terms are the ones the team fixed on 14/12/2026, checked against `docs/**/*.ar.md`, `docs/consent/*-ar.md` and `curricula/**/*.ar.md`. The English is the term used in `packages/lab/src/content/en/` and the English reference documents.

**How to use it:**
- Use these terms in both languages, every time.
- When you add a term to the lab, add it here first.
- The English follows IEC wording where an IEC term exists.

**Rule:** learner text contains no brands, trademarks or model numbers. This is enforced by `test/brands.test.ts`. So:

| Avoid (trademark) | Use instead |
|---|---|
| "Megger" | insulation resistance tester |
| "MC4" | PV connector |
| "Meccano" | slotted angle |

Internal ids such as `mc4` and `megger` are code only and are never shown to the learner.

## 1. Inverters and conversion

| Arabic | English | Standard / note |
|---|---|---|
| عاكس | inverter | IEC 62109-1/-2 (safety of power converters) |
| عاكس هجين (Hybrid) | hybrid inverter | |
| عاكس منفصل عن الشبكة (Off-Grid) | off-grid inverter | |
| عاكس متصل بالشبكة (On-Grid) | grid-tied (on-grid) inverter | IEC 62109 |
| عاكس ضخ زراعي / VFD شمسي | solar pump inverter (VFD) | VFD = variable-frequency drive |
| منظّم شحن MPPT | MPPT charge controller | |
| متتبع نقطة القدرة القصوى / متتبع MPPT | maximum power point tracker / MPPT tracker | |
| مدى عمل MPPT | MPPT (operating voltage) range | |
| القدرة المقنّنة | rated power | |
| القدرة الظاهرية | apparent power (kVA) | |
| حمل زائد | overload | |
| مسار التجاوز (Bypass) | bypass | |
| تصدير / صفر تصدير | export / zero export | |
| حدّ التصدير | export limit | |
| منع التشغيل المنعزل | anti-islanding (islanding protection) | IEC 62116 |
| معيار الشبكة | grid code | |
| تخفيض القدرة مع الحرارة | (thermal) derating | |
| تقليص القدرة | clipping / power limiting | |
| فصل (الحماية) | trip | |
| رمز العطل | fault code | |
| الأولوية (مصدر الكهرباء) | source priority | |
| زعانف التبريد | cooling fins / heat sink | |
| جلبة كابل | cable gland | |
| مفتاح الألواح (PV) / مفتاح DC | PV switch / DC switch-disconnector (DC isolator) | IEC 60947-3 |
| مدخل AC / خرج AC | AC input / AC output | |
| طور واحد / ثلاثي الطور | single-phase / three-phase | |
| تردد متغيّر | variable frequency | |
| حسّاس الجفاف | dry-run sensor | |
| عوّامة الخزان | (tank) float switch | |
| مكثفات (تفريغ المكثفات) | capacitors (capacitor discharge time) | |

## 2. Batteries and BMS

| Arabic | English | Standard / note |
|---|---|---|
| بطارية ليثيوم LiFePO4 | LiFePO4 (lithium iron phosphate) battery | IEC 62619 |
| بطارية أنبوبية (Tubular) | tubular (lead-acid) battery | IEC 60896-11 |
| الألواح الأنبوبية | tubular plates | |
| بطارية الرصاص الحمضي | lead-acid battery | |
| نظام إدارة البطارية (BMS) | battery management system (BMS) | IEC 62619 |
| خلية | cell | |
| الجهد الاسمي | nominal voltage | |
| السعة (Ah) | capacity (Ah) | |
| C10 | C10 capacity (10-hour rate) | |
| C (معدل الشحن، مثل 0.5C) | C-rate (e.g. 0.5C) | |
| عمق التفريغ | depth of discharge (DoD) | |
| نسبة الشحن (SOC) | state of charge (SOC) | |
| جهد الامتصاص | absorption voltage | |
| الجهد العائم | float voltage | |
| جهد القطع | cut-off voltage | |
| جهد الإيقاف (في العاكس) | shutdown voltage | |
| حدّ التفريغ / أقصى تيار تفريغ | discharge (current) limit / max discharge current | |
| تيار الشحن | charge current | |
| موازنة الخلايا (سلبية / نشطة) | cell balancing (passive / active) | |
| أسلاك القياس | sense wires | |
| مجسّ حرارة | temperature sensor | |
| قاطع تلامسي (Contactor) | contactor | |
| ماء مقطّر / السائل | distilled water / electrolyte | |
| وحدة رفّ / وحدة جدارية | rack module / wall-mounted unit | |
| على التوالي / على التوازي | in series / in parallel | |
| بنك بطاريات | battery bank | |
| CAN / RS485 | CAN / RS485 (communication link) | |

## 3. PV modules

| Arabic | English | Standard / note |
|---|---|---|
| لوح شمسي | PV module (solar panel) | IEC 61215, IEC 61730 |
| مصفوفة ألواح | PV array | |
| سلسلة ألواح | (PV) string | |
| أحادي البلورة (Mono) | monocrystalline (mono) | |
| متعدد البلورة (Poly) | polycrystalline (poly) | |
| الأغشية الرقيقة | thin-film | |
| خلايا مقسومة (Half-cut) | half-cut cells | |
| ثنائي الوجه (Bifacial) | bifacial | |
| Voc جهد الدائرة المفتوحة | open-circuit voltage (Voc) | |
| Isc تيار القصر | short-circuit current (Isc) | |
| Vmp جهد القدرة القصوى | maximum power voltage (Vmp) | |
| Imp تيار القدرة القصوى | maximum power current (Imp) | |
| القدرة Pmax | maximum power (Pmax) | |
| ظروف الاختبار القياسية (STC) | standard test conditions (STC): 1000 W/m², 25 °C cell | IEC 61215 |
| معامل الحرارة | temperature coefficient | |
| أقصى جهد للمنظومة | max system voltage | |
| أقصى مصهر توالي | max series fuse rating | IEC 61730 |
| تيار راجع | reverse current | |
| صندوق التوصيل | junction box | |
| ثنائيات التجاوز | bypass diodes | |
| بطاقة مواصفات اللوح | module rating label (nameplate) | |
| الإشعاع الشمسي | (solar) irradiance (W/m²) | |
| ساعات الذروة الشمسية | peak sun hours | |
| kWp | kWp (kilowatt peak) | |

## 4. Cables and connectors

| Arabic | English | Standard / note |
|---|---|---|
| موصّل (الألواح) | PV connector | IEC 62852. Never "MC4" in learner text |
| كابسة موصلات الألواح | PV connector crimper (crimping tool) | |
| مفتاح فك موصلات الألواح | PV connector spanner (unlocking tool) | |
| كابل تيار مستمر شمسي (DC) | solar DC cable / PV cable | EN 50618, IEC 62930 (H1Z2Z2-K) |
| كابل تيار متناوب (AC) | AC cable | |
| كابل مرن (الفئة 5) | fine-stranded (class 5) flexible cable | IEC 60228 class 5. The lab says «كابل مرن جداً» and «الفئة 5»; the tutor maps the colloquial «كيبل» to «كابل» |
| نحاس مقصدر | tinned copper | |
| المقطع | cross-section (mm²) | |
| عزل مزدوج | double insulation | |
| الغلاف الخارجي | (outer) sheath | |
| مقاومة الأشعة فوق البنفسجية | UV resistance | |
| عزل PVC / XLPE | PVC / XLPE insulation | IEC 60364-5-52 (current-carrying capacity) |
| تخفيض تيار الكابل مع الحرارة | (temperature) derating | IEC 60364-5-52 |
| هبوط الجهد | voltage drop | |
| الطور / المحايد / الأرضي | line (L) / neutral (N) / protective earth (PE) | IEC 60445 colours: brown, blue, green-yellow |
| L1 / L2 / L3 | L1 / L2 / L3: brown / black / grey | IEC 60445 |
| طرف كبس (lug) | crimp lug | |
| أطراف ثنائية المعدن | bimetallic terminals | |
| كابسة أطراف الأسلاك | ferrule crimper | |
| حامل الكابلات (Cable tray) | cable tray (perforated / ladder) | |

## 5. Protection and switching

| Arabic | English | Standard / note |
|---|---|---|
| مصهر (gPV) | fuse (gPV) | IEC 60269-6 |
| حامل المصهر | fuse holder | |
| صندوق تجميع | combiner box | |
| قاطع | circuit breaker (MCB) | IEC 60898-1 (MCB), IEC 60947-2 |
| قاطع تيار مستمر | DC circuit breaker | IEC 60947-2 |
| قاطع تيار متناوب | AC circuit breaker (MCB) | IEC 60898-1 |
| منحنى الفصل (C) | trip curve (C-curve) | IEC 60898-1 |
| عدد الأقطاب (2P، 4P) | number of poles (2P, 4P) | |
| قاطع غير قطبي | non-polarized breaker | |
| التيار المقنّن In / Ie | rated current In / Ie | |
| سعة القطع Icu | (ultimate) breaking capacity Icu | IEC 60947-2 |
| الفصل اللحظي Ii | instantaneous trip Ii | |
| القوس الكهربائي / الشرارة | (electric) arc | |
| قاطع التسرّب الأرضي (RCD) | residual current device (RCD) | IEC 61008; 30 mA for protecting people; type A / B per IEC 60364-7-712 |
| حماية التسرّب المدمجة مع القاطع (RCBO) | RCBO | IEC 61009 |
| زر الاختبار T | T (test) button | |
| جهاز الحماية من ارتفاع الجهد المفاجئ (SPD) | surge protective device (SPD) | IEC 61643-31/-32 (PV DC side), IEC 61643-11 (AC) |
| النوع الأول / الثاني / المزدوج | Type 1 / Type 2 / Type 1+2 | IEC 61643 |
| Uc | max continuous operating voltage (Uc / Ucpv) | |
| Up | voltage protection level (Up) | |
| In / Imax | nominal / max discharge current | |
| خرطوشة | cartridge (plug-in module) | |
| مانعة صواعق | lightning protection system | IEC 62305 |
| التأريض / نقطة التأريض الرئيسية | earthing / main earthing terminal | IEC 60364-5-54 |
| الربط بالتأريض | (equipotential) bonding | |
| مفتاح التحويل التلقائي (ATS) | automatic transfer switch (ATS) | IEC 60947-6-1 |
| مفتاح تحويل بقاطع ومقبض | changeover switch with breaker and handle | IEC 60947-6-1 (CB class) |
| الأوضاع N – O – R | positions N (normal) – O (off) – R (reserve/backup) | |
| فئة الاستخدام (AC-33) | utilization category (AC-33) | IEC 60947-6-1 |
| جهد الصدمة Uimp | rated impulse withstand voltage Uimp | |
| زمن الرجوع | return delay (retransfer time) | |
| حماية الجهد العالي / المنخفض | overvoltage / undervoltage protection | |
| حماية التردد | frequency protection | |
| لوحة التوزيع | distribution board | |
| قضبان (المحايد والأرضي) | busbars (neutral bar, earth bar) | |
| قضيب DIN | DIN rail | IEC 60715 |
| درجة الحماية IP | ingress protection (IP) rating | IEC 60529 |

## 6. Mounting structure

| Arabic | English | Standard / note |
|---|---|---|
| حديد مجلفن | hot-dip galvanized steel | ISO 1461. The lab uses «مجلفن» only, never «مغلون» |
| جلفنة بالغمس الساخن | hot-dip galvanizing | ISO 1461 |
| دهان زنك | zinc-rich paint | |
| زاوية مثقبة | slotted angle | Never "Meccano" in learner text |
| حلقة قفل | lock washer | |
| تدعيم ضد الرياح | (wind) bracing | |
| مشبك التثبيت (الوسطي / الطرفي) | module clamp (mid clamp / end clamp) | |
| إطار اللوح | module frame | |
| قضيب (الهيكل) | rail | |
| فولاذ مقاوم للصدأ | stainless steel | |
| هيكل أرضي | ground-mounted structure | |

## 7. Tools and meters

| Arabic | English | Standard / note |
|---|---|---|
| جهاز القياس المتعدد | multimeter | IEC 61010 |
| فئة السلامة CAT III / CAT IV | measurement category CAT III / CAT IV | IEC 61010-1 |
| الاستمرارية (صافرة) | continuity (beeper) | |
| مقياس التيار بالمشبك | clamp meter | IEC 61010-2-032 |
| حسّاس هول | Hall-effect sensor | |
| زر التصفير (Zero) | zero button | |
| محلل القدرة | power analyzer | |
| معامل القدرة | power factor (PF) | |
| التوافقيات (THD) | harmonics (THD, total harmonic distortion) | |
| جهاز قياس مقاومة العزل | insulation resistance tester | IEC 61557-2, IEC 62446-1. Never "Megger" in learner text |
| جهد الاختبار | test voltage | |
| ميغا أوم (MΩ) | megohm (MΩ) | |
| مفكّات معزولة 1000 V | insulated screwdrivers 1000 V | IEC 60900 |
| مقشّرة الأسلاك | wire stripper | |
| مفتاح العزم | torque wrench | |
| العزم (N·m) | torque (N·m) | |
| مجسّات | (test) probes | |

## 8. Safe work

| Arabic | English | Standard / note |
|---|---|---|
| فنّي مؤهَّل | qualified technician | |
| فصل كل المصادر | isolate all sources | |
| القفل وبطاقة التحذير | lock-off and warning tag (lockout/tagout) | |
| التأكد بجهاز القياس أن الجهد صفر | prove dead (verify absence of voltage) with a meter | |
| دائرة موصولة بالكهرباء | live circuit | |
| الصعق الكهربائي | electric shock | |
| غاز الهيدروجين | hydrogen gas | |

## 9. People, safeguarding and privacy

One Arabic term per concept, fixed by the team on 14/12/2026. Where an Arabic document uses something else, it is listed in section 11 and not edited here.

| Arabic | English | Standard / note |
|---|---|---|
| المتدرّب (الجمع: المتدرّبون) | learner (trainee) | The person using the lab. Not «الطالب» and not «المتعلّم». «طلبة المدارس / طلبة الكليات» is acceptable only when it describes the target population, not the role |
| المدرّب (الجمع: المدرّبون) | trainer (the supervising school or college adult) | Not «المدرّس» and not «المعلّم». «المعلّم» also collides with the AI tutor in some documents (section 11) |
| المرشد | (AI) tutor | The lab's guided tutor. Used in the lab and most documents. Not «المعلّم» or «المعلّم الذكي» |
| البحث الدلالي على الجهاز | on-device semantic search | Since 14/12/2026 the tutor finds the reviewed lesson passage by the *meaning* of the question, with a small open AI model running in the learner's browser, together with keyword search («البحث بالكلمات», keyword search). It ranks reviewed passages and **never writes text**; the question stays on the device. In plain text for learners and guardians: «برنامج ذكاء اصطناعي صغير على الجهاز يجد نصّ الدرس المناسب». Not «المرشد بالذكاء الاصطناعي التوليدي» and not «محادثة». No model name in learner-facing text |
| نموذج توليدي (نموذج يكتب نصًّا) | generative model (text-writing model) | A language model that writes its own answers. **Not used with learners**; only the gated adults-only research track. Contrast with «البحث الدلالي على الجهاز», which only retrieves reviewed text |
| مسؤولة حماية الطفل | child safeguarding focal point | Full form, as in `docs/CHILD-SAFEGUARDING.ar.md`. Use the full form in documents; the short form «مسؤولة الحماية» was replaced on 14–15/12/2026 (section 11) |
| نائب مسؤولة حماية الطفل | deputy focal point | Always «نائب», never «نائبة» (team rule). No document uses «نائبة» today |
| قناة الإبلاغ دون ذكر الاسم | anonymous reporting channel | Not «القناة المجهولة» or «قناة مجهولة الهوية» |
| تطبيق مراسلة | messaging app | No brand names in documents (not «الواتساب») |
| مستعار الهوية (بيانات مستعارة الهوية) | pseudonymous (pseudonymous data) | The form used in `docs/PRIVACY.ar.md` (lines 49 and 81), `docs/DPIA.ar.md` and the consent forms («مُستعارة الهوية»). The forms «باسم مستعار» and «مُعرِّف مستعار» are not used in any Arabic document; use «مستعار الهوية». Records with a class code and card number are pseudonymous, not anonymous (`docs/PRIVACY.md`) |
| مجهول الهوية | anonymous | Only for data that can never be linked to a person. Not for class-session records (see «مستعار الهوية») |
| رمز الصف | class code (cohort code) | Given by the trainer; used in the lab (`ui.ts`) and `docs/PRIVACY.ar.md` |
| المتدرّبون الموثّقون | verified trainees | Learners counted through a supervised class with a class code (`docs/PRIVACY.ar.md` line 40). The opposite is «غير مُتحقَّق منهم» (self-registered, not counted) on the public stats page |

## 10. Pilot, delivery and tooling

| Arabic | English | Standard / note |
|---|---|---|
| التجربة الأولى (Pilot 0) | Pilot 0 | First use in a document: «التجربة الأولى (Pilot 0)»; afterwards «التجربة الأولى». Not «التجربة 0» or «تجربة المدرسة» |
| الجهة المضيفة | host (the university or college hosting Pilot 0) | Since 16/12/2026 Pilot 0 is for university students aged 18–24 in Erbil only; «تجربة المدارس» / «مرحلة المدارس» (school phase, 15–17) is the later phase after ethics approval |
| الاسم القانوني للشركة | registered legal name | TAQAT ALIRAQ ALMUTAJADEDA COMPANY FOR TRADING AND MAINTENANCE OF AIR CONDITIONING AND ELECTRICAL SYSTEMS LTD, in Latin letters in both languages; in Arabic documents followed once by «(الاسم العربي الرسمي كما في شهادة التسجيل: للتأكيد)». «TAQAT ALIRAQ ALMUTAJADEDA COMPANY» / «طاقة العراق المتجددة» / Energco is the trading name only |
| سياسة المحتوى | content policy | `docs/CONTENT-POLICY.ar.md` (inappropriate and illegal content) |
| الشروط القاطعة | hard gates (readiness gates H1–H10) | `docs/pilot/pilot0-readiness.ar.md`, numbered ق1–ق10. Do not translate "gate" as «بوابة»: «بوابة» is the tutor gateway |
| شروط تقييم الأثر (G1–G9) | DPIA gates G1–G9 | `docs/DPIA.ar.md`, `docs/pilot/pilot0-readiness.ar.md` |
| اجتماع «نبدأ أو لا نبدأ» | go/no-go meeting | `docs/pilot/pilot0-readiness.ar.md` (اليوم السابق ليوم التجربة) |
| وضع العمل دون اتصال | offline mode | `docs/proposal/00-summary.ar.md`, `docs/proposal/12-eoi-form-answers.ar.md`. In running text «دون اتصال» is enough; avoid mixing in «دون إنترنت» for the same idea |
| عامل الخدمة (Service Worker) | service worker | Used since 14/12/2026 in `docs/deploy/headset-test.ar.md` and `docs/deploy/03-go-live-checklist.ar.md`. Keep the English in brackets on first use |
| الإيداع (commit) | commit (git) | Fixed in the Arabic review of 15/12/2026. Not «التزام». First use: «إيداع (commit)» |
| التثبيت دون اتصال (PWA) | installable offline app (PWA) | `docs/demo/live-demo-script.ar.md` |
| الزيارة الميدانية | field visit | `curricula/syllabus/field-visit-checklist.ar.md` |
| ورقة العمل (الجمع: أوراق العمل) | worksheet | `curricula/syllabus/worksheets/tier1-worksheets.ar.md` |

## 11. Term consistency

Arabic documents that use a different term from sections 9 and 10. Line numbers are from a scan on 14/12/2026 and may drift, because several of these files were being edited the same day.

**Status 14/12/2026: fixed.** Every row below was fixed on 14/12/2026, with these deliberate exceptions:
- «طلبة المدارس/الكليات» (`docs/ambassadors/briefing-pack.ar.md`) and «طلبة السنة الأخيرة» / «مدرّسو التعليم…» (`docs/ambassadors/terms-of-reference.ar.md`) stay, because they name real students and teachers recruited as ambassadors, not the learner role.
- `packages/lab/src/content/ar/ui.ts`:81 «تسجيل دون اسم» stays; it is accurate.
- The adult opt-in statistics (`docs/PRIVACY.ar.md`:27, `docs/proposal/00-summary.ar.md`:71) now say «دون أسماء», which follows the English reference text.
- The table is kept as a record.

| Concept (fixed term) | Other term used | Where (file:line) |
|---|---|---|
| learner (المتدرّب) | «المتعلّم / المتعلّمون / متعلّم» | `docs/DPIA.ar.md`:24, 26, 28, 65, 70, 88, 90, 93, 101, 114, 119, 121, 127, 130, 138; `docs/pilot/college-test-runbook.ar.md`:3, 7, 16, 19, 25, 150, 219, 223, 225, 226, 228–232, 234, 236, 239, 248, 249, 251, 261, 262, 264, 266, 293, 330; `docs/pilot/pilot0-readiness.ar.md`:72, 74, 87, 95, 123, 132, 135; `docs/proposal/00-summary.ar.md`:78, 79, 80, 130, 150; `docs/proposal/12-eoi-form-answers.ar.md`:132, 153, 156, 167, 181; `docs/ethics/ethics-review-request.ar.md`:49, 82, 85 |
| learner (المتدرّب) | «الطالب / الطلبة / الطلاب» for the role | `docs/PRIVACY.ar.md`:49, 56, 58, 94; `docs/DPIA.ar.md`:50; `docs/pilot/pilot0-summary-for-schools.ar.md`:17, 21, 34, 44, 66, 67, 71, 72, 74; `docs/ethics/ethics-review-request.ar.md`:69; `docs/pilot/college-test-runbook.ar.md`:32; `docs/deploy/01-tutor-server.ar.md`:350, 511; `docs/deploy/02-database-and-hosting.ar.md`:638; `packages/lab/src/content/ar/ui.ts`:40 (code comment only) |
| trainer (المدرّب) | «المدرّس» | `curricula/syllabus/tier1-school.ar.md`:3, 29, 35, 115, 137, 145, 147, 162, 164, 179; `curricula/syllabus/worksheets/tier1-worksheets.ar.md`:3, 5; `curricula/syllabus/worksheets/tier1-answers.ar.md`:3, 12, 93, 173; `curricula/syllabus/trainer-guide.ar.md`:3, 311; `docs/pilot/pilot0-summary-for-schools.ar.md`:3, 52; `docs/pilot/college-test-runbook.ar.md`:32; `docs/demo/live-demo-script.ar.md`:172 |
| trainer (المدرّب) | «معلّم المدرسة / المعلّمين» | `docs/ambassadors/briefing-pack.ar.md`:34; `docs/ambassadors/terms-of-reference.ar.md`:20; `docs/proposal/12-eoi-form-answers.ar.md`:167 |
| AI tutor (المرشد) | «المعلّم / المعلّم الذكي / المعلّم الحر / المعلم بالاسترجاع» | `docs/CONTENT-POLICY.ar.md`:19, 43, 54, 56, 58, 60, 61, 92, 93; `docs/DPIA.ar.md`:5, 14, 35, 54, 64, 65, 101, 103, 138; `docs/pilot/pilot0-readiness.ar.md`:72, 121 |
| focal point (مسؤولة حماية الطفل) | short form «مسؤولة الحماية» | `docs/pilot/pilot0-readiness.ar.md`:11, 22, 26, 40, 41, 57, 67, 68, 69, 77, 86, 98, 136, 139; `docs/pilot/college-test-runbook.ar.md`:262, 272, 281; `curricula/syllabus/trainer-guide.ar.md`:3, 23, 29, 42, 295, 330, 336; `docs/demo/live-demo-script.ar.md`:119, 181; `docs/proposal/00-summary.ar.md`:117, 182; `docs/proposal/12-eoi-form-answers.ar.md`:230; `docs/ethics/ethics-review-request.ar.md`:109 |
| focal point (مسؤولة حماية الطفل) | masculine «مسؤول الحماية» | `curricula/syllabus/field-visit-checklist.ar.md`:153, 154 |
| focal point (مسؤولة حماية الطفل) | «نقطة اتصال حماية الطفل» | `docs/DPIA.ar.md`:150 |
| anonymous reporting (قناة الإبلاغ دون ذكر الاسم) | «قناة مجهولة الهوية / القناة المجهولة» | `docs/ANTI-FRAUD.ar.md`:78; `docs/CONTENT-POLICY.ar.md`:69; `docs/pilot/pilot0-summary-for-schools.ar.md`:59; `curricula/syllabus/trainer-guide.ar.md`:295, 336 |
| messaging app (تطبيق مراسلة) | «الواتساب» (brand name) | `docs/pilot/pilot0-summary-for-schools.ar.md`:58 (`packages/lab/src/content/ar/tutor.ts`:313 is a detection pattern for learner input, not a term, and is fine) |
| Pilot 0 («التجربة الأولى (Pilot 0)») | «Pilot 0» alone, with no Arabic | `docs/pilot/pilot0-readiness.ar.md`:1, 7, 27, 45, 89, 100, 110, 112, 114, 139; `docs/ethics/ethics-review-request.ar.md`:84 |
| Pilot 0 | «التجربة الميدانية الأولى (التجربة 0)» | `docs/pilot/pilot0-summary-for-schools.ar.md`:3 |
| Pilot 0 | «تجربة المدرسة» | `docs/DPIA.ar.md`:14, 26 |
| pseudonymous (مستعار الهوية) | «مجهول / مجهول الهوية» for class-session records, which `docs/PRIVACY.ar.md`:49 says are pseudonymous | `packages/lab/src/content/ar/ui.ts`:77 («جلسة صف — تسجيل مجهول»), 78, 81; `curricula/syllabus/trainer-guide.ar.md`:118; `docs/demo/live-demo-script.ar.md`:83, 160 («برقم متدرب مجهول») |
| pseudonymous vs anonymous | the same opt-in adult statistics are called «المجهولة الهوية» at one line and the queued results «مستعارة الهوية» at another | `docs/PRIVACY.ar.md`:27 and 81 |
| verified trainees (المتدرّبون الموثّقون) | «متدرّبون في صفوف بإشراف مدرّب» (stats page label) | `packages/lab/public/stats/stats.js`:33 (outside the scanned folders; listed for completeness) |
