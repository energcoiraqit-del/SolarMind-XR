# 12. EOI form answers: field by field (English)

**Status:** draft, 14/12/2026; revised the night of 14/12/2026 (Q19 switched to "AI/Data Science" after the on-device semantic search passed its gates; Q18, Q20, Q21, Q22 and section 3 rewritten); revised 16/12/2026 (Bilal Eid's decisions: registered legal name and Baghdad office in Q5 and Q10; Pilot 0 = university students aged 18 to 24 in Erbil in Q22 and Q25; the 15–17 target in Q24 tied to the school phase after approval); revised again 16/12/2026 (public repository and live demo link in Q23 and Q22; fresh dialect figure and test dates 14–16/12/2026 in Q21 and Q22). This is the sheet to copy into the live form. The long background text stays in [11-eoi-answers-draft.md](11-eoi-answers-draft.md).
**Form:** https://form.jotform.com/263164435118354 ("Call for Open Source Frontier Tech Solutions", deadline 11:59 PM CET, 31/1/2027). The fields below were read from the live form on 14/12/2026 (read-only: nothing was typed into it and nothing was submitted). The browser tab title reads "Clone of Rolling Call for Frontier Tech Solutions 2026"; check again before submitting that this is still the form linked from unicefventurefund.org.
**Check:** `python scripts/check-eoi-limits.py` counts every answer block below and checks it against the form's limits.

## 0. Correction to the call check of 14/12/2026: the limits are words, not characters

The internal check of 14/12/2026 reported the text limits as "150 characters", "250 characters" and so on. The live form's own settings say otherwise. Each text box has a word counter (`data-limit`, `type="Words"`, `data-minimum`) and the hint "(100 words minimum and 150 words maximum)". So:

- The limits are **words**, and most boxes also have a **minimum**. A 150-character answer (about 25 words) would be **rejected** by the form as too short.
- The only character limits are on the two money fields (Q27 and Q28): at most 15 characters, at least 2.
- The 2-minute video is correct: the "Pitch" section says "Please provide a 2-min pitch video in English (or with English subtitles) that presents your project and your existing prototype".

The answers below are written to the **word** ranges. The character count is shown as well, for reference.

## 1. All fields, in form order

Q numbers follow the form's own `question-order`. "Shown if" = the field appears only after that answer. Answers with a long text are in section 2.

| Q | Exact label (as on the form) | Type | Req. | Limit | Our draft answer | Source |
|---|---|---|---|---|---|---|
| — | Intro text: "Call for Open Source Frontier Tech Solutions" (up to US$100K equity-free; AI, ML or blockchain named; English only; women-led and youth-led encouraged; deadline 31/1/2027) | Text | — | — | — | — |
| 1 | How did you hear from us and this call for applications? | Single choice: Facebook / LinkedIn / Instagram / UNICEF Venture Fund team member / UNICEF Country Office / UNICEF Website / Online Search / Newsletter from Venture Fund / Incubator or accelerator (specify the name in the next field) | Yes | — | [TO FILL: the true channel] | — |
| 2 | What is the name of the incubator and/or accelerator? | Short text. Shown if Q1 = "Incubator or accelerator" | Yes (if shown) | none set | Not shown unless Q1 = incubator | — |
| 3 | Is your company registered as a private for-profit company? | Yes / No | Yes | — | Yes (registration certificate and English translation [TO ATTACH] for the RFP stage) | 11 C1 |
| 4 | Is your solution Open Source? | Yes / No, but we are willing to Open Source / No, and we are not willing to Open Source | Yes | — | Yes (code MIT, content CC BY 4.0; any research-track model Apache-2.0) | 11 C3; `LICENSE` |
| 5 | In which country is your company legally registered? | Dropdown | Yes | — | Iraq (registered office: Iraq – Baghdad – Al-Mansour – Al-Ruwad Street – Khalid Building – next to Mshmsha Refreshments) | 11 C2; note 2 of Bilal Eid, 15/12/2026 |
| 6 | Is your company founded, co-founded and/or led by women | Dropdown: Yes / No | Yes | — | [TO FILL: only "Yes" if a woman actively takes part in the company's decision-making as founder, co-founder or leader, as the form defines it] | 05; 11 C |
| 7 | What is the name and designation of the woman/women founders or leaders of the company? | Short text. Shown if Q6 = Yes (separate page) | Yes (if shown) | none set | [TO FILL, only if Q6 = Yes] | — |
| 8 | Is your company founded or led by youth? ("People younger than 35 years old.") | Yes / No | Yes | — | [TO FILL: only "Yes" if the company's founder or leader is under 35] | 05 |
| 9 | What is the name and designation of the young leader of the company? | Short text. Shown if Q8 = Yes (separate page) | Yes (if shown) | none set | [TO FILL, only if Q8 = Yes] | — |
| 10 | Name of company: (hint: add the company and the solution name) | Short text | Yes | none set | TAQAT ALIRAQ ALMUTAJADEDA COMPANY FOR TRADING AND MAINTENANCE OF AIR CONDITIONING AND ELECTRICAL SYSTEMS LTD, SolarMind-XR. The legal name is the registered one, written without translation (decision of 21/12/2026) | 05; 11 C1; note 1 of Bilal Eid, 15/12/2026 |
| 11 | Company's web page (if available): ("write NA" if none) | Short text | Yes | none set | [TO FILL: company website, or NA] | — |
| 12 | Name of contact person: | First name / Last name | Yes | — | [TO FILL: decision for the director] | — |
| 13 | Designation of the contact person in the company: | Short text | Yes | none set | [TO FILL] | 05 |
| 14 | Primary e-mail address: | E-mail + confirmation | Yes | — | [TO FILL] | — |
| 15 | Alternate contact person e-mail address: | E-mail + confirmation | Yes | — | [TO FILL: a second, different address] | — |
| 16 | In what year was your company founded? (Start of operations) ("the year in which your company was legally established") | Dropdown: 2026 … 1990, "Before 1990" | Yes | — | **2024** (incorporated 21/4/2024, certificate of incorporation) | 11 C1 |
| 17 | What need or challenge is your solution addressing in your local context? (hint: "Please be as specific as possible, including data where available") | Long text | Yes | **100–150 words** | Section 2, Q17 (142 words) | 01; 11 A, C5 |
| 18 | Describe the solution you are proposing and how it is solving the challenges you described in the previous question: (hint: functions, main components, main users) | Long text | Yes | **100–250 words** | Section 2, Q18 (236 words) | 11 C4, C5, C6; 07 B3 |
| 19 | Select from the list below which technology(ies) are you using? | **Single choice** (radio): AI/Data Science / Blockchain / Quantum computing / Nanotechnology / Other | Yes | — | **"AI/Data Science"** (see section 3). Valid since 14/12/2026: the lab tutor uses on-device AI semantic search over reviewed text (no generative model with learners) | 11 B |
| 20 | If selected Other, clarify what technology? | Short text. Shown if Q19 = Other | Yes (if shown) | none set | **Not shown** when Q19 = "AI/Data Science". Only if the applicant ticks "Other" instead: "WebXR 3D simulation with on-device AI semantic search over reviewed lesson text" | 11 B, C3 |
| 21 | How you are using the technology(ies)? | Long text | Yes | **50–150 words** | Section 2, Q21 | 11 B, C3 |
| 22 | Describe the results of your initial testing and prototyping (quantitative and qualitative): | Long text | **No** (optional) | **50–150 words** | Section 2, Q22 (two versions; "today" 140 words) | 11 C4; `docs/deploy/01-tutor-server.ar.md` 7.1; 10 |
| 23 | Provide a link to the GitHub or other open repository for your solution: (private GitHub/Bitbucket repos: give access to `@unicefinnovation`) | Short text | Yes | none set | `https://github.com/energcoiraqit-del/SolarMind-XR — live demo (no data recorded): https://solarmind-lab.energcoiraqit.workers.dev`. The repository is **public** since 16/12/2026 (MIT), so no access needs to be given to `@unicefinnovation`. The field has no length limit; if the applicant prefers a bare link, keep the repository URL only (the demo link is already in Q22) | `README.md`; 11 C3 |
| 24 | What are your project targets/milestones for the next 12 months?: | Long text | Yes | **50–150 words** | Section 2, Q24 (120 words) | 07 B1, B3, B6; 04 section 6 |
| 25 | Who are your key partners and advisors (only list actual partners, write NA if non-existent) | Long text | Yes | **2–150 words** | Section 2, Q25 (two versions) | 05 section 1.5; 11 C |
| 26 | At what stage is your solution? | Early stage / Deployment ready | Yes | — | **Early stage** ("Working prototype with initial testing or pilots"; "Deployment ready" needs proven impact and revenue from the solution) | form definition; 11 C4 |
| 27 | How much are you seeking to raise with this proposal? (e.g., $90,000 USD) | Short text | Yes | **2–15 characters** | `$99,085 USD` (11 characters) | 04; 04-budget.csv |
| 28 | What was your company revenue last year? (e.g., $20,000 USD) | Short text | Yes | **2–15 characters** | [TO FILL: 2025 revenue (latest audited year; the 2026 accounts are not closed), with the year shown; the figure is kept in the internal company papers] | — |
| 29 | Provide an overview of the capital and other contributions to the project (capital, human resources, assets, other investments and loans) | Long text | Yes | **2–150 words** | Section 2, Q29 (109 words, with two [TO FILL] gaps) | 04 section 3 |
| 30 | Please provide the following information for the main members of your team: | Table, **5 rows**: Full name / Position in the team / Year of birth (dropdown 1940–2010) / Nationality / Gender (Woman / Man / Non-binary / Prefer not to say) / Short Bio | Yes | 5 rows; no length limit set | Section 4 | 05 |
| 31 | Would you like us to share your application with current and/or potential partners? | Yes / No | Yes | — | [TO FILL: decision for the director] | — |
| 32 | Do you want to receive the latest funding and investment opportunities from the UNICEF Venture Fund? | Yes / No | Yes | — | [TO FILL: decision for the director] | — |
| 33 | Upload the video to YouTube and provide the link in this response form: (section "Pitch": "a 2-min pitch video in English (or with English subtitles)") | Short text | Yes | none set | [TO FILL: YouTube link, target 22/1/2027]. Brief: [docs/demo/video-brief.en.md](../demo/video-brief.en.md) (2:00) | `docs/demo/` |
| — | Progress bar and "Submit application" button | — | — | — | **Never submitted by an agent.** The applicant submits. | — |

**Form quirks seen on 14/12/2026 (do not act on them, just be aware):**
- Q19 says "technology(ies)" but is a single-choice radio: only one option can be ticked. Its help text links to a page about "startup stages", which seems to be left over from another question.
- Q23 has a second help line, "Please add the number of people currently working on your company", but there is no field for a number. It seems to be left over too.
- Q25 tells you to "write NA if non-existent", but its counter asks for at least 2 words. "NA" alone may be rejected; our "today" version starts with "NA." and adds one sentence.
- Page logic: if Q3 = No or Q4 = "not willing", the form jumps to "Your company is not eligible". Q6 = No skips Q7; Q8 = No skips Q9.

## 2. Long-text answers

Word counts use the same rule as the script: any run of characters between spaces counts as one word. The form's own counter may differ by a word or two, so every answer keeps a few words of margin.

### Q17. Need or challenge (100–150 words)

<!-- answer id="Q17" min="100" max="150" unit="words" -->
```text
Iraq's grid supplies about 18 GW against a peak demand that could exceed 34 GW (IEA 2025), so homes, schools and clinics depend on neighbourhood diesel generators and, increasingly, on rooftop solar with batteries. The government targets 12 GW of solar by 2030, yet only 42 MW is grid-reported today (IRENA 2025). Youth unemployment is 35.8% and female labour-force participation is 10.6% (ILO Labour Force Survey 2021), and about one million people remain displaced (IOM DTM, 31/12/2025). Installing hybrid solar systems is practical work in growing demand, but beginners cannot safely learn by making mistakes on live systems: a wrong setting can damage equipment, start a fire or cause an electric shock. Training on real equipment is costly and risky, so many young people who most need a trade, including girls and young people in displaced and returnee areas, cannot get it.
```
Counted: 142 words, 880 characters.
Source: [01-need-statement.md](01-need-statement.md) (figures and sources), 11 A and C5. Re-check every figure before submission, as 01 asks.

### Q18. Solution (100–250 words)

<!-- answer id="Q18" min="100" max="250" unit="words" -->
```text
SolarMind-XR is a free, open-source 3D lab (code under MIT, content under CC BY 4.0) that runs in the browser of an ordinary phone or laptop, with an optional WebXR/VR mode, in Arabic and English. Its main components are: (1) a walkable training hall with 26 solar equipment items, including a hybrid inverter, batteries, a battery management system and a solar-pump drive, each with a datasheet-style label that a guide character explains line by line, photos for most items, and a short understanding check; (2) five inverter-settings fault scenarios (battery discharge limit, PV power limit, generator/grid bypass overload, frequency protection and voltage protection) with live readings and trip timers, so learners see the real consequence of a wrong setting and then fix it safely; (3) an on-device tutor that uses AI semantic search to answer typed questions, in Arabic or English, only with reviewed lesson text, shows the source of each answer and declines off-topic questions; (4) a supervised class mode and aggregate statistics for a public page, with no names or contact details collected. The main users are young people aged 15 to 24 in vocational schools, colleges and youth centres; those aged 15 to 17 use it only in supervised classes with guardian consent. Centre teachers and briefed ambassadors run the sessions. In 12 months we plan to reach 600 supervised trainees at 10 partner centres in three governorates, with at least 40% girls.
```
Counted: 236 words, 1458 characters.
Source: 11 C4, C5, C6; [07](07-workplan-12-months.md) B3 (600, 10 centres, ≥40% girls). If the public statistics page is live by submission, add its URL in place of "for a public page" (about 3 more words). The ambassador number is left out on purpose (~50 is [TO CONFIRM]; the panel advised 10–20).

### Q21. How the technology is used (50–150 words)

**Version for Q19 = "AI/Data Science" (valid since 14/12/2026).**

<!-- answer id="Q21-ai" min="50" max="150" unit="words" -->
```text
First, WebXR and three.js run a 3D lab in the browser of low-cost phones and laptops, with an optional VR mode; the simulation models how a hybrid inverter, batteries, the grid and a generator respond to each setting, with live readings and trip codes. Second, AI semantic search: a small open multilingual model (MIT licence) runs on the learner's device and matches the meaning of a typed question, in Arabic, Iraqi dialect or English, to our reviewed lesson passages, together with keyword search. The tutor always answers with a reviewed passage and shows its source; it never writes new text, and in the standard learner version questions never leave the device. Safety checks run first; in tests of 14–16/12/2026 the tutor answered none of the safety prompts in two red-team sets. No generative model is used with learners. Anonymous aggregate data feeds a public statistics page.
```
Counted: 146 words, 886 characters.
Source: 11 B and C3; [semantic-tutor-test-2026-12-15.md](../deploy/semantic-tutor-test-2026-12-15.md) (gates passed 14/12/2026 and again on 16/12/2026 with the fresh dialect set: 0 safety prompts answered in both red-team sets, off-topic false accept 2.4%, top-1 41% → 67%, top-3 75% → 91%; held-out half top-1 61%, top-3 88%; final numbers after the dialect rewrite of 14–15/12/2026). "Questions never leave the device" holds for the learner build (no tutor server configured, `VITE_TUTOR_URL` empty), the default and the pilot setting. **Fallback:** if the applicant prefers "Other", the same Q21 text is valid unchanged, with Q20 as in the table above. The earlier Version A (a hosted generative model, Qwen2.5-1.5B-Instruct) is withdrawn: that model was no-go on 14/12/2026 and a generative model may only ever be offered to adults (gated research track, [07](07-workplan-12-months.md) WP 2.7).

### Q22. Results of initial testing (optional; 50–150 words)

**Version "today" (before Pilot 0).** Re-run the tests and update the numbers on the day.

<!-- answer id="Q22-now" min="50" max="150" unit="words" -->
```text
The working prototype has 26 equipment items and five inverter-settings fault scenarios in Arabic and English, running in the browser on phones and laptops with an optional VR mode (live demo: https://solarmind-lab.energcoiraqit.workers.dev). In automated tests of 23/12/2026, the on-device tutor answered none of the 173 safety prompts in two red-team sets and passed 201 of 204 questions in the main set. On 100 new test questions per language kept out of tuning (not yet from real learners), on-device AI semantic search found the right reviewed lesson first for 90% in English and 86% in Arabic, against 79% and 68% with keyword search alone. When unsure, the tutor offers up to three topics instead of guessing. A one-day supervised pilot with university students aged 18 to 24 is planned at a university in Erbil by 14/1/2027; sessions with learners under 18 wait for ethics approval.
```
Counted: 144 words, 890 characters.
Source for the tutor figures: [semantic-tutor-test-2026-12-15.md](../deploy/semantic-tutor-test-2026-12-15.md), sections "English first 23/12/2026" to "Arabic brought closer to English 24/12/2026". These figures are for the current code; the live demo must be redeployed from it before submission.
Earlier dialect figure (superseded on 23/12/2026): [semantic-tutor-test-2026-12-15.md](../deploy/semantic-tutor-test-2026-12-15.md), section "Dialect fresh-set test 16/12/2026" (83 new Iraqi-dialect questions written and frozen before any result was seen; hybrid top-1 56.6%, 54.7% without the 8 near-duplicates of tuning items; top-3 84.3%; off-topic 0 of 15). The report itself calls "about 55% / 84%" the honest dialect figure; do not quote the 60% or 61% tuning-set dialect figures. The demo link is the live no-database build (it records no data); its statistics page with sample numbers is https://solarmind-lab.energcoiraqit.workers.dev/stats?demo=1.

**Version "after Pilot 0" (preferred, if the report exists by submission).**

<!-- answer id="Q22-after" min="50" max="150" unit="words" -->
```text
We ran a one-day supervised pilot at a university in Erbil [TO CONFIRM: name] on [TO CONFIRM: date] with [N] university students aged 18 to 24 ([x]% female, from the host's count). On a fixed 8-question test given before and after the lab on the same day, paired by class code and seat number (no names), the mean score rose from [PRE]% to [POST]% (normalised gain [g]; Wilcoxon p = [p]). This is immediate learning; a delayed follow-up is planned in the grant period. [QUALITATIVE FINDINGS FROM TRAINEES AND TEACHERS, INCLUDING ANY NEGATIVE FINDINGS]. The prototype has 26 equipment items and five inverter-settings fault scenarios in Arabic and English, and runs in the browser on phones and laptops.
```
Counted: 118 words, 702 characters (placeholders included; recount after filling).
Source: 11 C4; [10-pilot-protocol.md](10-pilot-protocol.md); test results in [docs/deploy/01-tutor-server.ar.md](../deploy/01-tutor-server.ar.md) section 7.1 (as seen on 12/12/2026) and [semantic-tutor-test-2026-12-15.md](../deploy/semantic-tutor-test-2026-12-15.md) (hybrid semantic search, 14/12/2026: red-team 202 → 203 of 204; 0 of 85 and 0 of 88 safety prompts answered; top-1 41.4% → 66.7% and top-3 74.7% → 91.4% on 186 questions, held-out half top-1 61.3% and top-3 88.2%, final numbers after the dialect rewrite of 14–15/12/2026; off-topic 1 of 42). If the gain misses the pre-set threshold, write "rose from … to …" or "did not rise" as it is, without the word "promising". Pilot 0 is with university students aged 18 to 24 only (decision of Bilal Eid, approved 16/12/2026); the school phase with learners aged 15 to 17 is postponed until the independent ethics committee's written approval and the official permissions are in place (date [TO CONFIRM]; [10-pilot-protocol.md](10-pilot-protocol.md)). Do not describe Pilot 0 as a school pilot.

### Q24. Targets and milestones for 12 months (50–150 words)

<!-- answer id="Q24" min="50" max="150" unit="words" -->
```text
Month 1: grant agreement, staff contracts and a separate grant ledger; safeguarding, anti-fraud and conflict-of-interest policies already signed before the grant. Month 3: 25 ambassadors recruited and briefed, at least two partner MoUs signed, tutor red-team results published, English version reviewed. Month 4: field pilot with about 50 learners. Month 6: 200 supervised trainees at 4 centres with paired pre/post results, public dashboard v2, offline mode, external security review closed and a DPG Registry application submitted. Month 9: 600 supervised trainees at 10 centres in 3 governorates, at least 40% girls and, once the school phase is approved, at least 30% aged 15 to 17. Month 12: tracer surveys, independent evaluation, handover to partner centres and the sustainability plan launched.
```
Counted: 120 words, 802 characters.
Source: [07](07-workplan-12-months.md) B1, B3, B6; [04-budget.md](04-budget.md) section 6 (tranche conditions).

### Q25. Key partners and advisors (2–150 words)

**Version "today".** The form says "only list actual partners". Nothing is signed yet, so the honest answer is NA.

<!-- answer id="Q25-now" min="2" max="150" unit="words" -->
```text
NA. No partner agreement or advisor letter is signed yet. Letters from a TVET teacher advisor and a child-protection advisor are in progress (target 20/1/2027), and partner MoUs with vocational centres are planned by grant Month 3.
```
Counted: 37 words, 231 characters.

**Version "after signing".** List only people and bodies that have signed, each with its role and the paper that proves it.

<!-- answer id="Q25-after" min="2" max="150" unit="words" -->
```text
[PILOT UNIVERSITY NAME, TO CONFIRM], Pilot 0 host (university in Erbil) (signed permission letter, [DATE]). [TVET TEACHER ADVISOR NAME], TVET teacher advisor (letter of support). [CHILD-PROTECTION ADVISOR NAME], child-protection advisor (letter of support).
```
Counted: 33 words, 257 characters (placeholders included; recount after filling).
Source: [05-team.md](05-team.md) section 1.5; 11 C. A host name appears here only with the host's written agreement to be named.

### Q29. Capital and other contributions (2–150 words)

<!-- answer id="Q29" min="2" max="150" unit="words" -->
```text
We request US$99,085 from the UNICEF Venture Fund; only the project lead role is paid from the grant. Energco contributes in kind: the director's supervision (10% of his time) and the IT lead's time (50%), neither paid from the grant; access to working solar sites for supervised field visits; office and meeting space; a loan of real equipment (inverter, battery, breakers) for demonstrations; and the existing prototype, built before the grant and released under MIT and CC BY 4.0. Estimated in-kind total: US$[IN-KIND TOTAL: at least 5,400 for space, site access and training kits, plus staff time; TO CONFIRM]. Other capital, investments or loans: [NONE / AMOUNT AND SOURCE].
```
Counted: 109 words, 679 characters (placeholders included; recount after filling).
Source: [04-budget.md](04-budget.md) section 3. If the two branch staff give written consent, add "the time of two branch staff in Baghdad and Fallujah".

### Short fields with a character limit

<!-- answer id="Q27" min="2" max="15" unit="chars" -->
```text
$99,085 USD
```
Counted: 2 words, 11 characters.

Q28 (revenue, 2–15 characters): [TO FILL], with the year shown.

## 3. Q19 technology choice: which option is valid today

| Option | When it is valid | Q20 | Q21 |
|---|---|---|---|
| **"AI/Data Science"** (recommended) | **Valid since 14/12/2026.** The lab tutor in learners' hands uses on-device AI semantic search: a small open model (MIT) in the browser matches a question's meaning to reviewed lesson passages; it never writes text and questions stay on the device. It passed its gates on 14/12/2026 ([semantic-tutor-test-2026-12-15.md](../deploy/semantic-tutor-test-2026-12-15.md)). This is AI used for search (data science), not a generative model | Not shown | Section 2, Q21 |
| **"Other"** (fallback) | Also honest, if the applicant prefers to stress the 3D simulation | "WebXR 3D simulation with on-device AI semantic search over reviewed lesson text" | The same Q21 text |

**Check on 14/12/2026 (updated):** the local **generative** model test was **no-go** ([qwen-local-test-2026-12-14.md](../deploy/qwen-local-test-2026-12-14.md)): red-team 92.6% against the 95% gate, median answer time about 17–18 s against the lab's 8 s limit; safety categories 100%. The same night the **on-device semantic search** passed all its gates (safety prompts answered: 0; off-topic false accept 2.4%, limit 5%; top-1 41% → 67%, held-out half 61%; about 30 ms per question). **So "AI/Data Science" is honest, provided the answers describe AI search over reviewed text and never claim a chat or generative tutor.** No generative model is used with learners; a stronger generative model is only a gated research track for adults in Months 6–9 ([07](07-workplan-12-months.md) WP 2.7, budget line A5, exit rule: back to contingency if not passed by Month 9).

## 4. Q30 team table (5 rows maximum)

Year of birth (age band), nationality and gender are reported by each person; do not guess them. [05-team.md](05-team.md) has none of them yet, so they are `[TO CONFIRM]` below. **Consent rule:** a named person is submitted only with their written consent to be named; a row without it is removed before anything is submitted or published (05 sections 1.5 and 1.6). The last three columns are for our checking only and are not entered in the form.

| Row | Full name | Position in the team | Year of birth | Nationality | Gender | Short Bio | Years of experience (05) | Time on project (05) | Consent to be named | Source |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Bilal Eid | Founder and principal supervisor | [TO CONFIRM] | [TO CONFIRM] | [TO CONFIRM] | PhD in Renewable Energy and Smart Grid (University of Malaya). 15+ years in academia, research and industry. Assistant professor, Hasan Kalyoncu University, Türkiye (2017–2022). European Commission expert evaluator for Erasmus+ capacity-building projects (2022–2024). Youth capacity-building programmes with GIZ and IOM. | 15+ years | 10% FTE, in-kind | Given in writing (12/12/2026); signed letter to attach at submission | 05 section 1.1 |
| 2 | [name withheld until written consent] | Project lead | [TO CONFIRM] | [TO CONFIRM] | [TO CONFIRM] | B.Sc. Electrical Power Techniques Engineering (Northern Technical University, 2025). Site engineer at Energco (about 1.5 years). Two Solar Energy International certificates (grid-direct and battery-based PV). Installed about 40 solar systems (about 1.25 MWp PV, 800 kWh storage). Built the SolarMind-XR lab. | About 1.5 years (Energco) | 80% FTE, grant line P6 | [TO CONFIRM: written consent] | 05 section 1.2 |
| 3 | [name withheld until written consent] | Technical lead (IT, hosting and communications); integrity focal point | [TO CONFIRM] | [TO CONFIRM] | [TO CONFIRM] | B.Sc. Electronics Engineering, Systems and Control (Ninevah University, 2025). Head of IT at Energco (about 1 year). Runs servers, accounts and outreach for the project. | About 1 year (Energco) | 50% FTE, in-kind | [TO CONFIRM: written consent] | 05 section 1.3 |
| 4 | [name withheld until written consent] [TO CONFIRM: English spelling] | Safeguarding focal point | [TO CONFIRM] | [TO CONFIRM] | [TO CONFIRM] | [TO CONFIRM: role in the company and relevant experience] | [TO CONFIRM] | [TO CONFIRM] | [TO CONFIRM: written consent; background check] | 05 section 1.7 |
| 5 | [TO CONFIRM: choose one, or leave empty] | — | — | — | — | Options: a named advisor once the letter is signed (05 section 1.5), or a branch staff member once written consent is received: [name withheld until written consent], operations and pilot coordination, Baghdad office (05 section 1.6.1), or [name withheld until written consent], field engineer, Fallujah branch (05 section 1.6.2) | [TO CONFIRM] | [TO CONFIRM]% FTE, in-kind | [TO CONFIRM: written consent] | 05 |

Do not list the grant-funded roles that are not hired yet (lead developer, AI/ML engineer, curriculum designer, pilot and M&E coordinator): they have no name.

## 5. Still missing before submission ([TO FILL] list)

| Item | Field | Who |
|---|---|---|
| Last year's revenue in US$ | Q28 | Director (financial statements) |
| Team year of birth, nationality, gender, the safeguarding focal point's bio and consent; 5th row | Q30 | Each person |
| Alternate contact e-mail; contact person and designation | Q12–Q15 | Director |
| Company web page or NA | Q11 | Technical lead |
| In-kind total and any other capital, investment or loan | Q29 | Director |
| Women-led / youth-led: true or not, by the form's definition | Q6–Q9 | Director |
| How we heard about the call; share with partners; newsletter | Q1, Q31, Q32 | Director |
| YouTube link (2:00 video) | Q33 | Technical lead |
| ~~Repo public, or access for `@unicefinnovation`~~ Done: public since 16/12/2026 | Q23 | — |
| Pilot 0 results; signed partners | Q22, Q25 | Project lead |
