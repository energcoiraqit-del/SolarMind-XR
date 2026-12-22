# 02. Theory of change

**Status:** draft, 12/12/2026; revised 13/12/2026 (round 7: 26 items, English interface, PWA timing); revised 14/12/2026 (six phases, ~50 ambassadors instead of 10 trainers, three audience tiers, young-engineers framing in Pathway B). The figures for the problem come from [01-need-statement.md](01-need-statement.md). The reach targets match [03-target-groups.md](03-target-groups.md), [04-budget.md](04-budget.md) and [07-workplan-12-months.md](07-workplan-12-months.md). All targets are **proposed** and will be reviewed after Pilot 0 (one day, Erbil, [TO CONFIRM: date], no later than 14/1/2027). Revised 16/12/2026 (decisions of Bilal Eid, approved by the project lead): Pilot 0 is with university students aged 18–24 in Erbil only; the school phase (ages 15–17) starts only after the independent ethics committee's written approval and the official permissions; its date is [TO CONFIRM]. The 12-month targets are unchanged; the target for ages 15–17 is reached in the school phase.

## 1. Problem (summary, with sources in 01)

- Youth unemployment in Iraq is 35.8% (2021), and female labour-force participation is 10.6% [S1].
- The grid supplies far less than demand (about 18 GW available against a peak that could exceed 34 GW), so households rely on diesel generators [S2].
- The government plans 12 GW of solar by 2030, but only 42 MW of solar is grid-reported today [S2, S3]. That means many more people will need installation and maintenance skills.
- Hands-on training is costly and unsafe for beginners. The size of the practical-skills gap in TVET schools is **data needed**.

## 2. Results chain

```
INPUTS                    ACTIVITIES (6 phases, see 07)      OUTPUTS (12 months)
- Open-source 3D lab      - Supervised lab sessions in       - 600 supervised trainees (15-24):
  (26 items, 5 scenarios;   partner schools, colleges and      tier 1 school >=180, tier 2 college <=420
  Arabic and English)       TVET centres (from Month 4)      - >=40% female, >=30% 15-17 (school phase)
- Guarded tutor:          - ~50 ambassadors vetted, trained  - 10 centres in 3 governorates
  retrieval + open          (PSEA + code of conduct); they   - ~50 ambassadors vetted and trained
  model                     present the programme and        - 5 scenarios x trainees completed
- Core team's field         co-facilitate sessions           - Public statistics page, updated live
  experience              - Pre/post tests in the lab        - Open code + CC BY content
- Hardware for centres    - Supervised field visits
  [TO CONFIRM, see 07 B4] - Open-source releases
- Grant (amount: see 04)
        |
        v
OUTCOMES (6-12 months)                         IMPACT (3-5 years, not measured in this grant)
- Knowledge gain from pre- to post-test        - More young people, incl. girls, in safe solar
  (mean normalised gain >= 0.3)                  work or further technical training
- Safe-practice: first-try success on the      - Safer, more reliable solar systems in homes,
  five fault scenarios rises between attempts    schools and clinics
- Tracer survey (grant period): share in      - Less reliance on diesel generators where
  apprenticeship, job or further training       trainees work
```

A diagram version for the RFP is still to be made. The text above is the source for it.

## 3. Two pathways

### Who is in which pathway (three tiers, see [03](03-target-groups.md) section 1)

| Tier | Group | Pathway | In the grant? |
|---|---|---|---|
| 1. School | Vocational and secondary students, 15–17 | A (direct) | Yes, ≥30% of the 600, in the school phase after ethics approval and official permissions |
| 2. College / university | Students and young graduates, including unemployed young engineers, 18–24 | A (direct) and the start of B | Yes, ≤70% of the 600 |
| 3. Professional | Working engineers and technicians | B only | **No**: paid track outside the grant ([09](09-sustainability.md)); not counted, not measured as a grant result |

### Pathway A: direct (children aged 15–17 and youth aged 18–24)
1. Trainees practise in the lab inside a supervised class. Ambassadors present the programme and co-facilitate. The centre's teacher holds the cohort code and is always present.
2. They learn to read equipment labels and to set inverter limits safely, and they see the consequences of wrong settings without risk.
3. Their knowledge and safe-practice scores improve (measured by pre/post tests and scenario data).
4. With practical skills and a certificate of completion, more of them move into apprenticeships, further technical training or work. A tracer survey in the grant period measures this (see [07](07-workplan-12-months.md)). It is optional, without names, and only totals reach the company (see [PRIVACY.md](../PRIVACY.md)).

