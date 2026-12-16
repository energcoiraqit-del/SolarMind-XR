# Tier 2 syllabus: college and university (18–24)

**Status:** draft v0.1, 14/12/2026. English version; the Arabic version is [tier2-college.ar.md](tier2-college.ar.md). Licence: CC BY 4.0 ([../LICENSE.md](../LICENSE.md)). To be reviewed by a qualified electrical engineer before use with learners. All numbers are the lab's training examples; real work uses the equipment datasheets and the current edition of the standards.

## 1. Course at a glance

| | |
|---|---|
| Learners | Students of technical institutes, colleges and universities (energy, electrical, TVET-adjacent) and young graduates out of work, aged 18–24 ([03-target-groups.md](../../docs/proposal/03-target-groups.md)) |
| Setting | Supervised cohorts at partner sites (cohort code and learner card), or self-study by adults who opt in to anonymous statistics |
| Length | **6 sessions × 90 minutes** (9 hours), plus optional extensions |
| Tool | SolarMind Lab (`packages/lab`): all 26 items, the five inverter-settings scenarios `s1`–`s5`, and paper design exercises that use the numbers on the lab cards |
| Tutor | Voice guide and on-device tutor (on-device AI semantic search over reviewed lesson text; it writes no text). The local open-source generative language model behind the tutor gateway is not used with learners (no-go on 14/12/2026, see the trainer guide section 4); it could be used **only** after it has passed its live evaluation on that laptop ([10-pilot-protocol.md](../../docs/proposal/10-pilot-protocol.md) section 11a) |
| Assessment | Fixed 8-question form, pre and post; per-item checks; scenario first-try success; five design exercises marked by the trainer |
| Mastery | Post-test at least 7 of 8 **and** at least 4 of the 5 design exercises judged "correct method, correct conclusion" by the trainer |

Tier 2 is where the "young engineers" pathway sits ([03-target-groups.md](../../docs/proposal/03-target-groups.md) section 4): learners who may later install and maintain off-grid systems for schools and clinics. The course therefore goes from "what does it do?" (tier 1) to "how do I choose and set it, and how do I prove it is safe?".

## 2. Course aim

By the end of the course, learners can size a PV string for a given inverter, check the battery-current chain from inverter setting to BMS limit, select DC protection by voltage and current, predict which protection acts first in each of the five settings cases and set the inverter so that it does not trip without reason, and list the commissioning tests in the right order. They can explain each choice with the rule it follows.

## 3. Safety messages

All tier 1 messages apply ([tier1-school.en.md](tier1-school.en.md) section 3). In addition:

1. **Design on paper is not permission to build.** A correct calculation in this course does not qualify anyone to connect a real system. Real installation is done by or under a qualified electrician.
2. **The safe-work procedure is part of every answer.** Any fix that means touching equipment or wiring starts with: isolate every source, lock off and tag, wait for the capacitors to discharge, prove dead with a meter (`scenarioWords.safeWork`).
3. **Use the datasheet, not the example.** The lab's numbers are training examples. Field values (Voc temperature coefficient, BMS limits and delays, cable ampacity) come from the maker's datasheet.
4. **No brands.** Exercises name no maker or model; learners who ask are given the generic rule (read the nameplate, check the ratings).

## 4. Modules and learning outcomes

Outcome ids match [outcome-map.csv](outcome-map.csv). IEC rule ids are from [docs/IEC-COMPLIANCE.md](../../docs/IEC-COMPLIANCE.md); a standard named only in [docs/GLOSSARY.md](../../docs/GLOSSARY.md) is marked [TO VERIFY].

### Module A. Inverter families and their protections (session 1)

| Id | Learning outcome: the learner can… | Lab | Checks | IEC |
|---|---|---|---|---|
| T2-15 | choose the inverter family for an application (grid-tied, off-grid, hybrid, solar pump), explain anti-islanding and why no power is ever exported into a generator, and size a PV array for a pump at 1.3–1.5 × pump power | `hybrid`, `offgrid`, `ongrid`, `vfd` | `ongrid-1`, `ongrid-2`, `offgrid-2`, `vfd-2` | `IEC-AC-03`; anti-islanding IEC 62116 [TO VERIFY] |

### Module B. The PV array (session 2)

