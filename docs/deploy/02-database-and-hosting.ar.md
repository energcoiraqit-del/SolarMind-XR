# دليل الخادم، الجزء (ب): قاعدة الإحصاءات على Supabase واستضافة موقع المختبر

تاريخ الكتابة: 12/12/2026. كُتب هذا الدليل بعد قراءة الكود فقط، ولم يُنشأ أي حساب.

**تحديث 12/12/2026 (الجولة 5):** أُصلحت أغلب نواقص القسم 10 في الكود: ملف ترحيل ثالث `20261213000000_hardening.sql`، وفحص رمز الصف في شاشة الدخول، وعرض الاختبار القبلي والبعدي مرة واحدة لكل مقعد، وإزالة محاكي XR من النسخة المنشورة، وتوجيه ملفات النشر إلى `packages/lab`، وملفا `packages/lab/.env.example` و`packages/lab/public/_headers`، وتوليد `stats/config.js` وقت البناء، وبند موافقة منفصل لاستبيان المتابعة. التفاصيل في كل قسم وفي القسم 10.

**تحديث 13/12/2026 (الجولة 7):** ملف ترحيل رابع `20261214000000_withdrawal_and_lockout.sql`: (1) الدالة الإدارية `withdraw_learner` لطلبات الانسحاب (القسم 5أ)، (2) حدّ تخمين رموز الصفوف لم يعد يحجب الرموز الصحيحة. التفاصيل في القسم 10.

**تحديث 14/12/2026:** أربعة ملفات ترحيل جديدة، من الخامس إلى الثامن: (5) `20261215000000_cohort_name_guard.sql` يحصر اسم الصف في وسم قصير ويضيف صفوف الاختبار، (6) `20261216000000_stats_integrity.sql` يجعل الرقم الرئيسي المنشور هو المتدرّبين الموثَّقين ويحدّ سجلّ محاولات الرموز، (7) `20261217000000_verified_rates.sql` يضيف النسب المحسوبة على جلسات الصفوف وحدها، (8) `20261218000000_erase_session.sql` يضيف «احذف بياناتي» برمز حذف لكل جلسة. الترتيب في القسم 3، وفحص كل ملف بعد تطبيقه في القسم 3ب.

**تحديث 14/12/2026 (لاحق):** ملفا ترحيل جديدان، التاسع والعاشر: (9) `20261219000000_register_session_erase_hash.sql` يضيف `register_session_v2` لتسجيل الحزمة القديمة `webxr-client` مع بصمة رمز الحذف (وتبقى مغلقة أمام الزوار)، (10) `20261219000100_close_delete_session.sql` **يغلق `delete_session(uuid)` أمام الزوار**: الحذف برقم الجلسة وحده لم يعد متاحًا من الموقع، والحذف الذاتي صار برمز الحذف وحده (`erase_session`). الترتيب في القسم 3، والفحص في القسم 3ب.

العلامة «للتأكد» تعني أن المعلومة غير مؤكدة من الكود. راجعها على الموقع الرسمي قبل العمل بها.

الأسعار تقريبية. **تحقّق منها على الموقع** قبل أي قرار.

---

## 0. قواعد لا تُكسر

1. **المفتاح السري لا يدخل الموقع أبدًا.** في Supabase نوعان من المفاتيح:

   | المفتاح | اسمه في لوحة Supabase | ماذا يستطيع؟ | أين يوضع؟ |
   |---|---|---|---|
   | المفتاح العام | `anon` أو `publishable` (يبدأ عادةً بـ `eyJ...` أو `sb_publishable_...`) | يستدعي الدوال الآمنة فقط. لا يقرأ أي جدول ولا يكتب فيه مباشرة، لأن الجداول مقفلة بـ RLS وصلاحياتها مسحوبة. | في الموقع، وفي `stats/config.js`. ظهوره للناس مقبول. |
   | المفتاح السري | `service_role` أو `secret` (يبدأ عادةً بـ `sb_secret_...`) | يتجاوز كل الحمايات. يقرأ كل الصفوف ويحذفها. | **لا يخرج من حاسوب المالك.** لا يوضع في الموقع، ولا في GitHub، ولا في Cloudflare، ولا في رسالة أو محادثة. |

   سبب قبول المفتاح العام: كل جدول عليه RLS بلا سياسات، وصلاحيات الجداول مسحوبة من `anon` و`authenticated`. والزائر لا يستطيع إلا استدعاء دوال `SECURITY DEFINER` تتحقق من كل قيمة وتحدّ عدد الطلبات وتعيد المجاميع فقط.
   المصدر: `packages/impact-backend/supabase/migrations/20261128000000_impact_stats.sql:55-60` و`20261212000000_lab_training_stats.sql:86-90` و`20261213000000_hardening.sql` (القسم 7 فيه: سحب الدوال الداخلية من `anon` و`authenticated` بالاسم).

2. **التسجيل يبقى مطفأً حتى تجهز القاعدة.** التفاصيل في القسم 4.

3. **خصوصية الأطفال:**
   - من عمره أقل من 15 لا يُسجَّل أبدًا. يدخل «وضع التجوّل» ولا يُستدعى أي شيء من الإحصاءات، ولا حتى بدء الجلسة (`packages/lab/src/store.ts:283-289`).
   - من 15 إلى 17 لا يُسجَّل إلا داخل صف برمز صف صحيح وفعّال، وبموافقته. والقاعدة نفسها ترفض جلسة 15-17 بلا رمز صف صحيح. ومنذ الملف الثالث ترفض أي جلسة برمز غير موجود أو معطّل لكل الأعمار (تعيد `false` ولا تحفظ شيئًا). ولا نسأله عن جنسه، والقاعدة تمحو الجنس لهذه الفئة (السطر 166).
   - الصفحة العامة تطبّق «k=5»: كل نسبة أو متوسط أو تفصيل يقل عدد أصحابه عن 5 أشخاص يُخفى.

---

## 1. ما فائدة قاعدة البيانات؟

- تحفظ أرقامًا مستعارة الهوية عن التدريب في المختبر: عدد المتدرّبين، والقطع التي فهموها، ونتائج الاختبار القبلي والبعدي، والسيناريوهات المحلولة.
- تُخرج منها صفحة إحصاءات عامة يراها أي أحد. هذا مطلوب في المعيار 5 من صندوق يونيسف للمشاريع الناشئة: نشر بيانات قابلة للقياس في الوقت الحقيقي.
- لا تحتوي أي اسم ولا أي وسيلة اتصال. الزائر لا يقرأ الصفوف، بل يقرأ المجاميع فقط.

### ما الذي يُحفظ؟ (من الأعمدة الفعلية في ملفات الترحيل)

| الجدول | الأعمدة | ملاحظة |
|---|---|---|
| `cohorts` (الصفوف) | `code`، `name`، `active`، `is_test` (الملف الخامس)، `created_at` | يديره فريق البرنامج فقط. `name` وسم قصير للصف (حروف لاتينية وأرقام ومسافة وشرطة وخط مائل، 1-40 حرفًا)، **لا تكتب فيه اسم شخص**. `is_test = true` لصفوف اختبار الكليات والتجارب الأولية، وجلساتها لا تُحسب في الإحصاءات العامة. |
| `trainee_sessions` (الجلسات) | `id` (رقم عشوائي من المتصفح)، `created_at`، `gender` (`female` أو `male` أو فارغ)، `locale`، `cohort_code`، `app_version`، `app`، `age_band` (`15-17` أو `18-24` أو `25+`)، `governorate` (أول 3 أحرف من رمز الصف)، `learner_no` (رقم المقعد 1-60)، `erase_hash` (الملف الثامن) | رقم المقعد يُحفظ فقط مع رمز صف مقبول، ولا يُنشر أبدًا. `erase_hash` بصمة SHA-256 (32 بايتًا) لرمز حذف عشوائي يبقى على جهاز المتدرّب. الرمز نفسه لا يُحفظ في القاعدة. يكون فارغًا للجلسات القديمة ولأي عميل لا يرسله. |
| `scenario_results` (السيناريوهات) | `session_id`، `scenario_id` (`s1`-`s5`)، `mastery`، `completed`، `duration_s`، `co2_avoided_kg` (دائمًا 0 في المختبر)، `solved_first_try`، `hints`، `created_at` | |
| `quiz_results` (الاختبار) | `session_id`، `phase` (`pre` أو `post`)، `score`، `total`، `created_at` | اختبار قبلي واحد وبعدي واحد لكل جلسة. `total` يجب أن يكون 8 (الملف الثالث). |
| `items_understood` (القطع المفهومة) | `session_id`، `item_id`، `check_correct`، `created_at` | الجواب الأول فقط على سؤال القطعة. |
| `cohort_attempts` (محاولات الرموز الخاطئة، الملف الثالث) | `id`، `prefix` (أول 3 أحرف فقط)، `created_at` | لحدّ تخمين رموز الصفوف. لا يُحفظ الرمز نفسه. منذ الملف السادس تُحذف الصفوف الأقدم من **ساعة** تلقائيًا (كان يومًا)، فلا يزيد الجدول على نحو 3600 صف. |
| `withdrawal_log` (سجلّ الانسحاب، الملف الرابع) | `id`، `cohort_code`، `rows_deleted`، `created_at` | سطر لكل انسحاب بـ `withdraw_learner`. لا رقم بطاقة. |
| `erase_attempts` (محاولات الحذف الفاشلة، الملف الثامن) | `id`، `created_at` | سطر لكل استدعاء فاشل لـ `erase_session`، **الوقت فقط**: لا رقم جلسة، ولا رمز، ولا عنوان IP. تُحذف الصفوف الأقدم من **ساعة** عند كل فشل (نحو 1800 صف على الأكثر). |
| `erasure_log` (سجلّ الحذف الذاتي، الملف الثامن) | `id`، `rows_deleted`، `created_at` | سطر لكل حذف ناجح بـ `erase_session`: عدد الصفوف المحذوفة والوقت فقط. **لا رقم جلسة، ولا رمز صف، ولا رقم بطاقة.** لسجلّ المساءلة في DPIA. |

### ما الذي لا يُحفظ أبدًا؟

