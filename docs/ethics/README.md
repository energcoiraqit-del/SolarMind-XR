# Independent ethics review / المراجعة الأخلاقية المستقلة

**Status (16/12/2026):** request drafted, not sent. Updated after Dr. Bilal EID's decision of 15/12/2026, approved by the project lead on 16/12/2026.

## What changed

- **Pilot 0 (one pilot day, Erbil, [TO CONFIRM: date], no later than 14/1/2027): university students aged 18–24 only.** They are adults: no guardian consent and no child-ethics committee are needed for them. They read the [adult information sheet](../consent/adult-info-sheet-en.md) and sign the [adult consent form](../consent/adult-consent-form-en.md), which the university keeps.
- **School phase (15–17): postponed** until the independent ethics committee's written decision and the official permissions are in place. Its date is [TO CONFIRM]. The project's goal of reaching children and youth during the funded 12 months stays: the school phase follows once it is approved.

## Rule for children (UNICEF condition, unchanged)

UNICEF's *Policy on Ethics in Evidence Activities Involving People as Participants or Subjects* (POLICY/OSE/2026/001, paragraphs 4.13 and 4.14) requires an **independent ethics review** before any data is collected from children (or AI is used to interpret results) in an activity funded by UNICEF. The project therefore keeps this **hard gate**: no recorded work with anyone under 18 starts before the committee's **written decision** is received and its conditions are applied. School permission alone is never enough. The company has no ethics committee of its own.

**Basic ethics training (UNICEF condition for funded activities, policy paragraph 3.12.2):** everyone who collects primary data from participants completes basic research-ethics training (a UNICEF Agora course or equivalent) [TO CONFIRM: course and link]. Recommended before the 1/2027 pilot as well.

## Is an ethics review still advisable for the adult university pilot?

An honest assessment, for the project lead and the director to decide:

- **Not a UNICEF condition for this pilot.** The pilot runs before any UNICEF funding and involves adults only, so the child-ethics gate above does not apply to it.
- **The university's own rules may require it.** Many universities require their research ethics committee to review, or to exempt in writing, any study that collects data from their students. We do not know the rule of the Erbil university concerned [TO CONFIRM with the university]. The [college permission letter](../consent/college-permission-letter-en.md) (item 12) asks this directly; if the answer is yes, the pilot starts only after that review or exemption.
- **Advisable even if not required.** A short review or a written exemption from the university's committee would make the pilot evidence more credible to UNICEF reviewers, at little cost. It is a proposal, not a condition, and it should not delay the pilot if the university does not require it.
- **Later adult data collection with UNICEF funds:** check with UNICEF at the contract stage whether the policy requires a review for low-risk activities with adults [TO CONFIRM].

## Files

| File | What it is |
|---|---|
| [ethics-review-request.ar.md](ethics-review-request.ar.md) | The letter for the school phase (Arabic, فصحى), signed and stamped by the director |
| [ethics-review-request.en.md](ethics-review-request.en.md) | English version, for the file and for UNICEF |

## To whom