| Id | Learning outcome | Lab | Checks | IEC |
|---|---|---|---|---|
| T2-01 | work out the maximum number of modules in a string from the cold-corrected Voc and the inverter's maximum PV voltage | `pv`, `hybrid` | `pv-1`, `pv-2` | `IEC-DC-01` |
| T2-02 | check that the string Vmp stays inside the MPPT range in summer heat and winter cold, and find the minimum number of modules | `pv`, `hybrid` | | `IEC-DC-01` |
| T2-03 | check the Isc on each MPPT input, size the string cable at ≥ 1.25 × Isc and the string fuse at 1.5–2.4 × Isc and not above the module's max series fuse rating, and say when string fuses are needed (3 strings or more in parallel) | `pv`, `fuseHolder`, `dcCable` | `pv-4`, `fuseHolder-2` | `IEC-DC-04`, `IEC-DC-05` |
| T2-05 | list the factors that set a DC cable cross-section (current, distance, ambient temperature, voltage drop) and calculate why the battery cable is much thicker than the PV cable | `dcCable`, `mc4` | `dcCable-2`, `dcCable-3`, `mc4-2` | `IEC-DC-05`; IEC 60364-5-52 [TO VERIFY] |

### Module C. Storage and the battery-current chain (session 3)

| Id | Learning outcome | Lab | Checks | IEC |
|---|---|---|---|---|
| T2-06 | calculate battery energy and the battery current for a given AC load (with inverter efficiency), and set the inverter discharge limit below the BMS limit and within the cable and fuse rating | `lfp`, `bms`, `hybrid` | `lfp-1`, `bms-1`, `bms-3` | `IEC-BAT-02`, `IEC-BAT-03` |
| T2-07 | calculate the minimum rating of the battery-to-inverter protective device (≥ 1.25 × the maximum continuous battery current, and not above the cable ampacity) | `dcCable`, `dcBreaker` (paper only) | | `IEC-BAT-01` |
| T2-08 | choose charge settings: at most about 0.5C for lithium, about 20 A for a 200 Ah tubular bank, no lithium charging below 0 °C, and reduced current in heat | `lfp`, `tubular`, `bms`, `offgrid` | `lfp-2`, `bms-2`, `tubular-2` | `IEC-BAT-03`, `IEC-BAT-04` |
| T2-09 | in `s1`, predict for any pair (discharge setting, load) which protection acts first (F01 setting, F02 overload or B01 BMS), and give a setting that avoids B01 | `s1` | (scenario "why") | `IEC-BAT-03` |
| T2-11 | in `s3`, calculate the grid-side current of a given battery charge current, find the largest charge current that keeps load + charge within the 50 A grid limit, and explain the 80 A charger cap and the "setting above the BMS limit" warning | `s3`, `offgrid` | (scenario "why") | `IEC-AC-04` (written for a generator input; applied here by analogy), `IEC-BAT-03` |

### Module D. Protection and switching (session 4)

| Id | Learning outcome | Lab | Checks | IEC |
|---|---|---|---|---|
| T2-04 | select a DC breaker and a PV SPD by voltage (rated DC voltage and Uc above the cold-corrected string Voc), connect a polarized DC breaker the right way round, and place the SPD before the inverter | `dcBreaker`, `spd` | `dcBreaker-1`, `dcBreaker-2`, `spd-2` | `IEC-DC-02`, `IEC-DC-03` |
| T2-17 | explain automatic and manual transfer (N–O–R positions, return delay) and why transfer equipment must prevent paralleling two sources | `ats`, `changeover` | `ats-1`, `ats-2`, `changeover-1`, `changeover-2` | `IEC-AC-02` |
| T2-19 | explain cable protection by an MCB (trip curve, poles) and personal protection by a 30 mA RCD, and state that the RCD type depends on whether the inverter can feed smooth DC fault current | `acBreaker`, `acCable` | `acBreaker-2`, `acBreaker-3`, `acCable-3` | `IEC-AC-05` |
| T2-18 | explain why frames, structures and enclosures are bonded to the main earthing terminal and why SPD earth leads are short and straight | `spd` (Earthing row), `galvanized` | | `IEC-EARTH-01`, `IEC-EARTH-03` (**lab gap**) |
| T2-12 | in `s4`, use the three-level frequency table to predict trip or no trip for a given excursion and duration, and explain why a generator input is usually set to wider limits | `s4` | (scenario "why") | none in repo; grid code [TO VERIFY] |
| T2-13 | in `s5`, do the same for voltage, and compare the inverter's voltage levels with the ATS's over/under-voltage settings | `s5`, `ats` | `ats-2` | none in repo; grid code [TO VERIFY] |

### Module E. Measurement and commissioning (session 5)