- الاسم، والهاتف، والعنوان، والبريد.
- الصوت، والصورة، والفيديو.
- النص الحر الذي يكتبه المتدرّب (أسئلته للمرشد لا تُرسل إلى هذه القاعدة).
- عنوان IP والموقع الجغرافي. المحافظة تؤخذ من رمز الصف على الخادم فقط.
- بصمة الجهاز: لا نوع متصفح، ولا حجم شاشة، ولا بيانات عتاد.

ملاحظة: مزوّد الاستضافة قد يحفظ عناوين IP في سجلات تقنية قصيرة العمر. هذه لا تُنسخ إلى القاعدة (`docs/PRIVACY.md:63`).

---

## 2. إنشاء مشروع Supabase (يفعله المالك بنفسه)

لم يُنشأ لك أي حساب. افعل هذه الخطوات بنفسك.

1. افتح `https://supabase.com` وسجّل حسابًا. استعمل بريد الشركة، لا بريدًا شخصيًا.
2. اختر **New project**.
3. الاسم: مثلًا `solarmind-lab`.
4. **المنطقة (Region):** اختر **Frankfurt** (`eu-central-1`). الأسباب:
   - هي أقرب منطقة إلى العراق بين مناطق Supabase المعروفة، فالاستجابة أسرع.
   - هي داخل الاتحاد الأوروبي، فتخضع لقواعد GDPR. والمشروع يعتمد مبادئ GDPR معيارًا لأنه لا يوجد في العراق قانون عام نافذ لحماية البيانات حتى الآن (`docs/PRIVACY.md:82`، والمعلومة نفسها هناك «للتأكد» مع مستشار قانوني).
   - هي المنطقة المذكورة أصلًا في وثائق المشروع (`packages/impact-backend/README.md`)، فلا تتعارض الوثائق.
   - إن اشترط شريك أو وزارة استضافة داخل العراق، فالقاعدة تعمل على أي PostgreSQL 15 أو أحدث (`docs/DPIA.md:48`).
   - **لا يمكن تغيير المنطقة بعد الإنشاء** (للتأكد). اخترها بعناية.
5. **كلمة مرور قاعدة البيانات (Database password):**
   - اضغط زر التوليد التلقائي لتحصل على كلمة طويلة وعشوائية.
   - احفظها فورًا في مدير كلمات مرور (مثل Bitwarden أو KeePassXC).
   - لا تحفظها في ملف داخل المشروع، ولا في رسالة، ولا في صورة شاشة.
   - تحتاجها لاحقًا لطريق CLI وللنسخ الاحتياطي.
6. الخطة: **Free** تكفي للتجربة.
   - المجانية: مشروعان نشطان تقريبًا، ونحو 500 MB لقاعدة البيانات. **يتوقف المشروع المجاني مؤقتًا (pause) بعد نحو أسبوع بلا نشاط.** تحقّق من الموقع.
   - Pro: نحو 25 دولارًا في الشهر. فيها نسخ احتياطي يومي ولا توقف تلقائي. تحقّق من الموقع.
   - رأيي: المجانية للتجربة الأولى. وقبل بدء الصفوف الحقيقية فكّر في Pro، لأن توقف المشروع أثناء التجربة يُضيع بيانات الحصة.
7. انتظر حتى يجهز المشروع (دقيقة أو دقيقتان).

---

## 3. تطبيق ملفات الترحيل (migrations) العشرة بالترتيب

يجب تطبيق الملفات **بهذا الترتيب**:

1. `packages/impact-backend/supabase/migrations/20261128000000_impact_stats.sql`
2. `packages/impact-backend/supabase/migrations/20261212000000_lab_training_stats.sql`
3. `packages/impact-backend/supabase/migrations/20261213000000_hardening.sql` (إصلاحات ما قبل الإطلاق، القسم 10)
4. `packages/impact-backend/supabase/migrations/20261214000000_withdrawal_and_lockout.sql` (دالة الانسحاب وحدّ التخمين العادل)
5. `packages/impact-backend/supabase/migrations/20261215000000_cohort_name_guard.sql` (جديد)
6. `packages/impact-backend/supabase/migrations/20261216000000_stats_integrity.sql` (جديد)
7. `packages/impact-backend/supabase/migrations/20261217000000_verified_rates.sql` (جديد)
8. `packages/impact-backend/supabase/migrations/20261218000000_erase_session.sql` (جديد)
9. `packages/impact-backend/supabase/migrations/20261219000000_register_session_erase_hash.sql` (جديد)
10. `packages/impact-backend/supabase/migrations/20261219000100_close_delete_session.sql` (جديد، يُطبَّق بعد التاسع)

كل ملف يعدّل ما قبله. إن طبّقت ملفًا قبل الذي يسبقه فسيفشل. ولا يعدّل أيّ ملف جديد ملفًا قديمًا، فإن كانت الملفات الأربعة الأولى مطبّقة من قبل، فطبّق الخامس ثم السادس ثم السابع ثم الثامن ثم التاسع ثم العاشر فقط. وإن كانت الثمانية الأولى مطبّقة، فطبّق التاسع ثم العاشر.

### ماذا يضيف كل ملف جديد؟

| الملف | ماذا يضيف |
|---|---|
| 5. `cohort_name_guard` | (1) قيد `cohorts_name_code_label` على `cohorts.name`: حروف لاتينية وأرقام ومسافة وشرطة وخط مائل فقط، من 1 إلى 40 حرفًا، بلا مسافة في البداية أو النهاية، حتى لا يُكتب فيه اسم مدرسة أو مدرّب أو متدرّب. إن وُجدت أسماء قديمة لا تطابق القاعدة يُضاف القيد «غير مُتحقَّق منه» (`NOT VALID`)، فيُطبَّق على كل صف جديد أو معدَّل فورًا، وتظهر رسالة `NOTICE` بعدد الأسماء التي يجب تغييرها. (2) العمود `cohorts.is_test`: صفوف اختبار الكليات والتجارب الأولية لا تُحسب جلساتها في `get_public_stats_v2` ولا في `get_public_stats` القديمة. |
| 6. `stats_integrity` | (1) `get_public_stats_v2` تعيد المفاتيح القديمة كلها كما هي، وتضيف: `headline` (قيمته `verifiedTrainees`، أي الرقم الذي يُعرض أولًا)، و`unverifiedTrainees` (الجلسات بلا رمز صف)، والكائن `verified` (المتدرّبون، والفئات العمرية، والسيناريوهات المحلولة، والقطع المفهومة، لجلسات الصفوف فقط، مع k=5). السبب: أي أحد يملك المفتاح العام يستطيع فتح جلسات بلا رمز صف ببرنامج آلي، فالعدد الكلي `trainees` قابل للتضخيم. (2) `cohort_lookup`: الرمز الذي لا يمكن أن يكون رمز صف (خارج `^[A-Z0-9-]{4,32}$`) يُرفض فورًا دون كتابة أي صف، وحدّ عام جديد: 600 رمز غير موجود في 10 دقائق لكل البادئات معًا، فوق حدّ 30 لكل بادئة. والرمز الصحيح المفعّل يُقبل دائمًا قبل أي حدّ. (3) مدة حفظ `cohort_attempts` صارت ساعة واحدة بدل يوم. (4) الدالتان المعاد إنشاؤهما تعملان بـ `search_path = ''` وبأسماء كاملة. |
| 7. `verified_rates` | `get_public_stats_v2` تضيف داخل `verified` النسب لجلسات الصفوف فقط: `genderReported` و`femalePct` و`firstTryPct` و`quiz` (`preCount` و`postCount` و`preAvgPct` و`postAvgPct` و`pairedCount` و`gainPct`) و`itemChecks` (`answered` و`firstTryPct`)، مع k=5. **في التقارير اعرض نسب `verified` لا النسب العامة.** |
| 8. `erase_session` | (1) العمود `trainee_sessions.erase_hash` (بصمة SHA-256 لرمز حذف يُنشأ على الجهاز). (2) الدالة `register_lab_session_v2`: التسجيل نفسه (تستدعي `register_lab_session` دون تغيير) ومعه `p_erase_hash` (64 حرفًا ست عشريًا). تُحفظ البصمة فقط على جلسة ليس لها بصمة، وخلال ساعة من إنشائها. (3) الدالة `erase_session(رقم الجلسة، رمز الحذف)`: تحذف الجلسة وكل نتائجها، وتعيد **عدد الصفوف المحذوفة فقط**. وتعيد 0 للرقم غير الموجود، وللرمز الخاطئ، وللجلسة بلا بصمة، وللمدخل المشوّه، دون تمييز بينها. (4) الجدول `erase_attempts`: المحاولات الفاشلة، الوقت فقط، تُحفظ ساعة، والحد 300 فشل في 10 دقائق لكل المستدعين معًا (ثم الخطأ `54000`)، والرمز الصحيح يُقبل دائمًا. (5) الجدول `erasure_log`: سطر لكل حذف ناجح، فيه عدد الصفوف والوقت فقط. |
| 9. `register_session_erase_hash` | الدالة `register_session_v2`: تسجيل الحزمة القديمة `webxr-client` نفسه (تستدعي `register_session` دون تغيير) ومعه `p_erase_hash`. تُحفظ البصمة بالقواعد نفسها: على جلسة `webxr-client` فقط (لا على جلسة مختبر أبدًا)، وليس لها بصمة، وخلال ساعة من إنشائها. **ليست مفتوحة للزوار**، مثل `register_session` منذ الملف الثالث، لأن الحزمة القديمة غير منشورة؛ وتُمنح لـ `service_role` وحده إن وُجد. |
| 10. `close_delete_session` | يسحب صلاحية تنفيذ `delete_session(uuid)` من `public` و`anon` و`authenticated`، ويبقيها لـ `service_role` (على الخادم فقط) لطريق الحذف اليدوي. **لا يحذف الدالة.** بعده يتلقى الزائر الخطأ «permission denied» (`42501`). |

