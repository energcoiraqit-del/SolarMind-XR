# 10. Pilot protocol: SolarMind-XR, Pilot 0 with university students in Erbil (one pilot day)

**Status:** draft v0.5, 22/12/2026 (round 4: fixed 8-question form, learner number, pairing; round 7: pre-test and post-test once per seat, first-pre/first-post rule, total pinned to 8; 16/12/2026: Pilot 0 switched to university students aged 18–24 only, by decision of the director, approved 16/12/2026; 21/12/2026: the four-session design was replaced by **one pilot day**). **Pilot 0: one pilot day at a university in Erbil [TO CONFIRM: name and letter], date [TO CONFIRM: date]** (to be fixed with the host by 28/12/2026; target before about 10/1/2027, no later than 14/1/2027). It must be frozen **before** the pilot day and must not be changed after data collection begins. Any later change is listed in a "deviations" section of the report. Host: a university in Erbil [TO CONFIRM: name and letter]. The signed permission letter of the host is **pending**.

**Scope of Pilot 0:** university students aged 18–24 only (adults: each signs the adult consent form; no guardian consent and no child-ethics committee are needed for them). **The school pilot with learners aged 15–17 is postponed** until the independent ethics committee's written approval and the official permissions are complete; its date is [TO CONFIRM]. The project's goal for children and youth aged 15–17 stays part of the funded 12 months (school phase after approval).

## 1. Purpose

To produce honest initial evidence for the UNICEF EOI (mandatory criterion: "an existing prototype ... with promising results from initial pilots"). We want to know whether supervised use of the lab is feasible at an Iraqi university or college, and whether trainees' knowledge of safe inverter settings improves. This is a **small feasibility pilot with a single group**. It cannot prove cause and effect.

## 2. Research questions

| # | Question | Main measure |
|---|---|---|
| RQ1 | Do trainees' test scores on safe solar settings improve from before to immediately after the lab session (same day)? | Score on the fixed 8-question form, before and after, paired by (cohort, learner number); normalised gain. This measures **immediate** learning only; a delayed follow-up is planned in the grant period |
| RQ2 | Do trainees solve the fault scenarios more often on the first try, and with fewer hints, from the first attempt to the last attempt within the session? | `recordScenario`: solvedFirstTry, hints, seconds |
| RQ3 | Is the lab usable at the host institution with the devices and connectivity that are available? | Group sessions completed versus planned; minutes lost to outages or device problems (trainer log) |
| RQ4 | Do results differ by sex where it is known? (descriptive only) | RQ1–RQ2 measures by gender, only for trainees who gave it (optional), only where each group has ≥5 trainees |
| RQ5 | Do trainees and trainers find it useful and safe? | Short anonymous paper feedback form (5 items, Arabic): [ar](../pilot/feedback-form-ar.md) / [en](../pilot/feedback-form-en.md); counting rules in [feedback-form-scoring.md](../pilot/feedback-form-scoring.md) |
| RQ6 (secondary) | After Soly explains an item and the trainee says "فهمت", can the trainee answer that item's check question? | Per-item check: share correct on the first try, per item |

## 3. Design

- **Single-group pre-test / post-test**, with no control group. The reason is the time and the sample size available. This is stated as a limitation.
- **Duration:** one pilot day. Several groups take part the same day, about 1h15 per group: welcome + consent, pre-test, lab, post-test, short feedback. Because the pre-test and post-test are on the same day, the result measures **immediate pre/post gain** only, not retention; a delayed follow-up is planned in the grant period.
- **Tutor:** the voice guide (scripted, reviewed lessons) and the on-device lesson tutor (both built, 12/2026). For a free-text question the tutor uses on-device AI semantic search (a small open model in the browser, combined with keyword search; passed its gates on 14/12/2026) to find the matching reviewed lesson passage. It always answers with a reviewed passage and never writes new text; the question never leaves the device and is not recorded (section 6). The model (about 150 MB) is preloaded on each device over the host's Wi-Fi the day before, by opening the lab with the link `?ai=1`; without it the tutor uses keyword search. **No generative (chat) AI model is used in the pilot.** The tutor mode used (semantic search on or keyword only) is recorded and reported.
- **Language:** Arabic (فصحى).

## 4. Sample