| Id | Learning outcome | Lab | Checks | IEC |
|---|---|---|---|---|
| T2-14 | put the commissioning tests in order (continuity, polarity, string Voc and Isc, insulation resistance), choose the right meter and category for each, and interpret a low insulation result | `multimeter`, `clampMeter`, `megger` | `multimeter-1`, `multimeter-2`, `clampMeter-1`, `megger-1`, `megger-2` | `IEC-COM-01` |
| T2-16 | plan a site load survey with a power analyzer (logging for several days, power factor, THD) and use it to size a system | `powerAnalyzer` | `powerAnalyzer-1`, `powerAnalyzer-2` | |
| T2-10 | in `s2`, explain STC versus summer cell temperature, read the daily energy loss of a low PV power setting, and tell clipping by setting from clipping by inverter rating | `s2`, `pv` | (scenario "why") | |

### Module F. Capstone (session 6)

| Id | Learning outcome | Lab | Checks | IEC |
|---|---|---|---|---|
| T2-23 | produce a one-page design note for a small hybrid system using the lab's example parts: string layout, battery settings, protection list, commissioning tests, and the safety rule behind each choice | all | | `IEC-DC-01`–`05`, `IEC-BAT-01`/`03`, `IEC-COM-01` |

### Optional extensions (older physics-engine client)

Only where `packages/webxr-client` is available; not part of the counted course.

| Id | Learning outcome | Tutor tree | IEC |
|---|---|---|---|
| T2-20 | explain why AC charging from a 15 A generator subscription trips the generator breaker, and size the charge current | [`../tutor/generator-overload.json`](../tutor/generator-overload.json) | `IEC-AC-03`, `IEC-AC-04` |
| T2-21 | explain why a hot, imbalanced battery stops charging before it is full | [`../tutor/summer-bms-cutoff.json`](../tutor/summer-bms-cutoff.json) | `IEC-BAT-03`, `IEC-BAT-04`, `IEC-BAT-05` |
| T2-22 | audit an installation for a missing DC SPD, an undersized battery breaker and missing frame earthing | [`../tutor/iec-safety-audit.json`](../tutor/iec-safety-audit.json) | `IEC-DC-02`, `IEC-BAT-01`, `IEC-EARTH-01` |

## 5. Session plan (6 × 90 minutes)

| Session | Minutes | Activity | Items / scenarios | Outcomes |
|---|---|---|---|---|
| **1. Start and inverters** | 15 | Information sheet and consent (adults; [docs/consent/](../../docs/consent/)); learner cards; safety messages | | |
| | 10 | **Pre-test** (8 questions), one learner per device | form | |
| | 50 | Item room: all inverter cards; `hybrid-flow` explainer; checks | `hybrid`, `hybrid2`, `offgrid`, `ongrid`, `vfd` | T2-15 |
| | 15 | Discussion: "A clinic with no grid, a farm well, a house with an unreliable grid: which inverter, and why?" | | T2-15 |
| **2. The PV array** | 35 | Item room | `pv`, `mc4`, `dcCable`, `clamps`, `galvanized`, `meccano` | T2-01 – T2-05 |
| | 45 | **Design exercise D1** (string sizing) and **D2** part 1 (cables and fuses), in pairs | | T2-01 – T2-03, T2-05 |
| | 10 | Answers and common mistakes | | |
| **3. Storage and the current chain** | 30 | Item room | `lfp`, `tubular`, `bms` | T2-06, T2-08 |
| | 30 | Scenarios `s1` and `s3`: first predict on paper, then test in the lab | `s1`, `s3` | T2-09, T2-11 |
| | 30 | **Design exercise D3** (battery chain and protective device) | | T2-06, T2-07 |
| **4. Protection and grid quality** | 35 | Item room; `ats-transfer` explainer | `spd`, `dcBreaker`, `fuseHolder`, `acBreaker`, `acCable`, `ats`, `changeover` | T2-04, T2-17 – T2-19 |
| | 30 | Scenarios `s4` and `s5`: predict, then test | `s4`, `s5` | T2-12, T2-13 |
| | 25 | **Design exercise D4** (protection list) | | T2-04 |
| **5. Measuring and commissioning** | 35 | Item room | `multimeter`, `clampMeter`, `megger`, `powerAnalyzer`, `tools` | T2-14, T2-16 |
| | 25 | Scenario `s2`; then second attempts at `s1` and `s3` | `s2`, `s1`, `s3` | T2-10, T2-09, T2-11 |
| | 30 | **Design exercise D5** part 1 (commissioning sequence) | | T2-14 |
| **6. Capstone and post-test** | 55 | **D5** part 2: one-page design note, presented in 3 minutes per pair | | T2-23 |
| | 10 | **Post-test** (same 8 questions) | form | |
| | 25 | Feedback form; pathway talk (apprenticeship, further training, supervised field visit) | | |

