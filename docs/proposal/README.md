# SolarMind-XR: proposal documents (UNICEF Venture Fund)

**Status:** drafts, 12/12/2026; revised 13/12/2026 (round 7: 26 items, three-person core team, budget reconciled with the hosting guide, pilot protocol v0.3). These documents prepare the EOI (deadline 31/1/2027 23:59 CET) and the later RFP. They describe the **current lab** (`packages/lab`) and the plans decided on 12/12/2026. Anything not yet built is marked as planned or "in progress (target date)".

**Applicant:** TAQAT ALIRAQ ALMUTAJADEDA COMPANY FOR TRADING AND MAINTENANCE OF AIR CONDITIONING AND ELECTRICAL SYSTEMS LTD; registered office: Iraq – Baghdad – Al-Mansour – Al-Ruwad Street – Khalid Building – next to Mshmsha Refreshments. The company name appears in these documents only as the applicant. Inside the lab it appears only on the "About" screen.

| # | Document | What it covers |
|---|---|---|
| 01 | [Need statement](01-need-statement.md) | The problem in Iraq, with cited public sources; "data needed" where no figure was found |
| 02 | [Theory of change](02-theory-of-change.md) | Results chain, two pathways (direct and indirect) mapped to the three audience tiers, young-engineers framing, assumptions, indicator table (incl. ambassadors) |
| 03 | [Target groups](03-target-groups.md) | Three tiers (school 15–17, college 18–24, professional outside the grant); "most vulnerable" in equity terms; reach per month (600 by Month 9) |
| 04 | [Budget](04-budget.md) + [CSV](04-budget.csv) | US$99,085 over 12 months (revised 14/12/2026; US$915 under the US$100,000 cap); in-kind contribution; cost per trainee; tranches |
| 05 | [Team](05-team.md) | Named core members (only the project lead grant-paid; director and IT lead in-kind); ~50 ambassadors; roles to hire; named external support to confirm; advisors; conflict of interest |
| 06 | [Competitors](06-competitors.md) | Matrix with sources; differentiators; complementarity |
| 07 | [Workplan](07-workplan-12-months.md) | Pre-submission plan to 31/1/2027 (Pilot 0, college tests); six phases (P1–P6) with Gantt and mermaid chart; WBS; reach per month (source table); ~50 ambassadors |
| 08 | [Risk register](08-risk-register.md) | 30 risks with scores, owners, triggers and mitigations |
| 09 | [Sustainability](09-sustainability.md) | Free DPG plus ring-fenced paid services; paid professional track outside the grant; Phase 1 set-up; open-governance commitment |
| 10 | [Pilot protocol](10-pilot-protocol.md) | One pilot day, Erbil, [TO CONFIRM: date], no later than 14/1/2027; university students aged 18–24; immediate same-day pre/post gain (school phase 15–17 postponed until ethics approval), fixed 8-question pre/post form paired by learner number, ERIC ethics, results template |
| 11 | [EOI answers (draft)](11-eoi-answers-draft.md) | Draft answers for the six criteria and the four scoring areas |
| 12 | [EOI form answers](12-eoi-form-answers.md) | Answers for the live form, within its word limits (checked by `scripts/check-eoi-limits.py`) |
| 13 | [Hardware options](13-hardware-options.md) | Options A/B/C for the hardware phase, with budget effect; not decided |

## Key numbers (keep consistent across all documents)

