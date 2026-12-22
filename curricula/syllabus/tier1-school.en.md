# Tier 1 syllabus: school (vocational and secondary students, 15–17)

**Status:** draft v0.1, 14/12/2026. English reference copy of [tier1-school.ar.md](tier1-school.ar.md) (the Arabic file is the teaching version). Licence: CC BY 4.0 ([../LICENSE.md](../LICENSE.md)). To be reviewed by a qualified electrical engineer and a partner-school teacher before use with learners.

## 1. Course at a glance

| | |
|---|---|
| Learners | Vocational and secondary school students aged 15–17, in a class at a partner school, with a cohort code and learner cards |
| Group size | 15–25 per session, depending on devices; two adults always in the room |
| Length | **6 sessions × 45 minutes** (270 minutes), over about 2–3 school weeks. Where the timetable has double periods, run them as 3 × 90 minutes in the same order |
| Tool | SolarMind Lab (`packages/lab`): the item room (26 items with labels explained by Soly, and a check question after "I understand") and the "inverter settings" scenario (five options `s1`–`s5`) |
| Tutor | Voice guide and on-device tutor only: on-device AI semantic search that always answers with reviewed lesson text. **No generative (chat) AI for under-18s** |
| Assessment | Fixed 8-question form, pre and post ([10-pilot-protocol.md](../../docs/proposal/10-pilot-protocol.md) section 8); per-item checks; first-try success on scenarios |
| Mastery | Post-test ≥ 80% = **at least 7 of 8** |

**Relation to Pilot 0.** Pilot 0 (one pilot day, Erbil, [TO CONFIRM: date], no later than 14/1/2027) is with university students aged 18–24 only and follows its own frozen protocol (several groups the same day, about 1h15 per group). The school pilot (15–17) is postponed until the ethics approval and the official permissions are complete [TO CONFIRM: date]. This syllabus is for the grant cohorts from Month 4 onward. The order of activities is the same: pre-test first, items, scenarios, post-test last. [TO CONFIRM with the partner schools before the school phase.]

## 2. Course aim

By the end of the course, learners can name the main parts of a small solar power system, explain in their own words what each part does and how it protects people and equipment, read the key numbers on a label, and explain why an inverter shows a protection fault in five common settings cases. They know that they must **never touch live parts** and that real work is done only by, or under the supervision of, a qualified technician.

## 3. Safety messages (read aloud in session 1, repeated in every session)