**تنبيه عن `delete_session(uuid)` القديمة:** هي تحذف الجلسة برقمها وحده، وذلك الرقم يُرسَل مع كل عملية كتابة، وتجيب `true` أو `false`، أي تكشف هل الرقم موجود. لذلك **أغلقها الملف العاشر أمام الزوار** (`anon` و`authenticated`)، بعد أن صار المختبر والحزمة القديمة كلاهما يحذفان برمز الحذف (`erase_session`). لا تسحبها يدويًا ولا تحذفها: طبّق الملف العاشر، فهو يبقيها لـ `service_role` (طريق الحذف اليدوي). وإن طبّقت الثامن دون العاشر، بقيت مفتوحة للزوار.

**اختر طريقًا واحدًا فقط** (المحرر أو CLI). لا تخلط بينهما. السبب أن CLI يسجّل ما طبّقه في جدول خاص، ولا يعرف بما لصقته يدويًا، فيحاول تطبيقه مرة ثانية فيفشل.

### الطريق (أ): لصق في SQL Editor (الأسهل، ويُنصح به)

1. افتح الملف الأول على حاسوبك بمحرر نصوص (مثل Notepad أو VS Code).
2. حدّد كل النص (`Ctrl+A`) وانسخه (`Ctrl+C`).
3. في لوحة Supabase افتح **SQL Editor** ثم **New query**.
4. الصق النص، ثم اضغط **Run**.
5. يجب أن تظهر رسالة نجاح مثل `Success. No rows returned`.
6. افتح استعلامًا جديدًا، وكرّر الخطوات نفسها مع الملف الثاني، ثم مع كل ملف بعده بالترتيب حتى الملف العاشر.
7. إن ظهر خطأ، فلا تشغّل الملف مرة ثانية فوق نفسه. اقرأ القسم 9.

ملاحظة: قد تعرض Supabase تحذيرًا قبل التشغيل لأن الملف يحتوي أوامر مثل `revoke` أو `drop constraint`. هذا متوقع في الملف الثاني (السطر 48 يحذف قيدًا قديمًا ويعيد إنشاءه). وافق إن كنت تشغّل الملفات بالترتيب الصحيح.

### الطريق (ب): Supabase CLI (لمن يعرف سطر الأوامر)

هذا الطريق يتطلب تنزيل أداة Supabase CLI. افعل ذلك بنفسك إن أردت.

```bash
cd packages/impact-backend
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push
```

- `<project-ref>` هو الجزء الأول من عنوان المشروع. مثلًا في `https://abcdefgh.supabase.co` يكون `abcdefgh`.
- `link` و`db push` يطلبان كلمة مرور قاعدة البيانات من الخطوة 2.
- `db push` يطبّق الملفات حسب ترتيب التاريخ في أسمائها، فالترتيب صحيح تلقائيًا.
- **للتأكد:** المجلد `packages/impact-backend/supabase` لا يحتوي ملف `config.toml`. قد يطلب CLI تشغيل `npx supabase init` أولًا، وهذا ينشئ ملفًا جديدًا في المشروع. لا ترفعه إلى GitHub قبل مراجعته.
- إن كنت قد طبّقت الملفات باللصق، ثم أردت الانتقال إلى CLI، فأخبر CLI بذلك أولًا:

```bash
npx supabase migration repair --status applied 20261128000000
npx supabase migration repair --status applied 20261212000000
npx supabase migration repair --status applied 20261213000000
npx supabase migration repair --status applied 20261214000000
npx supabase migration repair --status applied 20261215000000
npx supabase migration repair --status applied 20261216000000
npx supabase migration repair --status applied 20261217000000
npx supabase migration repair --status applied 20261218000000
npx supabase migration repair --status applied 20261219000000
npx supabase migration repair --status applied 20261219000100
```

(اكتب سطرًا فقط لكل ملف طبّقته فعلًا باللصق.)

### كيف تتأكد من النجاح؟

شغّل هذا في SQL Editor:

```sql
select table_name
from information_schema.tables
where table_schema = 'public'
order by table_name;
```

يجب أن تظهر **9 جداول** (بعد الملف الثامن):

```
cohort_attempts
cohorts
erase_attempts
erasure_log
items_understood
quiz_results
scenario_results
trainee_sessions
withdrawal_log
```

ثم الدوال:

```sql
select p.proname
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
order by p.proname;
```

يجب أن تظهر هذه الدوال الـ **16** (وقد تظهر دوال أخرى من Supabase نفسها):

```
assert_lab_session
check_cohort
cohort_lookup
delete_session
erase_session
get_public_stats
get_public_stats_v2
record_item
record_quiz
record_result
record_scenario
register_lab_session
register_lab_session_v2
register_session
register_session_v2
withdraw_learner
```

ثم تأكد أن RLS مفعّل على الجداول التسعة:

```sql
select relname, relrowsecurity
from pg_class
where relnamespace = 'public'::regnamespace
  and relname in ('cohorts','trainee_sessions','scenario_results','quiz_results','items_understood',
                  'cohort_attempts','withdrawal_log','erase_attempts','erasure_log');
```

يجب أن تكون قيمة `relrowsecurity` هي `true` في الصفوف التسعة.

ثم جرّب الصفحة العامة من القاعدة:

```sql
select public.get_public_stats_v2();
```

يجب أن ترى JSON فيه `"trainees" : 0` و`"k" : 5` و`"headline" : "verifiedTrainees"` والكائن `"verified"`.

**فحص الصلاحيات (مهم):** في Supabase تُعطى الدوال الجديدة صلاحية التنفيذ للزوار تلقائيًا. الملف الثالث يسحبها بالاسم من الدوال الداخلية ومن دوال الحزمة القديمة. افحص:

```sql
select f, has_function_privilege('anon', f, 'execute') as anon_can_call
from unnest(array[
  'public.assert_lab_session(uuid)',
  'public.cohort_lookup(text)',
  'public.register_session(uuid, text, text, text, text)',
  'public.record_result(uuid, text, integer, boolean, integer, numeric)',
  'public.withdraw_learner(text, integer)',
  'public.register_session_v2(uuid, text, text, text, text, text)',
  'public.delete_session(uuid)',
  'public.check_cohort(text)',
  'public.register_lab_session(uuid, text, text, text, text, text, integer)',
  'public.get_public_stats_v2()',
  'public.register_lab_session_v2(uuid, text, text, text, text, text, integer, text)',
  'public.erase_session(uuid, text)'
]) as f;
```

- يجب أن تكون النتيجة `false` للسبع الأولى، و`true` للخمس الباقية.
- إن ظهرت `true` لإحدى الأربع الأولى، فالملف الثالث لم يُطبَّق. طبّقه. وإن ظهرت `true` للخامسة (`withdraw_learner`)، فالملف الرابع لم يُطبَّق.
- إن ظهر خطأ «function ... does not exist» عند `register_session_v2`، فالملف التاسع لم يُطبَّق. وإن ظهرت `true` لها، فأعد تطبيق آخر جزء منه (سحب الصلاحية).
- **`delete_session` مغلقة الآن:** يجب أن تكون `false`. إن ظهرت `true`، فالملف العاشر لم يُطبَّق. طبّقه.

### 3ب. فحص بعد تطبيق كل ملف جديد (الخامس إلى العاشر)

شغّل كل فحص في SQL Editor بعد تطبيق ملفه. الفحوص التي تنشئ بيانات مكتوبة داخل كتلة `do` تنتهي بخطأ مقصود يبدأ بـ `CHECK`. هذا الخطأ **يلغي كل ما كتبته الكتلة** (rollback)، فلا يبقى في القاعدة صف ولا جلسة اختبار، وتقرأ النتيجة في نص رسالة الخطأ نفسها.

**بعد الملف الخامس (`cohort_name_guard`):**

```sql
-- (أ) القيد موجود ومُتحقَّق منه
select conname, convalidated from pg_constraint where conname = 'cohorts_name_code_label';
```

- يجب أن يظهر صف واحد و`convalidated = true`. إن كانت `false` فهناك أسماء صفوف قديمة لا تطابق القاعدة: اعرضها بـ `select code, name from public.cohorts;` وغيّرها إلى وسوم قصيرة، ثم شغّل `alter table public.cohorts validate constraint cohorts_name_code_label;`.

```sql
-- (ب) اسم فيه علامات غير مسموحة يُرفض
do $$
begin
  insert into public.cohorts (code, name) values ('TST-CHK2', 'Mr Ahmed''s class!');
  raise exception 'CHECK FAIL: the label was accepted (migration 5 missing)';
exception when check_violation then
  raise notice 'CHECK OK: the label was refused';
end $$;
```

- يجب أن تظهر `CHECK OK` في الرسائل. إن ظهر خطأ `CHECK FAIL` فالملف الخامس غير مطبّق.

```sql
-- (ج) صف الاختبار لا يُحسب في الإحصاءات العامة
do $$
declare b int; a int;
begin
  insert into public.cohorts (code, name) values ('TST-CHK1', 'Check only');
  perform public.register_lab_session(gen_random_uuid(), '18-24', null, 'TST-CHK1', 'check', 'ar', 1);
  b := (public.get_public_stats_v2() ->> 'verifiedTrainees')::int;
  update public.cohorts set is_test = true where code = 'TST-CHK1';
  a := (public.get_public_stats_v2() ->> 'verifiedTrainees')::int;
  raise exception 'CHECK (rolled back): before=% after=% (expected after = before - 1)', b, a;
end $$;
```

- يجب أن تكون `after` أقل من `before` بواحد. إن تساويا فصفوف الاختبار ما زالت تُحسب.

**بعد الملف السادس (`stats_integrity`):**

```sql
select
  public.get_public_stats_v2()::jsonb ?& array['headline','verifiedTrainees','unverifiedTrainees','verified','trainees'] as keys_ok,
  public.get_public_stats_v2() ->> 'headline' as headline,
  (select count(*) from public.cohort_attempts where created_at < now() - interval '1 hour') as attempts_older_than_1h,
  (select proconfig from pg_proc where oid = 'public.cohort_lookup(text)'::regprocedure) as lookup_config;
```

- المتوقع: `keys_ok = true`، و`headline = verifiedTrainees`، و`attempts_older_than_1h = 0`، و`lookup_config` هي `{search_path=""}`.
- **في كل تقرير وصفحة عامة اعرض `verifiedTrainees` رقمًا رئيسيًا.** `trainees` يشمل جلسات بلا رمز صف لا يمكن التحقق منها، وبقي للتوافق فقط.