**[TO FILL: committee and university]**. Suggested order of approach (none contacted yet; check each one's procedure on its official website or by visiting):

1. A research ethics committee at a public university in the governorate chosen for the school phase **[TO CONFIRM: Erbil, Baghdad or Fallujah (Anbar)]**, for example a college of education, medicine or nursing [TO VERIFY: which committee accepts external applicants]. If the 1/2027 pilot is at a university with such a committee, it is a natural first choice.
2. A research ethics committee at another Iraqi public university.
3. If no committee accepts an external, non-academic applicant: an independent reviewer with research-ethics experience, documented by a signed written opinion. This is weaker than a committee decision and must be described as such.

Ask first, by phone or in person: does the committee review studies by an outside company? What form, fee, number of copies and language does it require? How long does it take? Does it need an academic co-investigator from its own university?

**When to send:** as early as possible, because approvals in Iraq can take weeks; the school phase is planned only after the decision arrives [TO CONFIRM: sending date].

## What to send

- [ ] The signed and stamped Arabic letter (plus the English copy if asked)
- [ ] The school-phase protocol ([10-pilot-protocol.md](../proposal/10-pilot-protocol.md)), **frozen**: date and git commit id on the first page
- [ ] The 8-question pre/post form (Arabic), printed from `packages/lab/src/content/ar/checks.ts`, with the content commit id
- [ ] The 5-item feedback form: [../pilot/feedback-form-ar.md](../pilot/feedback-form-ar.md) / [en](../pilot/feedback-form-en.md)
- [ ] [DPIA.md](../DPIA.md) **v0.4** and [PRIVACY.md](../PRIVACY.md)
- [ ] [CHILD-SAFEGUARDING.md](../CHILD-SAFEGUARDING.md) (signed, or say clearly that it will be signed before the school phase)
- [ ] [Referral directory](../safeguarding/referral-directory.md), section for the school-phase city (say which rows are verified)
- [ ] School papers from [consent/](../consent/): school permission letter, guardian consent, assent script, trainer checklist (Arabic first)
- [ ] A short summary of the 1/2027 adult pilot results, when available
- [ ] A one-page summary of the tutor safety tests ([semantic-tutor-test-2026-12-15.md](../deploy/semantic-tutor-test-2026-12-15.md))
- [ ] [CONFLICT-OF-INTEREST.md](../CONFLICT-OF-INTEREST.md)
- [ ] The signed school permission letter, when available

Print the Markdown files as PDF or on paper; do not send repository links alone unless the committee agrees.

## Before sending: checklist

- [ ] Every `[TO FILL]` / `[يُملأ: ...]` in the letter is filled: committee, university, city, reference, dates, contacts, incident-report period, fee
- [ ] Director's exact title and the Arabic spelling of every name confirmed; the company's legal name as in the registration certificate
- [ ] The focal point has given written consent to be named
- [ ] The letter and the protocol agree on dates, ages (15–17), sample and AI use (the tutor shows reviewed lesson text only)
- [ ] Copies kept: one in the company file, one scanned
- [ ] Fee, if any, paid from budget line S4 and receipt kept

## After the decision

- [ ] Record the committee name, date and reference in [10-pilot-protocol.md](../proposal/10-pilot-protocol.md) section 11, [05-team.md](../proposal/05-team.md), [CHILD-SAFEGUARDING.md](../CHILD-SAFEGUARDING.md) section 11 and the [DPIA](../DPIA.md) section 4
- [ ] Apply every condition before the first school-phase session; record any condition that changes the protocol as a dated protocol change, before data collection
- [ ] Keep the signed decision with the company records (do not commit a scan with signatures or personal phone numbers to the public repository)
- [ ] Inform the committee of any substantial change and any serious incident, and send it the final report, as promised in the letter

---

<div dir="rtl">

## ملخص بالعربية

**ما الذي تغيّر:** التجربة الأولى (يوم تجريبي واحد، أربيل، [للتأكيد: التاريخ]، في موعد أقصاه 14/1/2027) للطلاب الجامعيين بعمر 18–24 فقط، وهم بالغون، فلا تلزمهم موافقة أولياء الأمور ولا لجنة أخلاقيات الأطفال، ويقرؤون [ورقة معلومات البالغين](../consent/adult-info-sheet-ar.md) ويوقّعون [استمارة موافقتهم](../consent/adult-consent-form-ar.md) التي تحفظها الجامعة. أما **مرحلة المدارس (15–17) فمؤجَّلة** حتى يصل القرار المكتوب للجنة الأخلاقيات المستقلة وتكتمل الموافقات الرسمية، وموعدها [للتأكيد]. ويبقى هدف المشروع في الوصول إلى الأطفال والشباب خلال أشهر التمويل الاثني عشر: تأتي مرحلة المدارس بعد الموافقة.

**قاعدة الأطفال (شرط من شروط اليونيسف، لم يتغير):** تشترط سياسة اليونيسف للأخلاقيات في أنشطة الأدلة (POLICY/OSE/2026/001، الفقرتان 4.13 و4.14) **مراجعة أخلاقية مستقلة** قبل جمع أي بيانات من الأطفال (أو استعمال الذكاء الاصطناعي في تفسير النتائج) في أي نشاط تموّله اليونيسف. لذلك يبقى **الشرط القاطع**: لا يبدأ أي عمل مسجَّل مع أي شخص دون 18 سنة قبل وصول **القرار المكتوب** للجنة وتطبيق شروطها، ولا يكفي إذن المدرسة وحده أبداً.

**التدريب الأساسي على الأخلاقيات (شرط من شروط اليونيسف للأنشطة الممولة، الفقرة 3.12.2):** كل من يجمع بيانات أولية من المشاركين يكمل تدريباً أساسياً على أخلاقيات البحث (دورة من دورات اليونيسف على منصة Agora أو ما يعادلها) [للتأكيد: الدورة ورابطها]. ويُستحسن ذلك أيضاً قبل تجربة 1/2027.

**هل تُستحسن مراجعة أخلاقية لتجربة الجامعة للبالغين؟** تقدير صادق يقرره مسؤول المشروع والمدير:
- **ليست شرطاً من شروط اليونيسف لهذه التجربة**، لأنها تجري قبل أي تمويل من اليونيسف ومع بالغين فقط.
- **قد تشترطها تعليمات الجامعة نفسها**: كثير من الجامعات تشترط أن تراجع لجنة أخلاقيات البحث فيها، أو تُعفي كتابةً، أي دراسة تجمع بيانات من طلبتها. ولا نعرف تعليمات الجامعة المعنية في أربيل [للتأكيد مع الجامعة]. ويسأل [كتاب الكلية](../consent/college-permission-letter-ar.md) (البند 12) عن ذلك صراحةً، فإن كان الجواب نعم فلا تبدأ التجربة إلا بعد المراجعة أو الإعفاء.
- **مستحسنة وإن لم تُشترط**: مراجعة قصيرة أو إعفاء مكتوب من لجنة الجامعة يجعل أدلة التجربة أكثر مصداقية عند مراجعي اليونيسف، بكلفة قليلة. وهذا اقتراح لا شرط، ولا ينبغي أن يؤخر التجربة إن لم تشترطه الجامعة.
- **جمع بيانات البالغين لاحقاً بتمويل اليونيسف:** يُسأل اليونيسف عند العقد هل تشترط السياسة مراجعة للأنشطة منخفضة المخاطر مع البالغين [للتأكيد].

**ماذا نرسل:** الكتاب العربي الموقّع والمختوم من المدير لمرحلة المدارس ([ethics-review-request.ar.md](ethics-review-request.ar.md))، مع المرفقات في القائمة أعلاه مطبوعة، ومنها تقييم الأثر على حماية البيانات **الإصدار 0.4**.

**إلى من، ومتى:** **[يُملأ]**. نقترح لجنة أخلاقيات البحث في جامعة حكومية في محافظة مرحلة المدارس **[للتأكيد: أربيل أو بغداد أو الفلوجة (الأنبار)]**، ثم جامعة حكومية أخرى، وإلا فمراجع مستقل ذو خبرة برأي مكتوب موقّع (وهو أضعف من قرار لجنة، ويُوصف كذلك). ويُرسل الطلب في أقرب وقت ممكن، لأن الموافقات في العراق قد تستغرق أسابيع [للتأكيد: موعد الإرسال].

**بعد القرار:** يُسجَّل اسم اللجنة وتاريخ القرار ورقمه في بروتوكول التجربة وملف الفريق وسياسة حماية الطفل وتقييم الأثر، وتُطبَّق الشروط قبل أول جلسة في مرحلة المدارس.

</div>