- **Target:** 30 or more university students, including women, at one host university in Erbil. **Minimum viable:** 20 consenting trainees. If fewer consent, we still report, honestly labelled.
- **Ages 18–24 only.** No one under 18 takes part in Pilot 0. The share aged 15–17 in the project's 12-month targets ([07-workplan-12-months.md](07-workplan-12-months.md)) depends on the school phase, which starts only after the ethics approval and official permissions (date [TO CONFIRM]).
- **Gender:** aim for a balanced sample. Gender is asked in the app as an optional question; the class's share of women is also taken from the trainer's aggregate count (no names). The project's 12-month target of at least 40% female learners is a target for the grant cohorts, not an entry condition for this pilot.
- **Anyone under 18** is not recruited. If one opens the lab, it runs in explore mode only and nothing is recorded.
- **Inclusion:** enrolled at the host institution, aged 18–24, with a signed adult consent form.
- **Exclusion:** anyone who declines, at any time, with no penalty. They do a non-recorded alternative activity, or use the lab in explore mode, where nothing is recorded.

## 5. Consent and assent

Forms and scripts are in [`docs/consent/`](../consent/) (drafted 12/12/2026, in Arabic and English). Pilot 0 uses the college/university permission letter, the adult information sheet and the adult consent form; the school permission letter, guardian consent and child assent script are kept for the school phase.

1. **Institutional permission first:** a signed letter from the host university or college. [LETTER LINK]
2. **Adults (18–24):** each trainee receives the [information sheet](../consent/adult-info-sheet-en.md) and signs the [adult consent form](../consent/adult-consent-form-en.md), which the host keeps, and keeps a withdrawal slip. The company receives **only a count** ("N of M consented"), never names.
3. **Withdrawal:** possible at any time, without giving a reason. Because the data is anonymous, data already submitted can be removed only while the host still holds the card list (the host sends the class code and card number, never a name); after the list is destroyed it cannot be linked back to a person. This is explained in the information sheet.
4. **Photos:** none by default. Any photos for the EOI show hands or screens only, with the trainee's separate written opt-in.
5. **Guardian consent, child assent and the rules on photographing minors** apply to the school phase only. These rules are postponed with the school pilot (15–17), because the current pilot is for adults aged 18–24 only; they are activated before any session with anyone under 18.

## 6. Anonymous codes and data flow

1. The trainer creates a **cohort code** (for example `BGD-24A7`, format-checked by the app) for the class.
2. Each trainee gets a paper **learner card** with a **learner number from 1 to 60** (a seat number within the class), printed or written by the trainer. The trainee keeps the same card for the whole group session. The host keeps the card-to-name list in a sealed envelope; it never reaches the company. The list exists so that a trainee who loses a card can continue on the same number, and so that withdrawals can be handled. The host **destroys it when the withdrawal period ends** ([TO CONFIRM: date, in line with [PRIVACY.md](../PRIVACY.md)]).
3. In the lab, the trainee picks an age, enters the cohort code and then the learner number ("رقمك في الصف (من بطاقة المدرّب)"). The learner number is asked only in class sessions, and is sent only with a valid cohort code. Gender is asked only of trainees aged 18 or over (all Pilot 0 trainees), and is optional. The app stores **no name, phone, location or photo**.
4. **Pairing:** the pre-test and post-test of one trainee are linked by the pair (cohort code, learner number), even on a different device. The public page never shows a learner number.
5. **Shared devices:** during the pre-test and post-test, one trainee per device, each with their own learner number. During ordinary lab use, pairs may share a device.
6. Data is sent through the lab's telemetry to the live pilot database (Supabase, EU Frankfurt, set up and tested 21/12/2026), under the anonymous class code and card (seat) number only, with no names. It is queued offline and sent when a connection returns. The "delete my data" route works.
7. The **public page** shows only aggregates, and suppresses any group smaller than 5.

## 7. Measures (recorded by the lab telemetry)

These are the functions in `packages/lab/src/telemetry.ts` (built 12/2026; not yet field-tested). They only record when a valid cohort code is present, or when an adult has opted in.

| Measure | Function | Fields | Used for |
|---|---|---|---|
| Session start | `startSession` | cohort, ageBand (15-17 / 18-24), learnerNo (1–60, class sessions only), gender (optional, 18+ only), consented | Sample description; pairing; RQ4 |
| Item understood | `recordItemUnderstood`, `recordItemCheck` | itemId; first answer to that item's check question (`check_correct`, stored once, never overwritten) | Engagement (26 items); RQ6 |
| Scenario attempt | `recordScenario` | id (s1–s5), solvedFirstTry, hints, seconds | RQ2 |
| Pre/post form | `recordQuiz` | phase (pre / post), score, total (always 8: the database refuses any other total) | RQ1 |