## 6. Design exercises

All exercises use the numbers on the lab cards. They are paper exercises: the lab does not record them. The trainer marks each as **correct** (right method and right conclusion), **partly correct** or **not yet**. Worked answers are for the trainer; they follow the lab's own figures and should be checked by the reviewing engineer.

### D1. How many modules in a string? (T2-01, T2-02)

Module (`pv` card): Voc 49.9 V, Vmp 41.9 V, Isc 13.98 A, temperature coefficient −0.35 %/°C. Inverter (`hybrid` card): max PV voltage 550 V, MPPT range 90–450 V, two inputs of 32 A each. Assume a coldest cell temperature of −5 °C and a summer cell temperature of 70 °C (training assumptions; real sites use local climate data [TO VERIFY]). For the exercise, apply the card's coefficient to the voltage; in real work use the Voc coefficient from the datasheet, which is often smaller.

1. Cold Voc per module. 2. Maximum modules per string. 3. String Vmp in summer and in winter; is it inside the MPPT range? 4. Minimum modules per string. 5. Can two such strings, one on each input, be connected?

*Trainer's answer:* ΔT = −30 °C → +10.5% → Voc ≈ 55.1 V. 550 / 55.1 = 9.98 → **9 modules** (10 would give about 551 V, above 550 V). Summer Vmp: ΔT = +45 °C → −15.75% → about 35.3 V; × 9 ≈ 318 V. Winter Vmp ≈ 46.3 V; × 9 ≈ 417 V. Both inside 90–450 V. Minimum: 90 / 35.3 = 2.55 → **3 modules**. Each string's Isc 13.98 A is below 32 A per input, so yes. Two strings of 9 × 550 W ≈ 9.9 kWp.

### D2. Cables and fuses for the array (T2-03, T2-05)

1. Minimum current for the PV string cable. 2. Is a string fuse needed with one string per MPPT input? With three strings in parallel? 3. If a fuse is used, which size, given the max series fuse rating of 25 A? 4. The battery supplies 5 kW at 51.2 V; the PV array supplies 5 kW at 400 V. Compare the currents and explain the battery-cable size on the `dcCable` card.

*Trainer's answer:* 1.25 × 13.98 ≈ 17.5 A. No fuse needed for one string per input; with 3 or more strings in parallel, yes (`fuseHolder` card, `IEC-DC-04`). 1.5–2.4 × Isc = 21–33.6 A, capped at 25 A → **25 A gPV**. 5000 / 51.2 ≈ 98 A against 5000 / 400 = 12.5 A: about 8 times the current, so a 25–50 mm² battery cable against 4–6 mm² for PV.

### D3. The battery-current chain (T2-06, T2-07, T2-09)

Battery (`lfp`): 51.2 V, 200 Ah, BMS limit 100 A. Inverter (`hybrid`): 6 kW, battery port 135 A, efficiency 94% (lab model).

1. Battery energy. 2. Battery current at a 6 kW load. 3. Which discharge setting do you choose, and why not 135 A? 4. Roughly what AC load does that setting allow? 5. Minimum rating of the battery protective device under `IEC-BAT-01`. Which current do you take as "maximum continuous", and what else limits the choice? 6. Check your answers to 2–3 in `s1`.

*Trainer's answer:* 51.2 × 200 = 10.24 kWh. 6000 / (51.2 × 0.94) ≈ 125 A (the lab shows about 125 A). Setting about 90 A: below the 100 A BMS limit so that the inverter (F01) acts before the BMS (B01); 135 A is the port rating, not the battery's. 90 × 51.2 × 0.94 ≈ 4.3 kW. With 90 A as the maximum continuous current: ≥ 1.25 × 90 = 112.5 A; but the device must also be no higher than the cable's ampacity (from the cable datasheet [TO VERIFY]) and suit the battery maker's recommendation. Discuss: if the setting could later be raised to 135 A, the device would need ≥ 169 A. The lab has no battery-breaker exercise (gap).

### D4. Protection list (T2-04, T2-17, T2-19)

For the system of D1–D3, list every protective and switching device, its key rating, and the rule it follows: PV switch-disconnector, DC breaker, PV SPD, string fuses (if any), battery protective device, AC breaker, RCD, transfer switch.