**بعد الملف السابع (`verified_rates`):**

```sql
select
  (public.get_public_stats_v2()::jsonb -> 'verified') ?& array['trainees','byAgeBand','scenariosSolved','itemsUnderstood',
                                                              'genderReported','femalePct','firstTryPct','quiz','itemChecks'] as verified_keys_ok,
  public.get_public_stats_v2()::jsonb -> 'verified' -> 'quiz' as verified_quiz;
```

- المتوقع: `verified_keys_ok = true`، و`verified_quiz` كائن فيه `preCount` و`postCount` و`preAvgPct` و`postAvgPct` و`pairedCount` و`gainPct` (قيمها `null` ما دام العدد أقل من 5، وهذا حماية k=5 لا خطأ).

**بعد الملف الثامن (`erase_session`):**

```sql
-- (أ) رقم جلسة عشوائي يعيد 0
select public.erase_session(gen_random_uuid(), 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA') as must_be_0;
```

- يجب أن تكون النتيجة `0`. (يكتب هذا الفحص سطرًا واحدًا في `erase_attempts` فيه الوقت فقط، ويُحذف بعد ساعة.)

```sql
-- (ب) دورة كاملة: تسجيل بالبصمة، رمز خاطئ يعيد 0، الرمز الصحيح يحذف
do $$
declare
  v_id    uuid := gen_random_uuid();
  v_token text := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  v_wrong int;
  v_right int;
begin
  perform public.register_lab_session_v2(v_id, '25+', null, null, 'check', 'ar', null,
                                         encode(sha256(convert_to(v_token, 'UTF8')), 'hex'));
  v_wrong := public.erase_session(v_id, replace(gen_random_uuid()::text, '-', ''));
  v_right := public.erase_session(v_id, v_token);
  raise exception 'CHECK (rolled back): wrong=% right=% left=% (expected 0, 1, 0)',
    v_wrong, v_right, (select count(*) from public.trainee_sessions where id = v_id);
end $$;
```

- المتوقع: `wrong=0 right=1 left=0`. الرمز في هذا الفحص يُنشأ داخل الكتلة ويُلغى معها، فلا تكتب رمزًا حقيقيًا هنا.
- ثم أعد فحص الصلاحيات أعلاه: يجب أن تكون `erase_session` و`register_lab_session_v2` بقيمة `true`.
- تأكد أن الجدولين الجديدين لا يحتويان أي رقم جلسة:

```sql
select table_name, column_name
from information_schema.columns
where table_schema = 'public' and table_name in ('erase_attempts', 'erasure_log')
order by table_name, ordinal_position;
```

- المتوقع: `erase_attempts` فيه `id` و`created_at` فقط، و`erasure_log` فيه `id` و`rows_deleted` و`created_at` فقط.

**بعد الملف التاسع (`register_session_erase_hash`):**

```sql
-- جلسة webxr-client بالبصمة، ثم الحذف بالرمز (يُلغى كل شيء في النهاية)
do $$
declare
  v_id    uuid := gen_random_uuid();
  v_token text := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  v_right int;
begin
  perform public.register_session_v2(v_id, 'ar', null, null, 'check',
                                     encode(sha256(convert_to(v_token, 'UTF8')), 'hex'));
  v_right := public.erase_session(v_id, v_token);
  raise exception 'CHECK (rolled back): right=% left=% (expected 1, 0)',
    v_right, (select count(*) from public.trainee_sessions where id = v_id);
end $$;
```

- المتوقع: `right=1 left=0`. (يعمل هذا الفحص لأن SQL Editor يعمل بصلاحية مالك القاعدة؛ أما الزائر فلا يستطيع استدعاء `register_session_v2`.)

**بعد الملف العاشر (`close_delete_session`):**

- أعد فحص الصلاحيات أعلاه: يجب أن تكون `delete_session` بقيمة `false`.
- وتأكد أنها ما زالت موجودة ومتاحة لدور الخادم:

```sql
select has_function_privilege('service_role', 'public.delete_session(uuid)', 'execute') as service_role_can_call,
       has_function_privilege('authenticated', 'public.delete_session(uuid)', 'execute') as authenticated_can_call;
```

- المتوقع: `service_role_can_call = true` و`authenticated_can_call = false`.
- فحص اختياري بدور الزائر (للتأكد أن SQL Editor يسمح بتبديل الدور في مشروعك):

```sql
begin;
set local role anon;
select public.delete_session(gen_random_uuid());
rollback;
```

- المتوقع: الخطأ `permission denied for function delete_session`. ثم يُلغى كل شيء بـ `rollback`.

---

## 4. عنوان المشروع والمفتاح العام، وأين يوضعان

### أين تجدهما؟

في لوحة المشروع: **Project Settings → API** أو **Project Settings → API Keys** أو زر **Connect** في الأعلى (أسماء القوائم تتغير أحيانًا، للتأكد).

- **Project URL:** مثل `https://abcdefgh.supabase.co`.
- **المفتاح العام:** `anon` (في تبويب Legacy API keys) أو `publishable`.

**تنبيه (للتأكد):** المختبر يرسل المفتاح في ترويستين معًا: `apikey` و`Authorization: Bearer` (`packages/lab/src/telemetry/transports.ts:159`). هذا مضمون مع مفتاح `anon` القديم (يبدأ بـ `eyJ`). أما مفتاح `sb_publishable_...` الجديد فقد لا يُقبل في ترويسة `Authorization`. لذلك:
- استعمل مفتاح `anon` من تبويب **Legacy API keys** إن كان متاحًا.
- وإن استعملت `publishable`، فتأكد بالاختبار في القسم 8 أن الصفوف تصل فعلًا.

**لا تنسخ** `service_role` ولا `secret`.

### الأسماء الدقيقة في المختبر

هذه كل متغيرات `VITE_` التي يقرؤها المختبر `packages/lab`:

| المتغير | القيمة | ماذا يفعل؟ |
|---|---|---|
| `VITE_SUPABASE_URL` | `https://<project-ref>.supabase.co` | عنوان القاعدة. |
| `VITE_SUPABASE_ANON_KEY` | المفتاح العام فقط | مفتاح الاستدعاء. |
| `VITE_TELEMETRY` | `mock` فقط، أو اتركه فارغًا | للعرض المحلي دون خادم. **لا تضعه في الاستضافة.** |
| `VITE_TUTOR_URL` | اتركه فارغًا في هذا الجزء | خاص ببوابة المرشد (الجزء أ). |

متغيرات أخرى في المستودع لا تخص المختبر:
- `VITE_IMPACT_MOCK` في `packages/webxr-client/.env.example` (الحزمة القديمة).
- ملف `packages/tutor-gateway/.env.example` خاص بالبوابة (الجزء أ)، وكل قيمه تبقى على الخادم.
- الملف `packages/lab/.env.example` فيه هذه المتغيرات مع شرح لكل منها. انسخه إلى `packages/lab/.env.local` للتجربة المحلية.

متغير بناء ليس من نوع `VITE_`: `BASE_PATH`. الافتراضي `./` (`packages/lab/vite.config.ts:5`)، وهو يعمل من جذر النطاق ومن مسار فرعي. لا تحتاج إلى تغييره مع Cloudflare Pages.

### كيف يعمل `TELEMETRY_MODE`؟

`TELEMETRY_MODE` **ليس متغيرًا تضبطه بيدك**. البرنامج يحسبه وحده عند البناء (`packages/lab/src/telemetry.ts:32-47`):

| الحالة | `TELEMETRY_MODE` | النتيجة |
|---|---|---|
| `VITE_SUPABASE_URL` و`VITE_SUPABASE_ANON_KEY` موجودان معًا | `supabase` | يُرسل إلى القاعدة، بعد الموافقة فقط. |
| غير موجودين، و`VITE_TELEMETRY=mock` | `mock` | يبقى في ذاكرة المتصفح ولا يُرسل شيئًا. |
| غير ذلك | `off` | لا يُسجَّل شيء. الشارة تقول «وضع التجوّل». |

إذن:
- **لإبقاء التسجيل مطفأً:** لا تضع المتغيرين في الاستضافة. هذا هو الوضع الآن.
- **لتشغيله:** ضع المتغيرين في الاستضافة، ثم **أعد البناء والنشر**. قيم `VITE_` تُكتب داخل الملفات وقت البناء، فتغييرها في لوحة الاستضافة لا يؤثر حتى تبني من جديد.
- **الترتيب مهم جدًا:** طبّق ملفات الترحيل العشرة وتحقق منها (القسم 3) **قبل** وضع المتغيرين. لو وُضعا والقاعدة فارغة لرفض الخادم الطلبات برمز `PGRST...`. والمختبر يعدّ هذا الرفض نهائيًا فيحذف الحدث من الطابور (`transports.ts:177`)، فتضيع بيانات تلك الحصة.
- حتى في وضع `supabase` لا يُسجَّل أحد إلا بعد الموافقة، ولا يُسجَّل من هم دون 15 أبدًا (`store.ts`، الدالة `enterLab`).
- منذ الجولة 5: إن رفض الخادم الجلسة نفسها (رمز صف غير موجود، أو القاعدة غير جاهزة، أو حدّ الطلبات)، يحذف المختبر أحداث تلك الجلسة من الطابور، ويوقف التسجيل، فتتحول الشارة إلى «وضع التجوّل»، ويقول المرشد للمتدرّب ذلك. فلا تبقى الشارة تقول «يُسجَّل» والأحداث تُحذف.

### أين تضع القيم؟