| Item | Value |
|---|---|
| Age range | 15–24 (15–17 recorded only in supervised cohorts). Under-15s: explore mode only, nothing recorded, not a target group (decision of 12/12/2026) |
| Pilot 0 (pre-grant) | One pilot day at a university in Erbil [TO CONFIRM: name and letter], date [TO CONFIRM: date] (to be fixed with the host by 28/12/2026; target before about 10/1/2027, no later than 14/1/2027); university students aged 18–24, target 30 or more including women (minimum 20), several groups of about 1h15 each, Arabic; the school phase (ages 15–17) starts only after the independent ethics committee's written approval and the official permissions; its date is [TO CONFIRM]; not grant-funded and not counted in the 600 |
| Field pilot (grant Phase 5) | Month 4: first ambassador-supported cohort, about 50 learners (counted in the 600); school cohorts only after ethics approval |
| 12-month reach | 600 supervised trainees: 200 by the end of Month 6, 600 by the end of Month 9 (monthly table in 07 section B3); 10 centres, 3 governorates; ≥40% female (≥240); ≥30% aged 15–17 (≥180) in the school phase after approval, 18–24 ≤420; ≥4 centres in priority areas; displaced/returnee areas ≥1 centre and ≥100 trainees; plus 1,000 anonymous adult opt-in sessions (separate) |
| Ambassadors | About 50 paid ambassadors (25 trained by Month 3, 50 by Month 7), about 4 sessions each (about 200 sessions), sign the code of conduct before contact with learners (background checks and PSEA training as UNICEF recommends); not counted in the 600 |
| Grant request | US$99,085 (cap US$100,000; US$915 under the cap), contingency 8.7% (8,660; revised 14/12/2026: line A1 removed and its 660 moved to contingency; category "AI tutor" renamed "Tutor safety and AI", 3,900, 3.9%) |
| Team pay | Only the project lead role is grant-paid (line P6); the director is in-kind (sole payment signatory); IT lead and branch staff in-kind |
| Cost per trainee / per mastery | US$165 / US$275 (targets) |
| Learning targets | Normalised gain ≥0.3; ≥60% reach mastery (post-test ≥80%, at least 7 of 8 on the fixed form) |
| Pre/post measure | Fixed 8-question form (one per main item), same before and after; paired by (cohort, learner number 1–60); per-item checks are a secondary measure |
| Tracer | Tracer survey in the grant period (see 07); optional, no names, aggregate only |
| Tutor and AI | Learners use the on-device tutor with **AI semantic search over reviewed text** (built 14/12/2026; a small open model, MIT, in the browser, hybrid with keyword search; always answers with a reviewed passage, never writes text; questions never leave the device; [semantic-tutor-test-2026-12-15.md](../deploy/semantic-tutor-test-2026-12-15.md): top-1 41% → 67%, top-3 75% → 91% (held-out half: top-1 61%, top-3 88%), off-topic 2.4%, 0 safety prompts answered). **No generative (chat) model is used with learners:** the local Qwen2.5-1.5B test was no-go on 14/12/2026 ([qwen-local-test-2026-12-14.md](../deploy/qwen-local-test-2026-12-14.md)). A generative model is a **gated research track, not a learner feature**: Months 6–9 optional: re-test a stronger open model on a hosted server (budget line A5 if kept); it may be offered only to adults and only if it passes `eval:live` (red-team ≥95%, safety 100%, p90 latency <7 s, human review with no reversed warnings); otherwise it stays off. Exit rule: if not passed by Month 9, the line returns to contingency. AI is claimed only for the on-device semantic search, not for generation. |
| Lab content | 26 equipment items (including a BMS and a solar-pump VFD), 5 inverter-settings scenarios |
| English | English interface built from the Arabic content (12/2026), with an automated parity test; outside review of the English text is line L1. The pilot itself runs in Arabic |

## Rules used in these documents
- Every figure has a source, or is marked "data needed" or "unverified".
- Dates are written as numbers (for example 31/1/2027).
- No people are invented. Unconfirmed facts about people are marked `[TO CONFIRM]`.
- No overclaiming. Plans are labelled as plans.

## Before submission: checklist
- [ ] Fill all `[PLACEHOLDERS]` (see the list in each file).
- [ ] Re-check every cited figure and URL.
- [ ] Insert the pilot results into 10 and 11.
- [ ] Align the README, PRIVACY and DPG documents with these numbers (female target and age range).
- [x] **Pilot design decided (21/12/2026):** one pilot day in Erbil, no later than 14/1/2027 (replaces the earlier two-week, four-session plan). [TO CONFIRM: date and host letter.]
- [x] **Pilot 0 population decided:** university students aged 18–24 in Erbil only; school phase (15–17) postponed until ethics approval and official permissions (16/12/2026).
- [x] **Legal name and registered office decided** (Baghdad; 16/12/2026). Official Arabic name as on the registration certificate: [TO CONFIRM].
- [x] **Female target decided:** ≥40%, measured from the school's aggregate girls/boys count in school classes and from the optional gender question for adults (12/12/2026).
- [ ] Get three hosting quotes for line A5 (optional research-track server, Months 6–9 only; line A1 was removed on 14/12/2026), and for O5 (backup power).
- [ ] Director signs the safeguarding, [anti-fraud](../ANTI-FRAUD.md) and [conflict-of-interest](../CONFLICT-OF-INTEREST.md) policies together.
- [ ] Freeze the fixed 8-question pre/post form (record the content commit id) before the first pilot day.
- [ ] Convert to the final EOI form wording.
