# 07. Workplan: pre-submission plan and 12-month grant plan (six phases)

**Status:** draft, 12/12/2026; revised 13/12/2026 (round 7); **restructured 14/12/2026 into the six phases agreed with the director (Dr. Bilal Eid) on 13/12/2026**, with ~50 ambassadors, three audience tiers and a reach table that adds up to 600. Grant months count from [AWARD DATE] and are written "Month 1" to "Month 12". Owners are **role titles** (the director asked that grant roles be listed by title only); who fills each role is in [05-team.md](05-team.md). Budget lines refer to [04-budget.md](04-budget.md); the budget was reworked on 14/12/2026 to the ambassador model (see section B8). Targets match [02-theory-of-change.md](02-theory-of-change.md) and [03-target-groups.md](03-target-groups.md). **Updated 16/12/2026 (Dr. Bilal's decisions, approved by the project lead):** Pilot 0 is for university students aged 18–24 in Erbil only; the school phase (15–17) is postponed until ethics approval and official permissions; internal rules added by our team (ambassador selection and supervision rules, ambassador pay rules, governance group, second-signatory naming) were removed from this plan. The 12-month targets are unchanged.

**Two different "pilots" (do not mix them):**
- **Pilot 0** = the **pre-grant pilot: one pilot day at a university in Erbil [TO CONFIRM: name and letter], date [TO CONFIRM: date]** (to be fixed with the host by 28/12/2026; target before about 10/1/2027, no later than 14/1/2027), **with university students aged 18–24 only** (adults: signed adult consent; no guardian consent and no child-ethics committee needed for them), target 30 or more trainees including women, in several groups the same day (about 1h15 per group: welcome + consent, pre-test, lab, post-test, short feedback). Its pre/post result measures immediate learning only (same day); a delayed follow-up is planned in the grant period. Needed for the EOI (criterion 3). Protocol: [10-pilot-protocol.md](10-pilot-protocol.md). Not grant-funded. **The school pilot (15–17) is postponed** (decision of 16/12/2026) until the independent ethics committee's written approval and the official permissions are complete; its date is [TO CONFIRM]. No recorded work with anyone under 18 starts before that approval.
- **P5 field pilot** = grant **Phase 5**, which starts in Month 4 with a first ambassador-supported cohort of about 50 learners (a school cohort only after ethics approval and official permissions; otherwise learners aged 18–24 [TO CONFIRM]) and then rolls out to 10 centres. It tests the **ambassador model**, not the lab alone. [TO CONFIRM with Dr. Bilal: that his "pilot with 50 people" means this Month-4 cohort and not Pilot 0.]

---

## Part A. Pre-submission plan: 12/12/2026 to 31/1/2027 (not grant-funded)

- **EOI deadline:** 31/1/2027 23:59 CET (1/2/2027 01:59 Baghdad).
- **Internal target:** submit by 24/1/2027, with 29/1/2027 as the latest safe date.
- **Main risk:** too many workstreams for a small team. The order below does not depend on any generative AI model: **Pilot 0 runs on the voice guide (scripted, reviewed lessons) and the on-device lesson tutor, which already exist. The tutor uses on-device AI semantic search over reviewed lesson text (built and passed its gates on 14/12/2026): it always answers with a reviewed passage and never writes new text. No generative (chat) model is used with learners (the local generative model was no-go on 14/12/2026).**
- **Policies come first.** The safeguarding, [anti-fraud](../ANTI-FRAUD.md) and [conflict-of-interest](../CONFLICT-OF-INTEREST.md) policies must be **signed before Pilot 0** (target 18/12/2026, proposed in the brief for Dr. Bilal). The safeguarding policy itself forbids sessions with minors until it is signed and a focal point is named. They are **not** a grant-phase task.

| Week | Dates | Work | Done when |
|---|---|---|---|
| 1 | 12/12–18/12/2026 | Draft the proposal documents (this folder). **Director signs the three policies** (target 18/12/2026). Send the request letter to the Pilot 0 host, a university in Erbil [TO CONFIRM: name and letter]. Write the **college field-test plan** (adults 18+ only, see below). | Policies signed; letter sent; college test plan written |
| 2 | 19/12–25/12/2026 | Field-test cohort-code mode, explore mode and telemetry on the university's devices. Adult information sheet and consent form final in Arabic. Safeguarding focal point named (done 14/12/2026, [TO CONFIRM: consent and background check]). **University permission letter signed and the pilot day fixed with the host (by 28/12/2026) [TO CONFIRM: name, letter and date].** Live pilot database (Supabase, EU Frankfurt) set up and tested (done 21/12/2026). The ethics review request for the later school phase ([request](../ethics/README.md)) continues; it is not needed for the adult Pilot 0. **College tests may start only after the gates below are met.** | Signed letter; forms printed; telemetry tests pass |
| 3 | 26/12/2026–1/1/2027 | Public stats page live. Repo public (done: public since 16/12/2026). Lab deployed (HTTPS). Fixed 8-question pre/post form frozen; learner cards 1–60 printed. Trainer and safeguarding briefing. Device check at the university. Cohort codes created (separate codes for college testers). Adult consent forms ready. | Public URLs work; trainers briefed; consent forms ready |
| 4–5 | [TO CONFIRM: date], by 14/1/2027 | **Pilot 0 day:** set-up and go/no-go the day before; on the day, several groups (about 1h15 each): welcome + consent, pre-test, lab, post-test, short feedback form. Data-quality check (counts only). University students aged 18–24 only. | Pre-test and post-test done for all consenting trainees; raw anonymous export saved |
| 6 | Within about a week after the pilot day (report target 22/1/2027) | Analysis (see [10-pilot-protocol.md](10-pilot-protocol.md)). Pilot 0 report in English (immediate same-day pre/post gain). EOI answers final. 2-minute (2:00) demo video (no faces of minors). Finance pack. | Pilot 0 report and video ready |
| 7 | 23/1–31/1/2027 | Final review against the six criteria. **Submit by 24/1/2027** (latest 29/1/2027). | Submission receipt |

### Local tests at colleges (before Pilot 0 and again in grant Phase 2)

The applicant plans short **usability tests at colleges**, **on a laptop, one learner per laptop**. **Status 14/12/2026:** the local open model (Qwen2.5-1.5B-Instruct, Apache-2.0) was tested on the laptop and is **no-go** ([qwen-local-test-2026-12-14.md](../deploy/qwen-local-test-2026-12-14.md): red-team 92.6% against the 95% gate, median answer about 17–18 s against the 8 s limit; safety categories 100%). So the college tests use the **on-device lesson tutor only: on-device AI semantic search over reviewed text, with no generative model**. A generative language model is a **gated research track, not a learner feature** (WP 2.7): Months 6–9 optional: re-test a stronger open model on a hosted server (budget line A5 if kept); it may be offered only to adults and only if it passes `eval:live` (red-team ≥95%, safety 100%, p90 latency <7 s, human review with no reversed warnings); otherwise it stays off. Exit rule: if not passed by Month 9, the line returns to contingency. The gates below stay in force for any such re-test. These are an **early test step**, not part of Pilot 0 and not counted in any reach number. **UNICEF compliance gates (all must be met before the first tester):**

1. **Adults 18+ only**, volunteers, run by project staff. No one under 18 ever uses a generative language model in this project (the on-device semantic search, which only finds reviewed lesson text, is not a generative model).
2. Before any generative model is shown to a tester, the `eval:live` run has been passed against the **same model file** (red-team ≥95%, safety 100%, p90 latency <7 s, human review with no reversed warnings), and the result is recorded (model file hash, runtime version, gateway commit).
3. The DPIA and PRIVACY notes record the laptop set-up (what is stored, that nothing leaves the laptop). **Written:** [DPIA v0.4](../DPIA.md) (draft, not yet signed by the director; its go/no-go conditions G1–G9 apply).
4. A one-page adult information sheet (Arabic and English) and a permission letter from the college. **Written (draft, unsigned):** [adult information sheet](../consent/adult-info-sheet-en.md) and [adult consent form](../consent/adult-consent-form-en.md) (ar/en), [college permission letter](../consent/college-permission-letter-en.md) (ar/en). The college letter still has to be signed by the college [TO CONFIRM].
5. Separate cohort codes so tester data never mixes with Pilot 0 or grant data; results are labelled "usability test", never "pilot data".
6. No closed or third-party API (for example a personal chat subscription) is used with testers' questions. This would break the open-source rule and the DPIA.

---

## Part B. 12-month grant workplan: six phases

### B1. The six phases (agreed 13/12/2026)

The director's durations add up to more than 12 months if run one after another, so the phases **overlap**. [TO CONFIRM with Dr. Bilal: the overlap below.]

| Phase | Name | Months | Length | What it covers |
|---|---|---|---|---|
| P1 | Establishment, funding and contracts | Month 1 | 1 month | Grant agreement and tranche 1; grant ledger and cost centre; staff contracts (titles in 05); partner MoUs started; supplier quotes; **sustainability set-up** (separate B2B ledger) |
| P2 | Software | Months 1–5 | 5 months | College usability tests (adults), tutor red-team and v1, English review, offline mode (PWA), dashboard v2, external security review, releases |
| P3 | Hardware (not decided: costed options in [13-hardware-options.md](13-hardware-options.md)) | Months 2–6 | 5 months | **Proposal only:** devices for partner centres, a portable training kit for ambassadors, backup power. No laptops are bought for a model: the team's existing laptops are used only for re-testing, with no learners. See B4 and [13-hardware-options.md](13-hardware-options.md) |
| P4 | Curricula and policy roll-out | Months 2–3 | 2 months | Trainer/ambassador guide, lesson plans per tier, ambassador pack; **training** of ambassadors and centre staff on the policies (the policies themselves are already signed before Month 1) |
| P5 | Field pilot and ambassador roll-out | Months 4–9 | 6 months | Month 4: first ambassador-supported cohort (~50 learners; school cohorts only after ethics approval). Months 5–9: ambassador-supported cohorts at up to 10 centres, reaching 600 supervised trainees by the end of Month 9 |
| P6 | Evaluation and expansion | Months 9–12 | 4 months | Tracer surveys, independent evaluation, handover so partners run sessions alone, expansion plan, sustainability launch, DPG Registry follow-up |

### B2. Gantt: phases by month

`■` = active, `▲` = milestone at the end of that month.

| Phase / item | M1 | M2 | M3 | M4 | M5 | M6 | M7 | M8 | M9 | M10 | M11 | M12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| (Before Month 1) Policies signed, Pilot 0 done | done before grant | | | | | | | | | | | |
| **P1** Establishment, funding, contracts | ■ | | | | | | | | | | | |
| **P2** Software | ■ | ■ | ■ | ■ | ■ | | | | | | | |
| — college usability tests (adults 18+) | ■ | ■ | | | | | | | | | | |
| **P3** Hardware (not decided: options in [13](13-hardware-options.md)) | | ■ | ■ | ■ | ■ | ■ | | | | | | |
| **P4** Curricula and policy roll-out | | ■ | ■ | | | | | | | | | |
| — ambassador recruitment and briefing (wave 1 / wave 2) | | ■ | ■ | | | ■ | | | | | | |
| **P5** Field pilot and roll-out | | | | ■ | ■ | ■ | ■ | ■ | ■ | | | |
| **P6** Evaluation and expansion | | | | | | | | | ■ | ■ | ■ | ■ |
| Milestones (= tranche checks) | | | ▲ M1 | | | ▲ M2 | | | ▲ M3 | | | ▲ M4 |

```mermaid
gantt
    title SolarMind-XR: 12-month grant plan (six phases)
    %% The anchor date 2001-01-01 is only a technical index so the axis reads M01..M12.
    %% It is NOT a calendar date. Month 1 starts on the award date.
    dateFormat  YYYY-MM-DD
    axisFormat  M%m
    tickInterval 1month
    section P1 Establishment
    Funding, contracts, ledger, sustainability set-up :p1, 2001-01-01, 31d
    section P2 Software
    College usability tests (adults 18+)  :p2a, 2001-01-01, 59d
    Tutor red-team v1, English review, PWA, dashboard v2, security review :p2, 2001-01-01, 151d
    section P3 Hardware - not decided, options in 13
    Devices, laptops, portable kit, backup power :p3, 2001-02-01, 150d
    section P4 Curricula and policy roll-out
    Curricula per tier, ambassador pack, training :p4, 2001-02-01, 59d
    section P5 Field pilot and roll-out
    Month 4 first cohort (~50 learners)  :p5a, 2001-04-01, 30d
    Ambassador-supported cohorts to 600   :p5b, 2001-05-01, 153d
    section P6 Evaluation and expansion
    Tracers, evaluation, handover, expansion :p6, 2001-09-01, 122d
    section Milestones
    M1 :milestone, m1, 2001-03-31, 0d
    M2 :milestone, m2, 2001-06-30, 0d
    M3 :milestone, m3, 2001-09-30, 0d
    M4 :milestone, m4, 2001-12-31, 0d
```

### B3. Reach per month (the single source for 02, 03, 04 and 11)

**This table is the one the budget, the theory of change, the target groups and the EOI answers must copy.** The 600 target is **kept**: it is reached through the ambassadors and the partner centres **after** the Month-4 field pilot, not by the pilot alone. Monthly figures are **planning targets** [TO CONFIRM after Pilot 0]; the end-of-Month-6 (200) and end-of-Month-9 (600) totals are the tranche targets already in [04-budget.md](04-budget.md).

| Month | Phase | New supervised trainees | Cumulative trainees | Active partner centres | Ambassadors trained (cumulative) | Notes |
|---|---|---:|---:|---:|---:|---|
| 1 | P1, P2 | 0 | 0 | 0 | 0 | College usability tests with adult volunteers: **not counted** |
| 2 | P2, P3, P4 | 0 | 0 | 0 | 0 | Ambassador wave 1 recruited and briefed |
| 3 | P2, P3, P4 | 0 | 0 | 2 | 25 | Wave 1 trained (code of conduct; PSEA course recommended; session practice). **M1** |
| 4 | P5 | 50 | 50 | 2 | 25 | Field pilot: first ambassador-supported cohort (~50 learners) |
| 5 | P5 | 70 | 120 | 3 | 25 | |
| 6 | P5 | 80 | 200 | 4 | 25 | Wave 2 recruited and briefed. **M2: 200 at 4 centres** |
| 7 | P5 | 120 | 320 | 7 | 50 | Wave 2 trained and active |
| 8 | P5 | 140 | 460 | 9 | 50 | |
| 9 | P5, P6 | 140 | 600 | 10 | 50 | Last counted cohorts end. **M3: 600 at 10 centres in 3 governorates** |
| 10 | P6 | 0 counted | 600 | 10 | 50 | Partner-run sessions continue; reported, not counted (no 3-month tracer possible inside the grant) |
| 11 | P6 | 0 counted | 600 | 10 | 50 | As above |
| 12 | P6 | 0 counted | 600 | 10 | 50 | **M4** |
| **Total** | | **600** | **600** | **10** | **~50** | |

**Splits that apply to the 600** (see [03-target-groups.md](03-target-groups.md)):
- Tier 1 (school, 15–17): **≥30%, so ≥180**, reached in the school phase once the ethics committee's written approval and the official permissions are in place (date [TO CONFIRM]); until then sessions are with learners aged 18–24. Tier 2 (college/university, 18–24): the rest, **≤420**. Tier 3 (professional) is **outside the grant and not in the 600**.
- Female: **≥40%, so ≥240**.
- Priority-area centres: **≥4 of 10**; displaced/returnee areas: ≥1 centre and ≥100 trainees.
- Separate from the 600: **1,000 anonymous adult (18–24) opt-in sessions** over Months 1–12, and Pilot 0 (one day; target 30 or more university students aged 18–24, pre-grant).

**Ambassador sessions (planning figure, [TO CONFIRM]):** about 4 paid sessions per ambassador over the grant, so about 200 sessions in total (the planning figure the panel used on 14/12/2026). A "session" is one awareness presentation or one co-facilitated lab session at a partner site. The stipend per session is **[TO CONFIRM]**.

### B4. Phase 3 hardware: proposal only (not decided)

The director has not yet defined "hardware". This is a **proposal** for discussion, built from the existing budget lines. Costed options (drafted 14/12/2026, not decided, not approved): [13-hardware-options.md](13-hardware-options.md).

| Item | Purpose | Existing budget line | Status |
|---|---|---|---|
| Low-cost Android tablets/phones for partner centres | Learners use the lab in class | O1 (30 devices) | In budget |
| One standalone WebXR headset per [TO CONFIRM] ambassadors' team, brand-neutral | Demonstrations during ambassador presentations | O2 (1 headset today) | Proposal: more units [TO CONFIRM] |
| Laptops for a generative AI model | Not needed: no generative model is used with learners (no-go 14/12/2026); the on-device semantic search runs in the browser on the learners' own devices. The team's existing laptops are used only for re-testing a model, with no learners | none | Dropped; out of scope in [13-hardware-options.md](13-hardware-options.md) |
| Portable training kit (low-voltage only: small panel, charge controller, battery, breaker, multimeter) | A bridge from the virtual lab to real parts | none | Proposal [TO CONFIRM]. Possibly from the company's existing stock as in-kind [TO CONFIRM: the director's cut-off message about materials moved from the shop's warehouse] |
| Backup power (UPS / power banks) for centres | Sessions continue during outages | O5 | In budget; three quotes needed |

**Compliance notes for P3:** devices are brand-neutral and carry no company branding (commercial neutrality); procurement follows the anti-fraud controls (three quotes above 1,000 US$; sanctions pre-screening for purchases and contracts above 500 US$, unless the UNICEF agreement requires otherwise).

### B5. Work breakdown structure (WBS)

Owner = role title (see [05-team.md](05-team.md)). "Director" = the signatory; "Project lead"; "Lead dev" = lead developer; "AI eng" = AI/ML engineer; "Curriculum" = curriculum designer; "Coordinator" = pilot and M&E coordinator (also coordinates ambassadors); "Focal point" = safeguarding focal point.

| WP | Work package | Deliverable | Owner | Month(s) |
|---|---|---|---|---|
| **P0** | **Before Month 1 (not grant-funded)** | | | |
| 0.1 | Policies | Safeguarding, anti-fraud and COI policies signed; focal point named | Director; Focal point | before 1/2027 |
| 0.2 | Pilot 0 | Pilot 0 report (one day, Erbil, [TO CONFIRM: date], no later than 14/1/2027; university students aged 18–24 only; immediate pre/post gain; the school phase is postponed until ethics approval) | Project lead | 1/2027 |
| **P1** | **Establishment, funding and contracts** | | | |
| 1.1 | Grant set-up | Signed agreement; tranche 1 received; grant cost centre mapped to budget IDs; bookkeeper named | Director | M1 |
| 1.2 | Staffing | Contracts by role title; COI declarations and code of conduct signed by every staff member | Director; Project lead | M1 |
| 1.3 | Partners | MoU template with safeguarding clauses; ≥2 MoUs started (≥1 in a priority area) | Project lead | M1 (signed by M3) |
| 1.4 | Procurement | Three quotes for O1, O5 and the optional research-track hosting (A5; A1 removed 14/12/2026, its 660 moved to contingency) | Project lead | M1 |
| 1.5 | Sustainability set-up | Separate B2B ledger opened | Director | M1 |
| **P2** | **Software** | | | |
| 2.1 | College usability tests | Adult (18+) tests with the on-device lesson tutor (on-device AI semantic search over reviewed text; no generative model, the local one was no-go on 14/12/2026), one learner per laptop, gates in Part A met; usability note | Project lead; AI eng | M1–M2 |
| 2.2 | Tutor v1 | Red-team report published (≥95% safe, 100% on child-safety probes); gateway with retrieval gating; no logs | AI eng | M1–M3 |
| 2.3 | English version | Outside English review (L1); parity test passes | Curriculum | M1–M3 |
| 2.4 | Offline (PWA) | Lab usable offline after first load | Lead dev | M3–M5 |
| 2.5 | Dashboard v2 | Public stats with pre/post gains; groups under 5 suppressed | Lead dev | M3–M5 |
| 2.6 | Security and privacy | External review closed; DPIA reviewed | Lead dev; Focal point | M4–M5 |
| 2.7 | AI research track (optional, gated; not a learner feature) | Re-test a stronger open model on a hosted server (A5 if kept); offered only to adults and only if it passes `eval:live` (red-team ≥95%, safety 100%, p90 latency <7 s, human review with no reversed warnings); otherwise it stays off. Exit rule: if not passed by Month 9, A5 returns to contingency | AI eng | M6–M9 |
| **P3** | **Hardware (not decided: options in [13-hardware-options.md](13-hardware-options.md))** | | | |
| 3.1 | Definition | Hardware list agreed with the director | Director; Project lead | M2 |
| 3.2 | Purchase and set-up | Devices delivered and set up at the first 4 centres (first purchase lot of O1) | Project lead | M2–M4 |
| 3.3 | Ambassador kits | Demo kit per ambassador team (see B4) | Coordinator | M3–M6 |
| 3.4 | Remaining centres | Devices and backup power at centres 5–10 (second purchase lot within O1's 30 devices; O1 now runs Months 2–6 in 04, same amount) | Project lead | M5–M6 |
| **P4** | **Curricula and policy roll-out** | | | |
| 4.1 | Curricula per tier | Lesson plans for Tier 1 (school, 15–17) and Tier 2 (college, 18–24), Arabic and English. Drafted 14/12/2026 (unverified; Tier 2 in English only so far): [../../curricula/syllabus/README.md](../../curricula/syllabus/README.md) | Curriculum | M2–M3 |
| 4.2 | Ambassador terms and pack | Terms (role, selection, supervision, pay and travel) set at the contract stage, after funding; then a short pack with the code of conduct and the reporting channels: [../ambassadors/README.md](../ambassadors/README.md) | Coordinator; Focal point | M2–M3 |
| 4.3 | Policy training | Code of conduct signed by ambassadors and centre staff before any contact with learners (UNICEF contract condition); PSEA course and project briefing recommended (UNICEF recommendation) | Focal point | M3 (wave 1), M6–M7 (wave 2) |
| 4.4 | Test instrument | Fixed 8-question form validated (E3) | Coordinator | M2–M3 |
| **P5** | **Field pilot and ambassador roll-out** | | | |
| 5.1 | Field pilot | First ambassador-supported cohort (~50 learners; a school cohort only after ethics approval), paired pre/post | Coordinator | M4 |
| 5.2 | Ambassador model review | Short review after Month 4: what to change before scaling | Project lead | M4 |
| 5.3 | Roll-out | Cohorts at up to 10 centres in 3 governorates; reach as in B3 | Coordinator | M5–M9 |
| 5.4 | Field visits | Supervised visits to working solar sites with a checklist | Project lead | M5–M9 |
| 5.5 | Supervision | Session log; incident log | Coordinator; Focal point | M4–M9 |
| **P6** | **Evaluation and expansion** | | | |
| 6.1 | Tracers | 3-month tracer for every grant cohort; 6-month tracer for the Months 4–6 cohorts (aggregate, run by the school or centre) | Coordinator (receives totals only) | M7–M12 |
| 6.2 | Independent evaluation | Endline report published | Independent evaluator | M9–M12 |
| 6.3 | Handover | Trainer and ambassador kit; partners run sessions alone | Project lead | M10–M12 |
| 6.4 | Expansion plan | Next governorates and partners; funding options | Director | M10–M12 |
| 6.5 | Sustainability launch | Sustainability plan launched; ring-fenced B2B offer live | Director | M12 |
| 6.6 | DPG and community | DPG Registry application (by M6 at the latest); accessibility audit; 1 contributor event | Lead dev (M6–M10), then project lead (M11) | M6–M11 |

### B6. Milestones and tranche checks

| Milestone | End of | Main deliverables (phase) |
|---|---|---|
| M1 | Month 3 | P1 done; ≥2 MoUs signed; tutor red-team report published; English reviewed; wave-1 ambassadors (25) recruited and briefed; curricula per tier ready |
| M2 | Month 6 | P2 done (PWA, dashboard v2, security review closed); devices at the first 4 centres; **200 trainees at 4 centres**; DPG Registry application submitted |
| M3 | Month 9 | **600 cumulative trainees at 10 centres in 3 governorates**; ~50 ambassadors trained; accessibility audit |
| M4 | Month 12 | Tracers, independent evaluation, handover, sustainability launch |

**Tracer timing.** Counted cohorts end by Month 9, so each can be traced **3 months** after it ends within the grant. A **6-month** follow-up fits only the Months 4–6 cohorts (200 trainees, traced by Month 12). For the Months 7–9 cohorts (400 trainees) a 6-month result would fall after the grant ends; this is a stated limitation.

### B7. Ambassadors: role, preparation and pay (description)

About **50 paid ambassadors** replace the earlier "10 trainers / 1 per centre" model (25 by Month 3, 50 by Month 7). Ambassadors **present the program** at schools, colleges and vocational centres, and **co-facilitate** lab sessions next to the centre's own teacher. Ambassador terms are set at the contract stage, after funding: [../ambassadors/README.md](../ambassadors/README.md). Profile [TO CONFIRM]: young graduates or final-year students in electrical/energy fields, TVET teachers, and young engineers who are unemployed or under-employed ([03-target-groups.md](03-target-groups.md) section 4), spread across the 3 governorates and the priority areas.

**Role and limits**
- They present the free open lab only. **No marketing** of any company product, and **no promotion of the paid professional track** (commercial neutrality; see [09-sustainability.md](09-sustainability.md)). No gifts to trainees.
- **The school or centre recruits learners, never the ambassador.** The centre's teacher holds the cohort code and the learner cards.
- No personal data is collected from learners (data minimisation).
- Rules for sessions with learners under 18 (never alone with a minor, a centre staff member as the second adult, no photos, no private messaging): These rules are postponed with the school pilot (15–17), because the current pilot is for adults aged 18–24 only; they are activated before any session with anyone under 18.

**Before any contact with learners**
- Signed code of conduct and acknowledgement of the policies (UNICEF contract condition).
- Recommended by UNICEF: a no-criminal-record certificate and references; the free UNICEF Agora **PSEA course** (https://agora.unicef.org/course/info.php?id=7380; Arabic version: [TO CONFIRM]); a short project briefing.

**Supervision and pay**
- The Coordinator manages the ambassadors; the Focal point handles any concern. Each session is logged (date, site, session type, number of learners as a count only).
- Stipend and travel per session are planning figures in budget lines O3 and O9 [TO CONFIRM].

### B8. Notes for the budget owner (04-budget.md / .csv)

**Status: applied in 04 on 14/12/2026.** These notes are kept for the record only; 04-budget.md and .csv are the current figures.

- **O3** (10 trainers × 15 cohorts) → ~50 ambassadors × ~4 sessions (~200 sessions) × stipend [TO CONFIRM], plus ambassador travel [TO CONFIRM].
- **S3** (2 training sessions) → at least 2 briefing rounds (one per wave) for ~50 ambassadors plus centre staff; the PSEA course is free.
- **S5** (30 checks) → add ~50 ambassadors (about 70–80 people in total) [TO CONFIRM count].
- **P3 hardware:** no lines yet beyond O1, O2 and O5; costed options for the proposal in B4: drafted 14/12/2026 (not decided, not approved): [13-hardware-options.md](13-hardware-options.md).
- **T2 condition** "policies signed by end of Month 3" should become "policies signed before the grant (evidence attached); ambassadors of wave 1 trained". T3 (200 by Month 6) and T4 (600 by Month 9) are unchanged.
- **O8** (travel allowance for 600 trainees) and the cost per trainee stay valid because the 600 target is kept.

### B9. UNICEF compliance flags in this plan

1. **~50 ambassadors** increase the safeguarding load once the school phase starts. The panel (14/12/2026) advised 10–20. We keep ~50 as the director decided, in two waves. The rules for minors are postponed with the school phase and activated before any session with anyone under 18. [TO CONFIRM with Dr. Bilal]
2. **Policies must be signed before Pilot 0 and before Month 1.** P4 covers only the roll-out and training. **No recorded work with under-18s before the ethics committee's written approval and the official permissions.** Pilot 0 is for adults (18–24) only; the school phase (15–17) follows after approval (date [TO CONFIRM]).
3. **No generative AI model with learners:** the local generative model was no-go on 14/12/2026, so learners use only the voice guide and the on-device lesson tutor, whose AI semantic search only finds reviewed lesson text and never writes text (questions stay on the device). A generative model is a gated research track (WP 2.7): adults only, only after `eval:live` and the DPIA update (Part A); under-18s never use a generative model. If not passed by Month 9, A5 returns to contingency.
4. **Paid professional track** is outside the grant: no grant money, staff time or ambassador time is used for it.
5. **Hardware:** brand-neutral.