1. **This course is a simulation.** Nothing in it is live, and you will not work on a real system in this course.
2. **Never touch live parts.** Solar panels make voltage whenever light falls on them. The PV cables before the PV switch stay live while the sun shines, even when the switch is off (`hybrid2`, row "PV switch").
3. **Batteries are dangerous even when "off".** A battery can deliver a very large current into a short circuit (`dcCable` battery-cable rows).
4. **Real work is for qualified technicians.** Any work on equipment or wiring is done by a qualified technician or under their supervision: isolate every source (PV array, battery, grid or generator), lock off the breakers and tag them, wait the time printed on the inverter for its capacitors to discharge, and prove with a meter that the voltage is zero (the lab's shared safe-work text, `scenarioWords.safeWork`).
5. **Real equipment near you is low-voltage only.** If the teacher or ambassador shows a real part, it is a low-voltage training kit, handled by an adult and signed off by the project's electrical-safety reviewer. You look; you do not connect or disconnect anything.
6. **Do not try this at home.** Do not open an inverter, a battery or a distribution board at home or at school. If you see a damaged cable, a hot smell or sparks, move away and tell an adult.
7. **You may stop at any time.** Taking part is voluntary; saying no has no consequence.

## 4. Modules, items and learning outcomes

Outcome ids match [outcome-map.csv](outcome-map.csv). "Check" = the per-item check question in `checks.ts`. **Form Qn** = question n of the fixed pre/post form. Every outcome is measurable: the learner answers the named check question correctly, or does the stated task in the lab, or explains it aloud to the teacher.

### Module 1. Safety and the lab (session 1)

| Id | Learning outcome: the learner can… | Lab | Check | Form |
|---|---|---|---|---|
| T1-01 | state the safety rules of the course and list the four steps of safe isolation in the right order | `scenarioWords.safeWork`, `hybrid2` | `hybrid2-1` | |
| T1-02 | explain why PV cables stay live while the sun shines, even with the PV switch off | `hybrid2` (PV switch) | `hybrid2-1` | |

### Module 2. Making and carrying solar power (session 2)

Items: `pv`, `mc4`, `dcCable`, `clamps`, `galvanized`, `meccano`.

| Id | Learning outcome | Lab | Check | Form |
|---|---|---|---|---|
| T1-03 | name Voc, Isc, Vmp and Pmax on a module label and say what Voc is used for (the maximum number of modules in a string) | `pv` | `pv-1` | **Q3** |
| T1-04 | state that Voc rises in the cold and power falls in the heat | `pv` | `pv-2` | |
| T1-05 | tell a monocrystalline module by sight | `pv` | `pv-3` | |
| T1-06 | explain what makes a PV DC cable different from an ordinary cable, and name the polarity colours | `dcCable` | `dcCable-1` | **Q6** |
| T1-07 | explain why the two halves of a PV connector must come from the same maker and be crimped with the special tool | `mc4` | `mc4-1`, `mc4-2` | |
| T1-08 | name the mounting parts (mid clamp, end clamp) and say how galvanized steel resists rust | `clamps`, `galvanized`, `meccano` | `clamps-1`, `galvanized-1`, `meccano-2` | |

### Module 3. Storing energy (session 3, first half)

Items: `lfp`, `tubular`, `bms`.

| Id | Learning outcome | Lab | Check | Form |
|---|---|---|---|---|
| T1-09 | explain why the inverter's discharge limit is set below the battery's BMS limit (for example 90 A below 100 A) | `lfp`, `bms` | `lfp-1`, `bms-1` | **Q2** |
| T1-10 | state the temperature range in which a LiFePO4 battery may be charged (0–55 °C in the example) | `lfp`, `bms` | `lfp-2`, `bms-2` | |
| T1-11 | work out how many 12 V batteries in series make 48 V, and state the safe depth of discharge of a tubular battery in the example | `tubular` | `tubular-1`, `tubular-2` | |
| T1-12 | state that the BMS is never bypassed, and what to do instead | `bms` | `bms-4` | |

### Module 4. Converting power: inverters (session 3, second half)

Items: `hybrid`, `hybrid2`, `offgrid`, `ongrid`, `vfd`. The `hybrid-flow` explainer page opens from the hybrid cards.

| Id | Learning outcome | Lab | Check | Form |
|---|---|---|---|---|
| T1-13 | say what each inverter type does when the grid is down, the battery is full or a cloud passes | `offgrid`, `ongrid`, `vfd`, `hybrid` | `offgrid-1`, `offgrid-2`, `ongrid-1`, `vfd-3` | |
| T1-14 | predict what happens when the loads exceed the inverter's rated power with the grid down | `hybrid` (Rated power) | `hybrid-2` | **Q1** |
| T1-15 | choose a suitable place to install an inverter (shaded, ventilated, space around it) | `hybrid2` (Cooling) | `hybrid2-2` | |

### Module 5. Protection and switching (session 4)

Items: `spd`, `dcBreaker`, `fuseHolder`, `acBreaker`, `acCable`, `ats`, `changeover`. The `ats-transfer` explainer opens from the ATS and changeover cards.

| Id | Learning outcome | Lab | Check | Form |
|---|---|---|---|---|
| T1-16 | choose a DC breaker by its DC rated voltage, and explain why an AC breaker is never used on DC | `dcBreaker` | `dcBreaker-1` | **Q4** |
| T1-17 | say what to do when the SPD indicator turns red, and where the SPD is fitted | `spd` | `spd-1`, `spd-2` | **Q5** |
| T1-18 | say what an AC breaker protects first (the cable) and which device protects a person from leakage current (RCD) | `acBreaker` | `acBreaker-1`, `acBreaker-3` | |
| T1-19 | name the colours of the protective earth, neutral and phase conductors | `acCable` | `acCable-1`, `acCable-2`, `acCable-3` | |
| T1-20 | explain what an automatic transfer switch does and why two sources must never be connected together | `ats`, `changeover` | `ats-1`, `changeover-1` | |
| T1-21 | say what a gPV fuse protects a string from, and that a fuse holder is never opened under load | `fuseHolder` | `fuseHolder-2` | |

### Module 6. Measuring and tools (session 5, first half)

Items: `multimeter`, `clampMeter`, `megger`, `powerAnalyzer`, `tools`.

| Id | Learning outcome | Lab | Check | Form |
|---|---|---|---|---|
| T1-22 | explain why a clamp meter reads close to zero with both conductors in its jaw | `clampMeter` | `clampMeter-1` | **Q7** |
| T1-23 | state the first step before an insulation resistance test (disconnect and prove dead) | `megger` | `megger-1` | **Q8** |
| T1-24 | say what a technician measures with a multimeter before connecting a PV string (voltage and polarity) | `multimeter` | `multimeter-1` | |
| T1-25 | explain why a loose bolt in a distribution board is dangerous | `tools` | `tools-1` | |

### Module 7. Inverter settings: five cases (sessions 5 and 6)

At tier 1, learners **observe, try and explain**; calculations are left to tier 2.

| Id | Learning outcome | Lab | Check | Form |
|---|---|---|---|---|
| T1-26 | in `s1`, raise the load until a fault appears, read the fault code (F01, F02 or B01) and choose the protection that acted first | `s1` | (scenario "why" question) | |
| T1-27 | in `s2`, show that a low PV power setting wastes energy, and choose the cause | `s2` | (scenario "why" question) | |
| T1-28 | in `s3`, explain that the grid input carries the house load and the battery charge current together | `s3` | (scenario "why" question) | |
| T1-29 | in `s4` and `s5`, explain that the further the frequency or voltage goes out of range, the faster the inverter trips, and that a short excursion that returns in time causes no trip | `s4`, `s5` | (scenario "why" question) | |

## 5. Session plan (6 × 45 minutes)

Before session 1: consent count confirmed, cohort code created, learner cards 1–60 ready, devices charged, explore mode tested. The teacher has read the safety messages and this plan.

| Session | Minutes | Activity | Items / scenarios | Outcomes |
|---|---|---|---|---|
| **1. Safety and start** | 10 | Welcome; assent script read aloud ([docs/consent/](../../docs/consent/)); learner cards handed out | | |
| | 10 | Safety messages 1–7, with questions | | T1-01, T1-02 |
| | 10 | **Pre-test** (8 questions) on the lab, one learner per device, before any other lab use | form | |
| | 15 | First walk in the lab: moving, opening a card, "I understand", the check question; open `hybrid2` and try the PV switch | `hybrid2` | T1-01, T1-02 |
| **2. Solar power** | 5 | Recap of safety; today's question: "How does sunlight become power we can carry?" | | |
| | 30 | Item room in pairs: open each card, listen to Soly, press "I understand", answer the check alone | `pv`, `dcCable`, `mc4`, `clamps`, `galvanized`, `meccano` | T1-03 – T1-08 |
| | 10 | Whole-class talk: "Why does Voc matter on the coldest morning?" | | T1-03, T1-04 |
| **3. Storage and inverters** | 20 | Item room | `lfp`, `bms`, `tubular` | T1-09 – T1-12 |
| | 20 | Item room; open the `hybrid-flow` explainer | `hybrid`, `hybrid2`, `offgrid`, `ongrid`, `vfd` | T1-13 – T1-15 |
| | 5 | Exit question: "The grid goes down at noon. What does each inverter do?" | | T1-13 |
| **4. Protection** | 35 | Item room; open the `ats-transfer` explainer | `spd`, `dcBreaker`, `fuseHolder`, `acBreaker`, `acCable`, `ats`, `changeover` | T1-16 – T1-21 |
| | 10 | Whole-class talk: "Which device protects the cable, which protects the person, which protects the inverter?" | | T1-16 – T1-18 |
| **5. Measuring and first cases** | 20 | Item room | `multimeter`, `clampMeter`, `megger`, `powerAnalyzer`, `tools` | T1-22 – T1-25 |
| | 25 | Scenarios, first attempts: Soly sets the task; learners try, then answer "why?" | `s1`, `s2` | T1-26, T1-27 |
| **6. More cases and post-test** | 20 | Scenarios, first attempts; then a second attempt at `s1` | `s3`, `s4`, `s5`, `s1` | T1-26, T1-28, T1-29 |
| | 10 | **Post-test** (same 8 questions), one learner per device | form | |
| | 15 | Anonymous paper feedback form; recap of the safety messages; what to do next (school course, vocational training) | | |

**Pacing.** The 8 form items (`hybrid`, `lfp`, `pv`, `dcBreaker`, `spd`, `dcCable`, `clampMeter`, `megger`) are **core**: every learner must open them, because the lab offers the post-test by itself once all 8 are understood (the teacher can also start it from the menu). The scenario station may stay locked until the learner has learned a few parts and answered their check questions, so items always come before scenarios. The other 18 items are taught in the same sessions but may be shortened if time runs out (`powerAnalyzer`, `meccano` and `galvanized` first).

## 6. Assessment

| What | When | How it is used |
|---|---|---|
| **Fixed 8-question form, pre** | Session 1, before any lab use; once per seat | Baseline. Not a mark |
| **Fixed 8-question form, post** | Session 6; first post-test only is counted | Mastery = at least 7 of 8. Gain = post − pre, paired by (cohort code, learner number) |
| **Per-item checks** | After each "I understand" | Shows the teacher which cards need a second look (secondary measure RQ6) |
| **Scenario first-try success and hints** | Sessions 5–6 | Shows progress from the first to the last attempt (RQ2) |
| **Teacher observation** (optional, paper) | Any session | Can the learner explain one item aloud in their own words? Not sent to the lab |

**Form questions and where they are taught:**

| Form | Check id | Taught in | Card row |
|---|---|---|---|
| Q1 | `hybrid-2` | Session 3 | Hybrid inverter: Rated power |
| Q2 | `lfp-1` | Session 3 | LiFePO4 battery: Charge and discharge current |
| Q3 | `pv-1` | Session 2 | PV module: Voc open-circuit voltage |
| Q4 | `dcBreaker-1` | Session 4 | DC breaker: Rated voltage |
| Q5 | `spd-1` | Session 4 | SPD: Indicator |
| Q6 | `dcCable-1` | Session 2 | Solar DC cable: Sun resistance |
| Q7 | `clampMeter-1` | Session 5 | Clamp meter: How to measure |
| Q8 | `megger-1` | Session 5 | Insulation resistance tester: Warning |

**Rules.** The form itself is frozen and is never changed by this syllabus. Teachers do not "teach to the test" by giving out the form questions; they teach the card rows. The form is a progress measure for the project, not a school exam, and its results are not used as school marks [TO CONFIRM with the partner schools]. Under-18 results are only ever reported in aggregate, with groups smaller than 5 suppressed.

**If a learner does not reach mastery:** the teacher goes over the card rows in the table above with the class (not individual answers). The teacher may let the learner reopen the cards for the missed questions in explore mode; a retake is practice only and is not recorded.

## 7. Materials

- Devices with the lab installed or cached (offline mode where available); headphones or a speaker for Soly's voice.
- Learner cards (numbers 1–60) and the trainer checklist ([docs/consent/trainer-checklist.md](../../docs/consent/trainer-checklist.md)).
- Printed safety messages (section 3) for the wall.
- Optional: one low-voltage training kit (only if signed off by the electrical-safety reviewer; handled by an adult only).
- Anonymous paper feedback form (5 items).

## 8. Gaps: what the lab does not yet cover for tier 1

- **Earthing.** No earthing or bonding item; earthing appears only in the SPD card's "Earthing" row. Learners cannot see why frames are bonded (`IEC-EARTH-01`).
- **Generator subscription.** Very common in Iraq, but the lab's `s3` uses the public grid only; generator back-feed (`IEC-AC-03`) is mentioned only on the hybrid card.
- **Hand skills.** The course measures knowledge only. Safe hand skills need supervised practical training, which is outside this tier.
- **Worksheets.** Drafted 14/12/2026 (unreviewed): one printable worksheet per session in [worksheets/tier1-worksheets.en.md](worksheets/tier1-worksheets.en.md), and the teacher's answer sheets in [worksheets/tier1-answers.en.md](worksheets/tier1-answers.en.md).
- **Accessibility.** Internal code audit done 14/12/2026 ([docs/ACCESSIBILITY.md](../../docs/ACCESSIBILITY.md)); adaptations for learners with disabilities drafted 14/12/2026 (unreviewed): [accessibility-adaptations.en.md](accessibility-adaptations.en.md).
- **Explainers.** Only two interactive explainers exist (`hybrid-flow`, `ats-transfer`).