*Trainer's answer (key points):* DC-rated devices only on the DC side; DC breaker rated voltage and SPD Uc (1000 V DC on the cards) above the cold string Voc of about 496 V (9 × 55.1 V); SPD before the inverter input with a short earth lead to the main earthing terminal; RCD 30 mA for people, type per the inverter maker (`IEC-AC-05`); ATS or interlock so sources are never paralleled (`IEC-AC-02`).

### D5. Commissioning and the design note (T2-14, T2-23)

Part 1: put these in order and say which instrument and safety category each uses: insulation resistance, polarity, continuity, string Voc, string current. Part 2: one-page design note for the D1–D4 system, with one line per choice: "We chose … because …, rule …".

*Trainer's answer (part 1):* continuity → polarity → string Voc (multimeter, CAT III) → insulation resistance with the cable disconnected and proven dead (insulation tester; ≥ 1 MΩ on the card) → current in operation (clamp meter, one conductor). Order follows `IEC-COM-01`; the exact sequence in IEC 62446-1 is [TO VERIFY].

### Scenario predictions used in sessions 3–5

- **`s3` (T2-11):** grid-side charge current ≈ charge current × charging voltage / (230 V × 0.94); the lab models the charging voltage as about 52 V + 0.01 V per ampere. With a 35 A house load: 40 A charge → about 9.7 A → total 44.7 A (no trip); 60 A → about 14.6 A → 49.6 A (just under); 80 A → about 19.5 A → 54.5 A → **F03**. Largest charge current with a 35 A load ≈ 61 A.
- **`s4`/`s5` (T2-12, T2-13):** fill a table "value, duration → trip or not, level" from the limits shown in the lab, then test. These limits are lab examples, not a national grid code [TO VERIFY].

## 7. Assessment

| What | Weight in "mastery" | Notes |
|---|---|---|
| Fixed 8-question form, post | Required: at least 7 of 8 | Same form and rules as tier 1 ([10-pilot-protocol.md](../../docs/proposal/10-pilot-protocol.md) section 8): pre-test once per seat, first post-test counted, total pinned to 8 |
| Design exercises D1–D5 | Required: at least 4 of 5 "correct" | Marked on paper by the trainer; not sent to the lab or the statistics |
| Per-item checks | Not graded | Shows which cards to revisit |
| Scenario first-try success and hints | Not graded | Reported as RQ2 data |

The form maps to tier 2 outcomes as follows: Q1 `hybrid-2` → T2-15; Q2 `lfp-1` → T2-06; Q3 `pv-1` → T2-01; Q4 `dcBreaker-1` → T2-04; Q5 `spd-1` → T2-04; Q6 `dcCable-1` → T2-05; Q7 `clampMeter-1` → T2-14; Q8 `megger-1` → T2-14. Because the form is shared with tier 1, it measures the knowledge floor; the design exercises measure tier 2 depth. Results are reported separately for 18–24.

## 8. Gaps: what the lab does not yet cover for tier 2

- **Earthing and bonding** (`IEC-EARTH-01`–`03`): no item, no earth-resistance measurement. T2-18 is taught from the SPD card and on paper.
- **Battery protective device sizing** (`IEC-BAT-01`): no lab task; D3 is paper only. Cable ampacity tables are not in the lab.
- **Generator input** (`IEC-AC-03`, `IEC-AC-04`): no generator scenario in the lab; only the older client's tree (T2-20).
- **Cell imbalance and summer heat** (`IEC-BAT-05`): only in the older client (T2-21).
- **RCD type A / type B** (`IEC-AC-05`): only one card row; no exercise.
- **Documentation and labelling** (`IEC-COM-02`): no single-line-diagram task.
- **Voltage-drop calculation:** the `dcCable` card names voltage drop but gives no method or limit; a limit is [TO VERIFY].
- **Real-equipment skills:** none. Supervised field visits (workplan task 5.4) are the bridge; their observation checklist: drafted 14/12/2026, needs reviewer sign-off: [field-visit-checklist.en.md](field-visit-checklist.en.md).
- **Design exercises are not in the lab:** no automatic marking or statistics. Worksheets and trainer answer sheets: drafted 14/12/2026 (unreviewed): [worksheets/tier2-worksheets.en.md](worksheets/tier2-worksheets.en.md), answers [worksheets/tier2-answers.en.md](worksheets/tier2-answers.en.md).
- **Learners with disabilities:** the lab and the sessions need adaptations; see [accessibility-adaptations.en.md](accessibility-adaptations.en.md) (drafted 14/12/2026, unreviewed).