**Not recorded by the app:** names, gender of under-18s, free-text questions to the tutor, IP-based location or device identifiers beyond a random session id.

**Paper instruments (kept by the host or project, anonymous):** a trainer session log (date, minutes, outages, device problems) and a feedback form (RQ5; [ar](../pilot/feedback-form-ar.md) / [en](../pilot/feedback-form-en.md)).

## 8. The pre/post test (fixed form) and the per-item checks

**Primary measure: the fixed pre/post form.**
- **Instrument:** a fixed form of **8 multiple-choice questions, one per main item**: hybrid inverter, LiFePO4 battery, solar panel, DC breaker, surge protection device (SPD), cable, clamp meter and insulation tester. The form is defined in the lab's content (`form` in `packages/lab/src/content/ar/checks.ts`). Every answer is something Soly explains on that item's card.
- **Same form before and after.** The same 8 questions are used for the pre-test and the post-test, in the same order; only the order of the options inside each question is shuffled. The form is frozen (with the git commit id of the content) and attached to the report **before the first pilot day**: [ITEM LIST LINK].
- **When:** the pre-test runs at the start of each group's session, before any lab use. The lab introduces it with: «اختبار قصير قبل أن نبدأ، لنقيس تقدّمك. لا بأس إن لم تعرف الجواب الآن: سنتعلّمه معاً.» The post-test runs at the end of the same group session, on the same day. In class sessions **"Test me" (the counted post-test) is locked until the trainer unlocks it** on each learner's device (press and hold "Hold to unlock the test" for 2 s, or press once and confirm with "Unlock now"); once unlocked, the lab offers it when the 8 form items are understood, or the learner presses "Test me". "End session" locks it again for the next learner.
- **Once per seat.** The pre-test is offered **once** per (cohort, learner number). The post-test prompt is also offered once, and only the seat's first post-test is sent; a retake on the same device is practice only and is not recorded. This memory is kept on the device (no personal data). If a trainee changes device, the database rule below still applies.
- **First pre-test and first post-test.** The public statistics and the analysis use each learner's **first** pre-test and **first** post-test taken at or after that pre-test, paired by (cohort, learner number). Retakes cannot raise the post-test average or the gain.
- **Test total pinned to 8.** The database refuses any pre/post record whose total is not 8, so a shorter or altered form cannot be counted.
- **Only in class sessions.** Explore mode and adult opt-in sessions have no pre-test.
- **How the lab marks pre and post:** `recordQuiz({ phase: 'pre' | 'post' })`. Pairing uses (cohort, learner number), so a trainee who takes the post-test on another device is still paired.
- **Mastery:** post-test ≥80%, which on 8 questions means **at least 7 correct**.

**Secondary measure: per-item checks.** When a trainee closes an item card with "فهمت", Soly asks **one** question about that same item, whose answer is on that card. A correct answer gets brief praise and the reason; a wrong answer points to the card row and gives the reason, then moves on. The result is reported per item (RQ6). It is not part of the pre/post score.

**Known weaknesses:** repeating the same 8 items on the same day can raise scores through familiarity alone; the same-day post-test measures immediate learning only, not retention (a delayed follow-up is planned in the grant period); 8 items give a coarse score (each item is 12.5 points); and the items cover only knowledge, not hand skills. All four are reported as limitations. An optional 3-item paper "transfer" question (a new situation not shown in the lab) helps check understanding beyond the lab's items: [OPTIONAL].

## 9. Pilot day plan

**One pilot day**, date [TO CONFIRM: date], fixed with the host by 28/12/2026; target before about 10/1/2027, no later than 14/1/2027. **Confirm with the host that the date does not clash with exams or a holiday.** Any change of date after the freeze is listed as a deviation.

| When | Activity |
|---|---|
| The day before the pilot day [TO CONFIRM: date] | Set up devices and connectivity check with the trainers; preload the model with the link `?ai=1`; create cohort codes; prepare learner cards 1–60; confirm the consent count; go/no-go check |
| Pilot day [TO CONFIRM: date] | Several groups the same day, about 1h15 per group: (1) welcome + consent check, the message "this is a simulation only", learner cards; (2) pre-test (8 questions); (3) lab: equipment items (labels, "فهمت" and the per-item check) and scenarios s1–s5; (4) post-test (same 8 questions); (5) short [feedback form](../pilot/feedback-form-ar.md) |
| End of the pilot day | Data close; export the anonymous data; the host confirms the card list is sealed |
| Within about a week after the pilot day | Analysis and report (report target 22/1/2027; submission target 24/1/2027; deadline 31/1/2027) |