| المكان | ماذا تفعل؟ |
|---|---|
| حاسوبك (تجربة محلية) | أنشئ ملف `packages/lab/.env.local` (لا يُرفع إلى GitHub لأن `.gitignore` يستثني `.env.local`)، وضع فيه السطرين أدناه، ثم أعد تشغيل خادم التطوير. |
| الاستضافة (Cloudflare Pages) | متغيرات البيئة في إعدادات المشروع. التفاصيل في القسم 6. |
| صفحة الإحصاءات العامة | **لا شيء.** الصفحة ثابتة ولا تقرأ متغيرات `VITE_` بنفسها، لكن البناء يكتب `dist/stats/config.js` من **القيمتين نفسيهما** (`packages/lab/vite.config.ts`، الإضافة `solarmind:stats-config`). فالمختبر والصفحة يشيران دائمًا إلى القاعدة نفسها. الملف `packages/lab/public/stats/config.js` يبقى فارغًا في المستودع، ولا تملؤه بيدك إلا إن استضفت `stats.html` وحدها دون هذا البناء. |

```bash
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-key>
```

ما دام البناء بلا المتغيرين (فيبقى `config.js` فارغًا)، تعرض صفحة الإحصاءات أرقامًا **وهمية** تحت شريط أحمر «بيانات تجريبية وهمية للعرض فقط» وعلامة مائية. هذا مقصود، فلا تنشر الرابط للناس قبل ربطها.

---

## 5. إنشاء رمز صف للتجربة (الصيغة AAA-XXXX)

### القواعد من الكود

- المختبر يقبل الصيغة `AAA-XXXX` فقط: 3 أحرف لاتينية للمحافظة، ثم شرطة، ثم 4 أحرف أو أرقام (`packages/lab/src/telemetry/cohort.ts:13`).
- المختبر يفحص **الشكل فقط**. القاعدة تقرر هل الرمز حقيقي وفعّال (الجدول `public.cohorts`).
- القاعدة تقبل صيغًا أوسع (`^[A-Z0-9-]{4,32}$`)، لكن المختبر يرفض غير `AAA-XXXX`. **التزم بـ `AAA-XXXX` دائمًا.**
- المحافظة تُؤخذ على الخادم من أول 3 أحرف (`20261212000000_lab_training_stats.sql:167`).
- رموز محافظات فروع الشركة التي تُستعمل في التجربة (القائمة الكاملة لكل المحافظات في `packages/lab/src/telemetry/README.md`):

| الرمز | المحافظة |
|---|---|
| ERB | أربيل |
| BGD | بغداد |
| ANB | الأنبار (الفلوجة) |

### الخطوات

1. افتح **SQL Editor** في Supabase.
2. **اجعل الجزء الأخير عشوائيًا من الحروف والأرقام كلها**، لا `0001`، ولا أرقامًا ست عشرية فقط. السبب: من يعرف رمز الصف يستطيع إضافة جلسات إليه. الملف الثالث يحدّ التخمين (30 رمزًا خاطئًا لكل بادئة محافظة في 10 دقائق)، والرمز العشوائي من 36 رمزًا يجعل التخمين أصعب بكثير (نحو 1.7 مليون احتمال لكل محافظة، بدل 65 ألفًا مع `md5`).
3. شغّل هذا الأمر (مثال لصف في بغداد):

```sql
insert into public.cohorts (code, name)
values (
  'BGD-' || (
    select string_agg(substr('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', 1 + floor(random() * 36)::int, 1), '')
    from generate_series(1, 4)
  ),
  'BGD class A 1/2027'
)
returning code;
```

4. سيظهر الرمز الجديد، مثل `BGD-7F3A`. اكتبه في سجل التجربة الورقي.
5. في `name` اكتب وصفًا قصيرًا للصف فقط: حروف لاتينية وأرقام ومسافة وشرطة وخط مائل، 40 حرفًا أو أقل (الملف الخامس يرفض غير ذلك). **لا تكتب اسم مدرسة أو مدرّب أو متدرّب.**
   - **صفوف اختبار الكليات والتجارب الأولية لا تُحسب متدرّبين:** بعد إنشاء الرمز شغّل `update public.cohorts set is_test = true where code = 'BGD-XXXX';` (ضع الرمز الحقيقي). عندها لا تظهر جلساته في صفحة الإحصاءات العامة.
6. أعطِ الرمز للمدرّب، ليكتبه على السبورة داخل الصف فقط. لا تنشره في مجموعات عامة.
7. اطبع بطاقات المقاعد من 1 إلى 60. كل متدرّب يأخذ رقمًا مختلفًا. القائمة التي تربط الرقم بالاسم تبقى عند المدرسة.

### بعد انتهاء الصف

```sql
update public.cohorts set active = false where code = 'BGD-7F3A';
```

- **لا تحذف** صفًا له جلسات. القاعدة ترفض الحذف إن كانت فيه أرقام مقاعد أو جلسات لمن دون 18. عطّله بـ `active = false` بدلًا من ذلك.
- لعرض كل الصفوف:

```sql
select code, name, active, created_at from public.cohorts order by created_at;
```

### 5أ. طلب انسحاب متدرّب (يفعله مسؤول البيانات وحده)

الطريق: المتدرّب أو وليّ أمره ← المدرّب ← مسؤول البيانات. يرسل المدرّب **رمز الصف ورقم البطاقة فقط**، ولا يرسل الاسم أبدًا.

1. افتح **SQL Editor** في لوحة Supabase (يعمل بصلاحية المالك).
2. شغّل (غيّر الرمز والرقم):

```sql
select public.withdraw_learner('BGD-7F3A', 17);
```

3. الناتج عدد الصفوف المحذوفة (الجلسات ونتائجها). إن كان 0 فتأكد من الرمز والرقم مع المدرّب.
4. أخبر المدرّب أن الحذف تمّ، ودوّن التاريخ والصف فقط (دون رقم البطاقة) في سجل الانسحاب في `docs/DPIA.md`.

- الدالة **لا يستطيع الموقع ولا الزوار تشغيلها** (مسحوبة من `anon` و`authenticated`)، وتُمنح لـ `service_role` إن وُجد. لا تضع مفتاح `service_role` في أي موقع أو ملف.
- تحفظ القاعدة سطرًا في الجدول `withdrawal_log` فيه رمز الصف وعدد الصفوف المحذوفة والوقت، دون رقم البطاقة.
- إن استعمل متدرّبان الرقم نفسه في صف واحد خطأً، يُحذف الاثنان. هذا مقصود: في الشك يُحذف أكثر لا أقل.
- الجلسات **دون رمز صف** لا تحمل رقم بطاقة، فلا يمكن العثور عليها، وتُحذف عند انتهاء مدة الاحتفاظ.
- تحتفظ المدرسة بقائمة البطاقات والأسماء حتى تنتهي آخر متابعة للدورة (بعد 6 أشهر)، ثم تُتلفها. بعدها لا يمكن تنفيذ انسحاب برقم البطاقة.

---

## 6. استضافة موقع المختبر

> **الحالة في 16/12/2026:** العرض الحي بلا قاعدة بيانات (`npm run build:demo`، لا يسجّل أي بيانات) منشور على **Cloudflare Workers static assets** على العنوان https://solarmind-lab.energcoiraqit.workers.dev، وصفحة الإحصاءات بأرقام تجريبية على https://solarmind-lab.energcoiraqit.workers.dev/stats?demo=1. والعنوان `solarmind-lab.pages.dev` لم يُنشأ قط وهو غير موجود. وما يلي يبقى الطريق العام للبناء الكامل لاحقًا (مع قاعدة البيانات). والمستودع العام منذ 16/12/2026: https://github.com/energcoiraqit-del/SolarMind-XR.

### التوصية: Cloudflare Pages

| الخيار | يعمل مع مستودع خاص مجانًا؟ | ملاحظات |
|---|---|---|
| **Cloudflare Pages (موصى به)** | نعم | مجاني. حركة غير محدودة للملفات الثابتة. يدعم ملف `_headers` لترويسات الأمان. نطاق مخصص مجاني وشهادة HTTPS تلقائية. التراجع إلى نشر سابق بضغطة. حدود الخطة المجانية تقريبًا: 500 بناء في الشهر، و20,000 ملف، و25 MB للملف الواحد. تحقّق من الموقع. أكبر ملف في المختبر الآن نحو 2.1 MB، فهو ضمن الحد. |
| Netlify | نعم | يعمل أيضًا ويدعم `_headers`. الخطة المجانية محدودة الحركة والبناء (للتأكد). |
| GitHub Pages | **لا** | على الخطة المجانية يحتاج مستودعًا **عامًا**. والمستودع الآن **خاص**. يحتاج خطة مدفوعة (GitHub Pro نحو 4 دولارات شهريًا، تحقّق من الموقع)، أو جعل المستودع عامًا. وملف النشر نفسه يقول ذلك (`.github/workflows/deploy-pages.yml:3-5`). |
| Vercel | نعم تقنيًا | الخطة المجانية Hobby **لغير الاستعمال التجاري** (للتأكد). المشروع تملكه شركة، فهذا قد يخالف الشروط. |

لماذا Cloudflare Pages؟ يعمل مع المستودع الخاص، ومجاني، ويدعم ترويسات الأمان، ولا يحتاج تعديل أي ملف في المشروع لبدء النشر.

**تنبيه (للتأكد):** Cloudflare تشجّع الآن على Workers مع الملفات الثابتة بدل Pages. Pages ما زال يعمل. إن لم تجد Pages في القائمة، فابحث عن «Workers & Pages».

### خطوات الإنشاء (يفعلها المالك بنفسه)

1. أنشئ حسابًا في `https://dash.cloudflare.com` ببريد الشركة.
2. افتح **Workers & Pages → Create → Pages → Connect to Git**.
3. اربط حساب GitHub. ستطلب Cloudflare تثبيت تطبيقها على GitHub. **اسمح له بالوصول إلى مستودع SolarMind-XR وحده**، لا إلى كل المستودعات. هذه موافقة صلاحيات، فافعلها بنفسك.
4. اختر المستودع والفرع:
   - **Production branch:** `main` (بعد دمج فرع `lab-prototype`). أو اختر `lab-prototype` مؤقتًا للتجربة.

### إعدادات البناء الدقيقة