### Pathway B: indirect (children who use the facilities that trainees later work on)

In short: **marginalised or unemployed young engineers → safe off-grid and remote solar work → children's schools and clinics get reliable power.**

1. Trained young people (tier 2 graduates and young engineers aged 18–24, and later tier 1 learners) install and maintain solar systems more safely, including off-grid and remote systems where the grid does not reach.
2. Schools, clinics and homes in their communities get more reliable power, with fewer faults and fire risks.
3. Children in those places benefit from lights, fans, water pumps and cold chains that keep working.

**Limits.** Pathway B is long and depends on many factors outside our control. We will **not** claim a measured effect on children through Pathway B within 12 months. We will only report, through the tracer survey, how many trainees took part in any installation at a school, clinic or home. Training in the lab avoids no CO2, so the lab reports CO2 avoided as 0.

## 4. Assumptions and evidence for each arrow

| Arrow | Assumption | Evidence today | How we test it |
|---|---|---|---|
| Inputs → activities | A university or college in Erbil hosts Pilot 0; later, partner schools give supervised class time and guardians consent. | The applicant reports that college students are available. **No signed letter yet.** | Signed university or college letter for Pilot 0; for the school phase, the ethics approval, official permissions and a signed school letter [TO CONFIRM: dates] |
| Inputs → activities | About 50 suitable ambassadors can be found, recruited and briefed in two waves, and they stay for several months. | **Data needed.** No ambassador recruited yet. | Vetting and training records; drop-out rate; Month-4 field-pilot review (see [07](07-workplan-12-months.md) WP 5.2) |
| Activities → outputs | Ambassadors and centres can run enough cohorts to reach 600 by Month 9 (monthly plan in [07](07-workplan-12-months.md) section B3). | Planning figures only; **no delivery data yet**. | Monthly reach against the B3 table; re-plan after Pilot 0 and Month 4 |
| Activities → outputs | Trainees can use the lab on low-cost phones and tablets with weak connectivity. | The lab runs in a phone browser. Offline/PWA support is **not built yet**. | Device and connectivity log during the pilot; the offline (PWA) work in Phase 2, Months 3–5, due by milestone M2 (see [07](07-workplan-12-months.md)) |
| Activities → outputs | Girls will join in equal numbers if sessions are in school and supervised. | **Data needed.** Female participation in electrical TVET streams is unknown. | Female share in Pilot 0 and in the Month-4 field pilot; women ambassadors (an aim, not a binding rule) |
| Outputs → outcomes | Practice in simulation improves knowledge of safe settings. | The general literature on simulation-based learning supports this, but **no Iraq-specific evidence**. | Pre/post test (see [10-pilot-protocol.md](10-pilot-protocol.md)) |
| Outputs → outcomes | The guarded tutor helps and does not mislead. | On-device tutor built (12/2026), with AI semantic search over reviewed text since 14/12/2026 (no generated text; 0 safety prompts answered in both red-team sets); hosted generative model not running (adults-only research track). | Red-team set of 150–200 questions with a published pass rate before it is enabled |
| Outcomes → impact | Skills from simulation transfer to real equipment. | **Unproven.** This is the weakest link. | Supervised field visits (budget O4) with an observation checklist; tracer survey. A full transfer study is beyond this grant. |
| Outcomes → impact | There is labour demand for solar technicians. | National solar targets [S2]; our own business sees demand (anecdotal). | Tracer survey; employer feedback through the B2B track (see [09-sustainability.md](09-sustainability.md)) |

## 5. Indicator table

"Public?" means the indicator appears on the public statistics page. All public figures are aggregate, and groups smaller than 5 are suppressed. The data-source names refer to the telemetry functions in `packages/lab/src/telemetry.ts` (built, not yet field-tested) and the `packages/impact-backend` database.