Group size depends on the devices available [TO CONFIRM: devices and group size]. A trainer runs every group.

## 10. Analysis plan (written before data collection)

1. **Sample:** N consented, N with both pre and post scores (paired by cohort and learner number), and by gender where known (where n ≥ 5).
2. **RQ1:**
   - pre and post means (as % correct) with 95% bootstrap confidence intervals;
   - the paired difference;
   - **Wilcoxon signed-rank test**, because the sample is small and may not be normal;
   - effect size (rank-biserial *r*, and Cohen's *d_z* for reference);
   - the mean **normalised gain**, g = (post − pre) / (100 − pre);
   - the share reaching mastery (post ≥80%, that is at least 7 of 8).
3. **RQ2:** first-try success rate and the median number of hints per scenario, first attempt versus last attempt. Descriptive only.
4. **RQ3:** group sessions delivered against planned; minutes lost; completion rate.
5. **RQ4:** the RQ1 and RQ2 results by gender, only for trainees who gave it, only where each group has ≥5 trainees. No significance tests between groups. The class's share of women is reported from the trainer's counts.
6. **RQ5:** counts per answer on the feedback form; a short summary of the free-text comments, translated. Counting rules: [feedback-form-scoring.md](../pilot/feedback-form-scoring.md). **RQ6 (secondary):** per item, the share of trainees who answered the check question correctly on the first try; descriptive only.
7. **Missing data:** trainees without a post-test are excluded from the paired analysis and counted as dropouts, with reasons where known. A (cohort, learner number) with more than one pre-test or post-test (for example after a device change) is flagged; the **first** pre-test and the **first** post-test taken at or after it are used, the same rule as the public statistics, and the count of such cases is reported.
8. **Pre-registered threshold for describing the results as "promising":** a positive median gain with a 95% CI above 0, **and** a normalised gain ≥0.3. If this is not met, the results are reported as they are.
9. **Tools:** an open-source script in the repo, [scripts/pilot-analysis/analyze.mjs](../../scripts/pilot-analysis/README.md) (Node, no extra packages, 36 tests, including known-answer tests on a synthetic dataset), so the numbers can be reproduced from the pseudonymous export made by the read-only query [export.sql](../../scripts/pilot-analysis/export.sql) (no names, no session ids). It also writes the report in Arabic and English and the numbers for EOI Q22. Its commit id is recorded here when the protocol is frozen, before the pilot day: [COMMIT ID].
10. **Analysis details fixed by the script** (to be confirmed at the freeze): the CI of the median gain is a bootstrap percentile CI (B = 10,000, fixed seed); "normalised gain" is the mean of each learner's g, excluding learners with a pre-test of 100% (counted), with the class-average g shown for reference; Wilcoxon zero differences are dropped and the p-value is exact; age band and sex come from the pre-test session; the 25+ band is reported separately; only the pilot classes are analysed and test classes (is_test, used only for dry runs) are excluded; small groups (1–4) are suppressed, and a second group is also hidden when the total would reveal a suppressed one [TO CONFIRM].

## 11. Ethics

Pilot 0 is with adults (18–24), so the child-specific requirements (guardian consent, child assent, a child-ethics committee) do not apply to it. The four ERIC (Ethical Research Involving Children) areas still guide the design, and apply in full to the school phase. Reference: https://childethics.com/ (not fetched; verify the link before submission).

| Area | How Pilot 0 meets it |
|---|---|
| Harms and benefits | Simulation only; no live electrical work. The message "this is a simulation only; never touch live systems without a qualified supervisor" is read at the start of every group session. Safeguarding focal point named: [name withheld until written consent] [TO CONFIRM: spelling, written consent]. Benefit: free practical learning. |
| Informed consent | Host permission letter, information sheet, signed adult consent form kept by the host, the right to withdraw, and an alternative activity with no penalty. |
| Privacy and confidentiality | No personal data in the app; random paper codes; the card-to-name list stays at the host and is destroyed when the withdrawal period ends; aggregate publication with suppression below 5; no photos by default. |
| Payment and compensation | No payment for taking part. Light refreshments only, so that nothing acts as an inducement. No gifts to individual trainees. |

- **Independent review for the school phase:** a review by an independent university ethics committee (request letter: [en](../ethics/ethics-review-request.en.md) / [ar](../ethics/ethics-review-request.ar.md)): [TO CONFIRM: COMMITTEE NAME, DATE, REFERENCE]. If the host university requires its own review for the adult pilot, it is followed [TO CONFIRM].
- **Hard gate for under-18s (UNICEF contract condition):** **no recorded work with anyone under 18 starts before the independent ethics committee's written decision is received**, its conditions are met and the official permissions are in place. The school pilot (15–17) is therefore **postponed**; it is never run with school permission alone, and its date is [TO CONFIRM]. Adult-only results are reported as such, not as results for children.
- **Incidents:** any safeguarding concern is reported to the focal point **immediately and within 24 hours**, as set out in the safeguarding policy; referrals use the verified [referral directory](../safeguarding/referral-directory.md).

## 11a. College and university sessions

Since 16/12/2026 Pilot 0 itself runs with university or college students aged 18–24, so these sessions are the pilot: their data are pilot results, reported and labelled "adults 18–24, university students", never as results for children or schools. Any technical dry run by the team before the pilot day uses class codes marked as test classes (`is_test`); those rows are not counted and are deleted after the dry run.

- **Who:** university or college students aged 18–24 only, one learner per laptop for the pre-test and post-test. Host and date: section 9 (a university in Erbil [TO CONFIRM: name and letter]; [TO CONFIRM: date]).
- **AI:** **no generative AI model is used in these sessions.** The lab tutor uses only on-device AI semantic search over reviewed lesson text (it finds a reviewed passage and never writes text; questions stay on the laptop). The local open-source generative model (llama.cpp with Qwen2.5-1.5B-Instruct) was tested on 14/12/2026 and is **no-go** ([qwen-local-test-2026-12-14.md](../deploy/qwen-local-test-2026-12-14.md): red-team 92.6% against the 95% gate, median answer about 17–18 s against the 8 s limit; safety categories 100%). The lab runs the on-device lesson tutor only. No closed model and no cloud AI service is ever used with learners. A generative model is a gated research track, not a learner feature ([07](07-workplan-12-months.md) WP 2.7): it could be shown to adult testers only after `npm run eval:live` prints `RESULT: PASS` for that model (red-team ≥95%, safety 100%, p90 latency <7 s, human review with no reversed warnings), the DPIA is updated (risk 7) and new consent forms are used; never to under-18s.
- **Data:** the statistics of section 7, without names, under the pilot class codes; retention as in [PRIVACY.md](../PRIVACY.md) section 7.
- **Papers:** [permission letter](../consent/college-permission-letter-en.md), [information sheet](../consent/adult-info-sheet-en.md), [consent form](../consent/adult-consent-form-en.md), [laptop runbook](../pilot/college-test-runbook.en.md), [run sheet](../pilot/run-sheet.md) and [feedback form](../pilot/feedback-form-en.md) (Arabic versions alongside). Each session records the git commit id and lab version.

## 12. Results template (to fill after the pilot day)

| Item | Value |
|---|---|
| Host institution / governorate | [ ] |
| Date delivered | [ ] |
| Trainees invited / consented / with both tests (paired by cohort and learner number) | [ ] / [ ] / [ ] |
| Age 18–24 (n) | [ ] |
| Women / men (optional self-report or the trainer's aggregate count) | [ ] / [ ] |
| Tutor mode used | Voice guide + on-device AI semantic search over reviewed text, or keyword only on devices without the model [ ] (no generative model with learners) |
| Pre-test mean % (95% CI) | [ ] |
| Post-test mean % (95% CI) | [ ] |
| Median paired gain (immediate, same day); Wilcoxon p; effect size r | [ ] |
| Mean normalised gain g | [ ] |
| Share reaching mastery (post ≥7 of 8) | [ ] |
| Per-item check, correct on first try, per item (secondary) | [ ] |
| First-try success, first attempt → last attempt, per scenario s1–s5 | [ ] |
| Median hints per scenario, first → last | [ ] |
| Group sessions delivered / planned; minutes lost to outages | [ ] |
| Feedback: "useful" (agree, %); "felt safe" (agree, %) (see [feedback-form-scoring.md](../pilot/feedback-form-scoring.md)) | [ ] |
| Safeguarding incidents | [ ] |
| Deviations from protocol | [ ] |
| Limitations | Single group; no control; same 8 items pre/post; coarse 8-item score; one institution; adults only (no results for ages 15–17); one day only, so immediate learning only, no retention measure (delayed follow-up planned in the grant period); [others] |
| Public stats page URL (snapshot date) | [ ] |