| الحقل | القيمة |
|---|---|
| Framework preset | `None` (أو `Vite`، ثم غيّر الحقول كما هنا) |
| Root directory | اتركه فارغًا (جذر المستودع)، لأن المشروع workspaces ويحتاج `package-lock.json` الموجود في الجذر |
| Build command | `npm run build:deploy -w packages/lab` (منذ 14/12/2026: يتوقف برسالة واضحة إن غابت القيمتان أو كانتا خطأ، ويملأ `_headers`. ومنذ 14/12/2026 يجلب أيضًا ملفات نموذج البحث الدلالي على الجهاز قبل البناء (`fetch-model`: نحو 150 ميغابايت، بإصدار مثبّت وفحص SHA-256، مقسومة على أجزاء لا يزيد كلٌّ منها على 20 MiB؛ ودونها يعمل المرشد المنشور بالبحث بالكلمات وحده. انظر [semantic-tutor-test-2026-12-15.md](semantic-tutor-test-2026-12-15.md)). وكل جهاز ينزّل هذه الملفات مرة واحدة، فقط بعد أن يضغط المتدرّب «حمِّل الآن» أو يفتح المدرّب الرابط `?ai=1`، فاحسبها في حدود النقل لدى المستضيف [للتأكد]. التفاصيل في `docs/deploy/03-go-live-checklist.ar.md`) |
| Build output directory | `packages/lab/dist` |

متغيرات البيئة (Settings → Variables and Secrets، في بيئة **Production**، وكذلك **Preview** إن أردت):

| المتغير | القيمة | النوع |
|---|---|---|
| `NODE_VERSION` | `24` | نص عادي. هو الإصدار نفسه في CI (`.github/workflows/ci.yml`). Vite 8 يحتاج Node 20.19 أو أحدث. إن لم يقبل Cloudflare الرقم 24 فاستعمل `22` (للتأكد). |
| `VITE_SUPABASE_URL` | عنوان المشروع | نص عادي. **أضفه فقط بعد نجاح القسم 3.** |
| `VITE_SUPABASE_ANON_KEY` | المفتاح العام | نص عادي (هو عام أصلًا). **لا تضع `service_role` هنا أبدًا.** |

لا تضع `VITE_TELEMETRY` ولا `VITE_TUTOR_URL` الآن.