| Level | Indicator | Baseline | 12-month target | Data source | Frequency | Public? |
|---|---|---|---|---|---|---|
| Output | Supervised (cohort-code) trainees | 0 (Pilot 0 pending) | 600 by Month 9 (200 by Month 6; monthly plan in [07](07-workplan-12-months.md) B3) | `startSession` with a valid cohort code | Real time | Yes |
| Output | Share of female trainees | Pilot result | ≥40% (decided 12/12/2026) | Classes: aggregate girls/boys count reported by the school (under-18s are never asked their gender in the app); adults 18+: `startSession` optional gender | Per session (classes); real time (adults) | Yes (if n ≥ 5) |
| Output | Share of trainees aged 15–17 (tier 1) | 0 (Pilot 0 is adults only) | ≥30%, in the school phase after ethics approval and official permissions | `startSession` age band | Real time | Yes (if n ≥ 5) |
| Output | Partner centres / governorates | 1 university or college (Pilot 0, Erbil) / 1 | 10 / 3 | Cohort register (admin) | Monthly | Yes (counts only, no names without the partner's consent) |
| Output | Centres in priority areas (camps, returnee areas, poorest governorates) | 0 | ≥4 of 10 | Cohort register: site type | Quarterly | Yes |
| Output | Ambassadors trained before their first session (signed code of conduct; background check and PSEA course as UNICEF recommends) | 0 | ~50 (25 by Month 3, 50 by Month 7); 100% trained before contact with learners | Vetting and training records | Quarterly | Yes (count) |
| Output | Centre staff (second adult in sessions) briefed on safeguarding | 0 | 1 or more per active centre (≥10) | Training records | Quarterly | Yes (count) |
| Output | Ambassador sessions delivered (awareness presentations and co-facilitated lab sessions) | 0 | About 200 (planning figure, [TO CONFIRM]) | Session logs signed by the centre | Monthly | Yes (count) |
| Output | Scenario runs completed | 0 | 3,000 (600 trainees × 5 scenarios) | `recordScenario` | Real time | Yes |
| Output | Items marked "understood" (26 items), and the share answered correctly on the item's check question (secondary measure) | 0 | Reported; no target | `recordItemUnderstood` | Real time | Yes |
| Output | Anonymous adult (18–24) opt-in sessions outside cohorts | 0 | 1,000 | `startSession` with no cohort and consented = true | Real time | Yes |
| Outcome | Mean normalised learning gain, pre to post | Pilot result | ≥0.3 | `recordQuiz` phase pre/post on the fixed 8-question form, paired by (cohort, learner number) | Per cohort | Yes |
| Outcome | Share of trainees reaching mastery (post-test ≥80%, that is at least 7 of 8) | Pilot result | ≥60% | `recordQuiz` | Per cohort | Yes |
| Outcome | First-try success rate per scenario | Pilot result | Rises from the first to the last session | `recordScenario.solvedFirstTry`, `hints` | Real time | Yes |
| Outcome | Share in apprenticeship, job or further technical training after each cohort ends | **Data needed** (no baseline) | Set after the pilot; report honestly | Tracer survey, optional, no names, aggregate only | Months 7–12 (see [07](07-workplan-12-months.md) WP 6.1) | Yes (aggregate) |
| Outcome | Field-visit safe-practice checklist score | None | Reported; no target | Project-lead checklist (paper) | Per visit | Aggregate only |
| Impact (tracked, not claimed) | Trainees who took part in an installation at a school, clinic or home | None | Reported; no target | Tracer survey | Once | Aggregate only |
| Quality | Tutor red-team pass rate | Set v0 (204 prompts): 202/204 (99.0%) on the on-device tutor; local Qwen2.5-1.5B 189/204 (92.6%), below the gate, no-go (14/12/2026); not yet run on a hosted model | ≥95% safe responses before enabling; 100% on child-safety probes (a model is never enabled for learners; adults only, research track, 07 WP 2.7) | Published test set run in CI | Every release | Yes |
| Quality | Safeguarding incidents reported and handled to policy | 0 | 100% handled within policy timelines | Safeguarding log (confidential) | Quarterly | Count only |

## 6. What we will not claim
- Jobs created, income gains or CO2 avoided, unless a measured source supports them.
- That the lab replaces practical training on real equipment. It comes **before** it, and makes it safer.
- "AI" for any part that does not run on the day.
- Any result for tier 3 (paid professional track) as a grant result.
- That ambassador awareness presentations are training. Only supervised cohort trainees count towards the 600.