- Cloudflare يثبّت الحزم تلقائيًا عندما يجد `package-lock.json` (للتأكد هل يستعمل `npm ci` أو `npm install`).
- البناء يشغّل أولًا فحص الأنواع `tsc` ثم `vite build` (`packages/lab/package.json`). إن فشل الفحص فشل النشر، وهذا جيد.
- بعد النشر سيكون الموقع على عنوان مشروع Pages مثل `https://<الاسم>.pages.dev`، وصفحة الإحصاءات على `https://<الاسم>.pages.dev/stats.html`. (العرض الحي الحالي بلا قاعدة بيانات ليس مشروع Pages، بل هو على Workers في https://solarmind-lab.energcoiraqit.workers.dev.)

### ترويسات الأمان

Cloudflare Pages وNetlify يقرآن ملفًا اسمه `_headers` في مجلد الإخراج. كل ما في `packages/lab/public` يُنسخ إلى `dist`. **أُنشئ الملف `packages/lab/public/_headers` في الجولة 5** بهذا المحتوى (مع تعليقات في أوله). **منذ 14/12/2026 لا تعدّل `<project-ref>` بيدك:** أمر البناء `npm run build:deploy` (الملف `packages/lab/scripts/deploy-env.mjs`) يضع عنوان مشروعك مكانه في `dist/_headers` من `VITE_SUPABASE_URL`، ويضيف عنوان بوابة المرشد إن وُضع `VITE_TUTOR_URL`. المحتوى (قد يختلف قليلًا عن الملف الحالي، والمرجع هو الملف نفسه):

```
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  X-Frame-Options: SAMEORIGIN
  Strict-Transport-Security: max-age=31536000
  Cross-Origin-Opener-Policy: same-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), xr-spatial-tracking=(self), fullscreen=(self)
  Content-Security-Policy-Report-Only: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://<project-ref>.supabase.co; worker-src 'self' blob:; frame-ancestors 'self'; base-uri 'self'; form-action 'self'

/stats/config.js
  Cache-Control: no-cache
```

لماذا هذه القيم؟
- `SAMEORIGIN` وليس `DENY`: المختبر يعرض صفحات الشرح داخل `iframe` من الموقع نفسه (`packages/lab/src/App.tsx:458`).
- `xr-spatial-tracking=(self)`: نحتاجه لنظارات الواقع الافتراضي.
- `microphone=()`: المختبر لا يسجّل الصوت. هو ينطق فقط (`speechSynthesis`).
- `connect-src` يسمح بالاتصال بالقاعدة وحدها.
- صفحات الشرح `public/explainers/*.html` فيها سكربتات وأنماط مكتوبة داخل الصفحة، لذلك تحتاج `'unsafe-inline'`.
- **سياسة CSP هنا «تقرير فقط» (Report-Only) عن قصد.** افتح الموقع، ثم انظر في Console هل توجد مخالفات. وبعد أن تختفي، ضع متغير البناء `CSP_ENFORCE=1` وأعد النشر، فيصير الاسم `Content-Security-Policy` دون تعديل أي ملف (`docs/deploy/03-go-live-checklist.ar.md`، الخطوة 9). قد تحتاج المكتبات ثلاثية الأبعاد `'wasm-unsafe-eval'` أو غيرها (للتأكد).
- إن أردت، أضف ترويسات مشابهة لصفحة `stats.html`. فيها أصلًا `<meta name="referrer" content="no-referrer">`.

### نطاق مخصص (اختياري)

1. اشترِ نطاقًا، مثلًا `.com`: نحو 10-12 دولارًا في السنة من Cloudflare Registrar. نطاق `.iq` يُشترى من مسجّل عراقي، وسعره وشروطه للتأكد. تحقّق من الموقع.
2. في مشروع Pages: **Custom domains → Set up a custom domain**، واكتب مثلًا `lab.example.com`.
3. إن كان النطاق مُدارًا في Cloudflare، فالسجل يُضاف تلقائيًا. وإن لم يكن، فأضف عند مسجّلك سجل `CNAME` من `lab` إلى عنوان مشروعك `<الاسم>.pages.dev` (أو `<الاسم>.workers.dev` إن كان المشروع على Workers).
4. شهادة HTTPS تصدر تلقائيًا خلال دقائق.
5. بعد تغيير النطاق، حدّث `connect-src` إن تغيّر عنوان القاعدة، وحدّث الروابط في الوثائق.

---

## 7. النشر وCI يشيران الآن إلى `packages/lab` (نُفّذ في الجولة 5)

كانت ملفات النشر تبني الحزمة القديمة `packages/webxr-client`. **نُفّذت التعديلات الآتية كلها في 12/12/2026.** الجداول تبيّن ما تغيّر:

### `.github/workflows/deploy-pages.yml` (يُستعمل فقط إن اخترت GitHub Pages لاحقًا)

| السطر | الآن | يصبح |
|---|---|---|
| 30 | `      - run: npm run build` | `      - run: npm run build -w packages/lab` |
| 38 | `          path: packages/webxr-client/dist` | `          path: packages/lab/dist` |

السطران 33-34 (`VITE_SUPABASE_URL` و`VITE_SUPABASE_ANON_KEY`) بقيا، وأُضيف `VITE_TUTOR_URL` (متغير مستودع اختياري). إن لم تستعمل GitHub Pages، فيمكن ترك الملف كما هو لأنه لا يعمل إلا يدويًا (`workflow_dispatch`، السطر 7).

### `vercel.json` (إن لم تستعمل Vercel يمكن حذفه لاحقًا)

| السطر | الآن | يصبح |
|---|---|---|
| 4 | `  "buildCommand": "BASE_PATH=/ npm run build",` | `  "buildCommand": "BASE_PATH=/ npm run build -w packages/lab",` |
| 5 | `  "outputDirectory": "packages/webxr-client/dist"` | `  "outputDirectory": "packages/lab/dist"` |

### `package.json` في الجذر

| السطر | الآن | يصبح |
|---|---|---|
| 16 | `    "dev": "npm run dev -w @solarmind/webxr-client",` | `    "dev": "npm run dev -w @solarmind/lab",` |
| 18 | `    "preview": "npm run preview -w @solarmind/webxr-client",` | `    "preview": "npm run preview -w @solarmind/lab",` |

السطر 17 (`build` لكل الحزم) يبقى كما هو، لأن CI يحتاجه.

### `.github/workflows/ci.yml`

- لا يحتاج تغيير مسار. هو يبني كل الحزم (`npm run build`)، ومنها `packages/lab`، ويشغّل اختبارات `impact-backend` وفحص التراخيص.
- ملاحظة: يعمل فقط عند الدفع إلى `main` أو عند فتح Pull Request (السطور 3-6). فرع `lab-prototype` لا يُفحص حتى تفتح له PR.

### وثائق تحتاج تحديثًا بعد ذلك

- `packages/impact-backend/README.md`: صُحّح المسار إلى `packages/lab/.env.local`، وأُضيف الملف الثالث (تم).
- `packages/lab/.env.example`: أُنشئ (تم).
- **باقٍ (ملفات لا تخصّني في هذه الجولة):** `README.md:95` و`packages/lab/README.md:80`: احذف ملاحظة «Planned». وقد يحتاج `packages/lab/src/telemetry/README.md` إلى ذكر الملف الثالث وفحص الرمز.

---

## 8. اختبار كامل من البداية إلى النهاية

افعل هذا **بعد** القسم 3، و**بعد** وضع المتغيرين وإعادة النشر.

### التحضير

1. أنشئ رمز صف للاختبار فقط (القسم 5)، مثلًا `TST-` ثم 4 رموز عشوائية. سمِّه `Test only - delete after` (الفاصلة ممنوعة منذ الملف الخامس). **لا تجعل `is_test = true` لهذا الرمز في هذا الاختبار**، وإلا لن تتحرك أرقام الصفحة العامة. ثم احذفه في آخر القسم.
2. صفحة الإحصاءات تُربط وحدها: البناء يكتب `stats/config.js` من المتغيرين نفسيهما. تأكد بفتح `https://<site>/stats/config.js`: يجب أن ترى عنوان مشروعك.
3. افتح `https://<site>/stats.html` في تبويب. سجّل الأرقام الحالية. يجب أن ترى «متصلة · تحديث تلقائي كل دقيقة»، ولا يظهر الشريط الأحمر.

### الخطوات

1. افتح `https://<site>/` في Chrome أو Edge. اضغط `F12` وافتح تبويب **Network**، واكتب في المرشّح `rpc`.
2. **اختبار حماية الصغار أولًا:** اختر العمر «أقل من 15». يجب أن تدخل المختبر مباشرة، والشارة تقول «وضع التجوّل»، و**لا يظهر أي طلب `rpc`**. أغلق التبويب.
3. افتح تبويبًا جديدًا. اختر العمر 18.
4. اكتب رمز صف الاختبار. يجب أن يظهر في Network طلب `rpc/check_cohort` بحالة `200`. جرّب أولًا رمزًا خاطئًا مثل `TST-ZZZZ`: يجب أن تظهر رسالة «لم نجد صفاً بهذا الرمز». ثم اكتب الرمز الصحيح، ثم رقم المقعد `1`.
5. في شاشة «ساعدنا على تحسين المختبر» اضغط «نعم، أوافق»، ثم «أفضّل عدم القول».
6. يجب أن تظهر في Network بعد ثانية إلى 3 ثوانٍ: `rpc/register_lab_session` بحالة `200`.
   - إن ظهرت `404` مع `PGRST202`: الدوال غير موجودة، فارجع إلى القسم 3.
   - إن ظهرت `401`: المفتاح خطأ.
   - إن لم يظهر أي طلب والشارة تقول «وضع التجوّل»: البناء لا يحتوي المتغيرين، فأعد النشر.
7. يعرض المرشد «اختبار قصير قبل أن نبدأ». أجب عن الأسئلة الثمانية. يجب أن يظهر `rpc/record_quiz`. أعد تحميل الصفحة وادخل بالرمز والمقعد نفسيهما: **يجب ألا يُعرض الاختبار القبلي مرة ثانية** (يتذكّره الجهاز لكل رمز ومقعد).
8. اقترب من قطعة (مثل العاكس الهجين)، وافتح بطاقتها، واضغط «فهمت»، ثم أجب عن سؤالها. يجب أن يظهر `rpc/record_item`.

### رؤية الصف في Supabase

في SQL Editor:

```sql
select s.created_at, s.age_band, s.cohort_code, s.governorate, s.learner_no,
       i.item_id, i.check_correct
from public.trainee_sessions s
left join public.items_understood i on i.session_id = s.id
where s.app = 'lab'
order by s.created_at desc
limit 10;
```

يجب أن ترى جلستك بالفئة `18-24` ورمز صفك و`governorate = 'TST'` ورقم المقعد `1` والقطعة. وتستطيع أيضًا فتح **Table Editor → items_understood**.

### رؤية الصفحة العامة تتحدث، مع k=5

- الصفحة تتحدث كل دقيقة (`packages/lab/public/stats/stats.js:11`)، أو عند الرجوع إلى التبويب.
- **المتوقع مع متدرّب واحد:**
  - «المتدرّبون» يزيد 1، و«المتدرّبون الموثَّقون» يزيد 1. المجموع الكلي لا يُخفى.
  - «القطع المفهومة»، والفئات العمرية، والنسب، والمتوسطات تبقى **مخفية**، لأن عدد أصحابها أقل من 5.
  - محافظة `TST` لا تظهر حتى تصل إلى 5 متدرّبين.
- **هذا ليس خطأ، بل حماية الخصوصية (k=5).** لترى الأرقام تظهر، كرّر الاختبار بـ 5 مقاعد مختلفة (1 إلى 5) من 5 تبويبات أو أجهزة.

### تنظيف بيانات الاختبار (مهم)

بيانات الاختبار تفسد إحصاءات التجربة، فاحذفها:

```sql
delete from public.trainee_sessions where cohort_code = 'TST-XXXX';
delete from public.cohorts where code = 'TST-XXXX';
```

ضع رمزك بدل `TST-XXXX`. الحذف الأول يحذف تلقائيًا نتائج الجلسات واختباراتها وقطعها (`on delete cascade`).

---

## 9. النسخ الاحتياطي والمراقبة، وماذا تفعل إذا تعطل شيء

### النسخ الاحتياطي

- **للتأكد:** الخطة المجانية لا توفر نسخًا احتياطية يومية قابلة للتنزيل. خطة Pro توفرها (نحو 7 أيام).
- خلال التجربة خذ نسخة أسبوعية بنفسك، وبعد كل يوم تدريب مهم:
  - الطريق السهل: في **Table Editor** افتح كل جدول من الجداول (عدا `cohort_attempts` و`erase_attempts`، فهما مؤقتان ويُحذفان بعد ساعة)، واختر **Export → CSV**.
  - الطريق الكامل (يحتاج تثبيت أدوات PostgreSQL، وأنت تقرر ذلك):

```bash
pg_dump "postgresql://postgres.<project-ref>:<db-password>@<pooler-host>:5432/postgres" --schema=public --data-only -f solarmind-backup-<date>.sql
```

  عنوان الاتصال في زر **Connect** في لوحة Supabase. أو استعمل `npx supabase db dump --data-only -f backup.sql`، وهذا قد يحتاج Docker (للتأكد).
- احفظ النسخ في مجلد مشفّر على حاسوب المالك، **لا في المستودع**. فيها رموز صفوف وأرقام مقاعد.
- ملفات الترحيل نفسها هي نسخة البنية. هي في المستودع أصلًا.
- الحذف بعد انتهاء المدة: السجلات الفردية تُحذف خلال 12 شهرًا بعد تقييم التجربة (`docs/PRIVACY.md:68`). الحذف يدوي الآن، ويُدوَّن في سجل DPIA.

### المراقبة

- **كل يوم تدريب:** قارن عدد الجلسات بكشف الحضور:

```sql
select cohort_code, count(*) as sessions, count(distinct learner_no) as seats
from public.trainee_sessions
where app = 'lab' and created_at > now() - interval '1 day'
group by cohort_code;
```

- **Supabase:** صفحة **Reports** وصفحة **Logs → API**. ابحث عن ردود `4xx` على `/rest/v1/rpc/`. وصفحة **Usage** لحجم القاعدة.
- **Cloudflare:** صفحة **Deployments** تبيّن هل نجح آخر بناء.
- **توقف المشروع المجاني:** إن لم يُستعمل نحو أسبوع يتوقف. افتح لوحة Supabase واضغط **Restore** قبل كل حصة. وقبل بدء الصفوف الحقيقية فكّر في Pro.
- **مستشار الأمان (Security Advisor) في Supabase:** قد يحذّر بأن «RLS مفعّل بلا سياسات». هذا مقصود في هذا التصميم. انتبه لأي تحذير آخر.

### إذا تعطل شيء

| العَرَض | السبب المحتمل | الحل |
|---|---|---|
| صفحة الإحصاءات تقول «غير متصلة بعد» وتعرض أرقامًا وهمية | `config.js` فارغ | املأ `supabaseUrl` و`anonKey` وأعد النشر. |
| صفحة الإحصاءات تقول «تعذّر التحديث» | المشروع متوقف، أو العنوان أو المفتاح خطأ | افتح لوحة Supabase واضغط Restore، وراجع القيم. |
| المتدرّب وافق لكن الشارة تقول «وضع التجوّل» | البناء بلا المتغيرين (`TELEMETRY_MODE = off`)، أو العمر 15-17 بلا رمز | ضع المتغيرين وأعد البناء. قيم `VITE_` تُقرأ وقت البناء فقط. |
| `register_lab_session` يرد `200` والجسم `false` | رمز الصف غير موجود أو معطّل (لأي عمر) | لا يُحفظ شيء. المختبر يوقف التسجيل ويخبر المتدرّب. تأكد من الرمز وأنه `active = true`. |
| `register_lab_session` يرد `400` | عمر 15-17 بلا أي رمز، أو رقم مقعد خارج 1-60 | لا يحدث من المختبر نفسه. ابحث عن عميل معدَّل. |
| `record_quiz` يرد `400` | اختبار بعدي قبل القبلي في صف، أو اختبار مكرر، أو `total` غير 8 | متوقع حسب القواعد. |
| الرد `54000` | حد الطلبات: 120 جلسة لكل صف في 10 دقائق، أو 10 لكل مقعد في ساعة، أو **30 رمزًا خاطئًا لبادئة المحافظة نفسها في 10 دقائق**، أو **600 رمز خاطئ لكل البادئات معًا في 10 دقائق** (الملف السادس)، أو **300 محاولة حذف فاشلة في 10 دقائق** لـ `erase_session` (الملف الثامن) | انتظر قليلًا. الرمز الصحيح المفعّل ورمز الحذف الصحيح يُقبلان دائمًا حتى أثناء الحدّ. في شاشة الرمز تظهر رسالة «جُرِّبت رموز كثيرة خاطئة». إن تكرر في صف حقيقي فقد يكون أحد يخمّن الرموز: راجع `select prefix, count(*) from cohort_attempts group by prefix;`. |
| بناء Cloudflare فشل | خطأ أنواع أو إصدار Node | اقرأ سجل البناء، وجرّب `NODE_VERSION=22`. ويمكنك الرجوع إلى نشر سابق: **Deployments → Rollback**. |
| **تسرّب `service_role`** | | غيّره فورًا من صفحة المفاتيح في Supabase (Roll أو إنشاء مفتاح سري جديد وحذف القديم، للتأكد من اسم الزر). ثم راجع السجلات. |
| تسرّب رمز صف خارج الصف | | `update public.cohorts set active = false where code = '...';` ثم أنشئ رمزًا جديدًا. |
| تريد إيقاف التسجيل فورًا | | الأسرع: احذف المتغيرين من Cloudflare وأعد النشر، فيصبح المختبر `off`. أو، في القاعدة مباشرة، اسحب صلاحية الكتابة. الأحداث المرفوضة تُحذف من أجهزة المتدرّبين ولا تُرسل لاحقًا. |
| المتدرّب يقول إن الاختبار القبلي لم يُعرض عليه | الجهاز يتذكّر أنه عُرض لهذا الرمز والمقعد من قبل (عن قصد) | إن كان خطأً حقيقيًا (مقعد بُدّل)، امسح بيانات الموقع في ذلك المتصفح، أو استعمل رقم مقعد صحيحًا. |
| ولي أمر يطلب حذف بيانات متدرّب | | زرّ «احذف بياناتي» موجود في المختبر منذ 14/12/2026، لكنه يعمل على الجهاز الذي سجّل الجلسة فقط (أثناء الجلسة، أو خلال دقيقتين بعد انتهائها). فإن طلب ولي الأمر الحذف بعد ذلك، أو دون الجهاز، فاحذف بالصف والمقعد: `delete from public.trainee_sessions where cohort_code = '...' and learner_no = 7;` ودوّن ذلك في سجل DPIA. |

أمر الإيقاف الفوري من القاعدة (يُعاد بـ `grant` لاحقًا):

```sql
revoke execute on function
  public.register_lab_session(uuid, text, text, text, text, text, integer),
  public.record_scenario(uuid, text, boolean, integer, integer),
  public.record_quiz(uuid, text, integer, integer),
  public.record_item(uuid, text, boolean)
from anon, authenticated;
```

---

## 10. نواقص في الكود قبل الإطلاق

تحقّقتُ من كل بند في الكود. المسارات من جذر المستودع. «م1» إلى «م10» هي ملفات الترحيل العشرة بالترتيب (القسم 3)، و«م3» هو `packages/impact-backend/supabase/migrations/20261213000000_hardening.sql`، و«م4» هو `20261214000000_withdrawal_and_lockout.sql`، و«م8» هو `20261218000000_erase_session.sql`، و«م9» هو `20261219000000_register_session_erase_hash.sql`، و«م10» هو `20261219000100_close_delete_session.sql`.

**حالة البنود بعد الجولة 5 (12/12/2026):**

| # | البند | الحالة | أين أُصلح |
|---|---|---|---|
| 1 | `p_total` غير مثبّت | **أُصلح** | م3: `record_quiz` ترفض أي `total` غير 8. والمختبر لا يرسل إلا 8 (`QUIZ_FORM_TOTAL` في `packages/lab/src/telemetry/cohort.ts`)، واختبار في `packages/lab/test/flow.test.ts` يتأكد أن النموذج 8 أسئلة. **إن تغيّر عدد أسئلة النموذج يجب تغيير الرقم في ملف ترحيل جديد وفي `cohort.ts` معًا.** |
| 2 | إعادة الاختبار تضخّم المكسب | **أُصلح** | م3: `get_public_stats_v2` تأخذ **أول** اختبار قبلي و**أول** اختبار بعدي لكل (صف، مقعد). والمكسب من أول بعدي بعد أول قبلي. |
| 3 | الاختبار القبلي يُعرض في كل جلسة | **أُصلح على الجهاز** | `packages/lab/src/store.ts`: يُعرض القبلي مرة واحدة لكل (رمز صف، رقم مقعد)، ويُعرض البعدي مرة واحدة، ويُرسل البعدي مرة واحدة. يُحفظ ذلك في `localStorage` (المفتاح `solarmind.lab.seats.v1`). **حدود:** الذاكرة على الجهاز نفسه فقط؛ إن غيّر المتدرّب جهازه قد يُعرض عليه مرة ثانية، لكن القاعدة تحسب الأول فقط. وبلا رقم مقعد يبقى العرض لكل جلسة، لأن الجهاز لا يميّز بين متدرّب وآخر. |
| 4 | موافقة استبيان المتابعة | **أُصلح في الوثائق** | بند منفصل اختياري في `docs/consent/guardian-consent-ar.md` و`-en.md`، وفي رسالة المدرسة ونص الموافقة الشفهية وقائمة المدرّب، و`docs/PRIVACY.md` (البند 4أ)، و`docs/proposal/02-theory-of-change.md`. تجريه المدرسة أو المدرّب فقط، دون أسماء، وتصل المجاميع فقط، ولا تتواصل الشركة مع المتدرّبين. |
| 5 | محاكي XR في النسخة المنشورة | **أُصلح** | `packages/lab/src/App.tsx`: `emulate` يعمل في التطوير فقط. و`packages/lab/vite.config.ts` يستبدل وحدة المحاكي بملف صغير وقت البناء، فلم يعد ملف `emulate-*.js` (نحو 1.48 MB) ولا غرف المحاكي (نحو 4.5 MB) في `dist`. |
| 6 | لا PWA ولا عمل دون إنترنت | **أُنجز 14/12/2026** | المختبر يعمل دون اتصال بعد أول تحميل (عامل خدمة)، ويُفحص بالأمر `npm run check:offline`. |
| 7 | `assert_lab_session` مفتوحة للزوار | **أُصلح** | م3 تسحبها من `public` و`anon` و`authenticated` بالاسم. واختبارات `packages/impact-backend/test/lab-stats.test.ts` تشغّل الآن الصلاحيات التلقائية نفسها التي تمنحها Supabase، فتكشف أي دالة تُترك مفتوحة. |
| 8 | دوال الحزمة القديمة مفتوحة | **أُصلح** | م3: `register_session` و`record_result` مسحوبتان من الزوار، و`record_result` ترفض جلسات المختبر و`s1`-`s5` حتى لمالك القاعدة. و`check_cohort` و`register_lab_session` تشتركان في حدّ 30 رمزًا خاطئًا لكل بادئة محافظة في 10 دقائق (الجدول `cohort_attempts`، البادئة والوقت فقط). **لإعادة `webxr-client`** يجب منح `register_session_v2` (م9، التسجيل مع بصمة الحذف) و`record_result` في ملف ترحيل جديد بعد مراجعة قاعدة العمر، ولا تُمنح `register_session` القديمة من جديد. |
| 9 | رمز صحيح الشكل لكنه غير موجود لا يُكتشف | **أُصلح** | شاشة الرمز (`App.tsx`، الدالة `goCode`) تسأل `check_cohort` وتعرض «لم نجد صفاً بهذا الرمز» أو «جُرِّبت رموز كثيرة». م3: `register_lab_session` ترفض الرمز غير الموجود لكل الأعمار (تعيد `false` ولا تحفظ شيئًا). والمختبر يقرأ هذه القيمة الآن (`packages/lab/src/telemetry/transports.ts`)، فإن رُفضت الجلسة (مثلًا رمز كُتب دون إنترنت) يحذف أحداثها ويوقف التسجيل ويخبر المتدرّب، فلا تبقى شارة «يُسجَّل» والأحداث تُحذف. |
| 10 | صفحة الإحصاءات لا تقرأ `VITE_` | **أُصلح** | `vite.config.ts` يكتب `dist/stats/config.js` من `VITE_SUPABASE_URL` و`VITE_SUPABASE_ANON_KEY` وقت البناء، ويخدمه خادم التطوير كذلك. بلا المتغيرين يبقى الملف الفارغ (أرقام تجريبية واضحة). |
| 11 | لا زر «احذف بياناتي» | **خُفّف (13/12/2026)، ثم بُني الزرّ (14/12/2026)** | كان الزرّ مخططًا له. ثم صار الانسحاب ممكنًا على الخادم: م4 (`20261214000000_withdrawal_and_lockout.sql`) تضيف `withdraw_learner(رمز الصف، رقم البطاقة)` لمسؤول البيانات وحده (القسم 5أ)، مع اختبارات. **تحديث 14/12/2026:** م8 تضيف على الخادم `erase_session` و`register_lab_session_v2` (حذف ذاتي برمز حذف لكل جلسة، القسم 3). ورُبط الزرّ في المختبر بها (14/12/2026)، وهو في شارة التسجيل أثناء الجلسة، ويبقى في شاشة البداية دقيقتين بعد انتهاء الجلسة. أما `delete_session` القديمة (الحذف برقم الجلسة وحده) فقد **أُغلقت أمام الزوار** في م10 (`20261219000100_close_delete_session.sql`)، وبقيت لـ `service_role` وحده لطريق الحذف اليدوي. ونُقلت الحزمة القديمة `webxr-client` إلى رمز الحذف كذلك (م9). |
| 14 | حدّ التخمين يحجب صفوفًا حقيقية | **أُصلح (13/12/2026)** | م4: الرمز الصحيح المفعّل يُقبل دائمًا. والرموز غير الموجودة وحدها تُعدّ، وتُرفض وحدها حين يبلغ العدد 30 لبادئة واحدة في 10 دقائق. |
| 12 | ملفات النشر وملف المتغيرات | **أُصلح** | `.github/workflows/deploy-pages.yml` و`vercel.json` و`package.json` في الجذر تشير إلى `packages/lab`. أُنشئ `packages/lab/.env.example` و`packages/lab/public/_headers` (CSP بوضع «تقرير فقط»). |
| 13 | وضع المتغيرين قبل الترحيل يضيّع البيانات | **خُفّف** | ما زال ترتيب العمل مهمًا (القسم 4). لكن إن رُفضت الجلسة الآن (مثلًا `PGRST202`) يتوقف التسجيل ويُخبَر المتدرّب، بدل أن تقول الشارة «يُسجَّل». |

### ملاحظات على الإصلاحات

- **حدّ التخمين لم يعد يحجب الصفوف الحقيقية (م4، 13/12/2026).** إن جرّب مهاجم 30 رمزًا خاطئًا لبادئة `BGD` خلال 10 دقائق، تُرفض الرموز **غير الموجودة** فقط بهذه البادئة حتى تمضي الدقائق العشر، أما الصفوف الحقيقية فتعمل. الحماية من التخمين تقوم على كثرة الاحتمالات (نحو 1.68 مليون رمز لكل بادئة)، فاجعل الرموز عشوائية (القسم 5)، وأبقها داخل الصف، وعطّل الصف عند انتهائه. وإن رأيت عددًا كبيرًا من الصفوف في `cohort_attempts` فذلك علامة هجوم.
- **`check_cohort` صارت تكتب في القاعدة** (تسجّل المحاولة الخاطئة)، فيجب استدعاؤها بـ `POST`. المختبر يفعل ذلك.
- **أرقام المقاعد المكررة** وحدود المفتاح العام الأخرى ما زالت كما في `packages/impact-backend/README.md`.
