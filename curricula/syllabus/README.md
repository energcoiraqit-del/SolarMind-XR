# Syllabus: lesson plans per audience tier

**Status:** draft v0.1, 14/12/2026. Workplan phase **P4** (task 4.1 "Curricula per tier", Months 2–3; see [07-workplan-12-months.md](../../docs/proposal/07-workplan-12-months.md)). Not yet reviewed by a qualified electrical engineer or by a partner school.

These files turn the SolarMind Lab (`packages/lab`) into teachable courses for the three audience tiers in [03-target-groups.md](../../docs/proposal/03-target-groups.md).

| File | Tier | Who | Language | In the grant? |
|---|---|---|---|---|
| [tier1-school.ar.md](tier1-school.ar.md) / [tier1-school.en.md](tier1-school.en.md) | 1. School | Vocational and secondary students, 15–17 | Arabic (فصحى) is the teaching version; English is the reference copy | Yes (core group, ≥30% of the 600) |
| [tier2-college.ar.md](tier2-college.ar.md) / [tier2-college.en.md](tier2-college.en.md) | 2. College / university | Technical institute, college and university students and young graduates, 18–24 | Arabic and English | Yes (≤70% of the 600) |
| [tier3-professional.ar.md](tier3-professional.ar.md) / [tier3-professional.en.md](tier3-professional.en.md) | 3. Professional | Working engineers and technicians, 18+ | Arabic and English outline (English is the reference) | **No.** Paid company service outside the grant; no grant money, staff time or ambassador time |
| [field-visit-checklist.ar.md](field-visit-checklist.ar.md) / [field-visit-checklist.en.md](field-visit-checklist.en.md) | 2. College | Supervised look-only visit to a real installation, adults 18–24 | Arabic and English | Draft 14/12/2026; needs the electrical-safety reviewer's sign-off before use |
| [accessibility-adaptations.ar.md](accessibility-adaptations.ar.md) / [accessibility-adaptations.en.md](accessibility-adaptations.en.md) | 1–2 | How trainers adapt sessions for learners with disabilities and shared devices | Arabic and English | Draft 14/12/2026, unreviewed |
| [trainer-guide.ar.md](trainer-guide.ar.md) / [trainer-guide.en.md](trainer-guide.en.md) | 1–2 | Trainers: who may train, set-up, lab controls, session-by-session running notes, End session, safeguarding, what is recorded | Arabic (فصحى) is the teaching version; English is the reference copy | Draft 14/12/2026, unreviewed |
| [outcome-map.csv](outcome-map.csv) | all | Every learning outcome mapped to lab item / scenario ids, check-question ids, the fixed-form question number and IEC rule ids | | |

## How the syllabus is tied to the lab

- **Lab items** use the internal ids in `packages/lab/src/content/{ar,en}/items.ts` (26 items: `hybrid`, `hybrid2`, `offgrid`, `ongrid`, `vfd`, `lfp`, `tubular`, `bms`, `pv`, `mc4`, `dcCable`, `acCable`, `tools`, `galvanized`, `meccano`, `clamps`, `spd`, `dcBreaker`, `fuseHolder`, `acBreaker`, `ats`, `changeover`, `multimeter`, `clampMeter`, `powerAnalyzer`, `megger`). Ids are code only; learners see the item names, which contain no brands.
- **Scenarios** are the five options of the "inverter settings" scenario: `s1` battery discharge limit, `s2` PV power limit, `s3` bypass overload, `s4` frequency protection, `s5` voltage protection (`packages/lab/src/content/{ar,en}/scenarios.ts`, maths in `packages/lab/src/sim`).
- **Check questions** are the per-item questions in `packages/lab/src/content/{ar,en}/checks.ts` (ids such as `pv-1`).
- **The fixed pre/post form** is `form` in the same file: 8 questions, in this order: Q1 `hybrid-2`, Q2 `lfp-1`, Q3 `pv-1`, Q4 `dcBreaker-1`, Q5 `spd-1`, Q6 `dcCable-1`, Q7 `clampMeter-1`, Q8 `megger-1`. Mastery = at least 7 of 8 on the post-test ([10-pilot-protocol.md](../../docs/proposal/10-pilot-protocol.md) section 8). The syllabus **does not change the form**; it only makes sure every form item is taught.
- **IEC rule ids** (such as `IEC-DC-02`) come from [docs/IEC-COMPLIANCE.md](../../docs/IEC-COMPLIANCE.md). Where a standard is named only in [docs/GLOSSARY.md](../../docs/GLOSSARY.md) or on an item card, and not in IEC-COMPLIANCE.md, it is marked **[TO VERIFY]**. No clause numbers are quoted: none are present in the repo.
- **Tutor dialogue trees** in [`../tutor/`](../tutor/) (`generator-overload`, `summer-bms-cutoff`, `iec-safety-audit`) belong to the older physics-engine client (`packages/webxr-client`), not to the SolarMind Lab. Tier 2 uses them only as an optional extension where that client is available.

## Rules that apply to every tier

1. **Simulation first, never live work.** Learners never touch live parts. Any real equipment shown near learners aged 15–17 is low-voltage only, handled by an adult, and signed off by the electrical-safety reviewer ([07](../../docs/proposal/07-workplan-12-months.md) P3 notes). Work on real systems follows the lab's safe-work procedure (isolate every source, lock off and tag, wait for the capacitors to discharge, prove dead with a meter) and is done by or under a qualified technician.
2. **No brands.** Sessions name no maker, model or price ([CONFLICT-OF-INTEREST.md](../../docs/CONFLICT-OF-INTEREST.md) rule 8). If a learner asks which brand to buy, the answer is the generic rule: read the nameplate, check the ratings, ask a qualified installer.
3. **Safeguarding and data.** Signed code of conduct; cohort code and learner card for class sessions; explore mode for anyone without a code; no names; no free-text AI for under-18s; the rules for sessions with under-18s (two adults, no photos) are put in force before any session with anyone under 18 ([CHILD-SAFEGUARDING.md](../../docs/CHILD-SAFEGUARDING.md), [PRIVACY.md](../../docs/PRIVACY.md)).
4. **Numbers are training examples**, the same as on the lab cards. Real work uses the equipment datasheet and the current edition of the standards.
5. **Arabic is فصحى** and uses the terms in [docs/GLOSSARY.md](../../docs/GLOSSARY.md). Dates are written as numbers (for example 31/1/2027).

## Licence

Everything in `curricula/`, including this folder, is licensed under **CC BY 4.0** (see [../LICENSE.md](../LICENSE.md)). Credit: *TAQAT ALIRAQ ALMUTAJADEDA COMPANY / SolarMind-XR*, with a link to the licence and a note of any changes. The safety note in that licence applies: this content is for training in a simulation and does not replace manufacturer instructions, the applicable standards or supervised practical training.

## Known gaps (content the lab does not yet cover)

Listed in each tier file and summarised here:

- No earthing / bonding item and no earth-resistance measurement (`IEC-EARTH-01`, `IEC-EARTH-02`): taught only through the SPD card's earthing row and the `iec-safety-audit` tutor tree in the older client.
- No battery breaker or battery fuse sizing exercise in the lab (`IEC-BAT-01`); the `dcBreaker` card covers PV-side breakers.
- No generator-subscription scenario in the lab (`IEC-AC-03`, `IEC-AC-04`); `s3` uses the public grid input. The `generator-overload` tree exists only in the older client.
- No single-line diagram, labelling or documentation task (`IEC-COM-02`).
- No cell-imbalance / summer-heat BMS scenario in the lab (`IEC-BAT-05`); only the older client's `summer-bms-cutoff` tree.
- No RCD type A / type B content beyond the `acBreaker` card's 30 mA row (`IEC-AC-05`).
- Check-question gaps: `tools` and `fuseHolder` have one check question each; `powerAnalyzer` and `galvanized`/`meccano`/`clamps` are not on the fixed form (by design).
- No hand-skills assessment: the form measures knowledge only ([10](../../docs/proposal/10-pilot-protocol.md) section 8, known weaknesses). Tier 3 would need a real-equipment practical.
- The lab does not log the design exercises in tier 2: they are paper exercises marked by the trainer.
- Trainer guide (P4 task 4.1): drafted 14/12/2026 (unreviewed): [trainer-guide.ar.md](trainer-guide.ar.md) / [trainer-guide.en.md](trainer-guide.en.md). Tier 1 printable learner worksheets and trainer answer sheets: drafted 14/12/2026 (unreviewed): [worksheets/tier1-worksheets.ar.md](worksheets/tier1-worksheets.ar.md) / [.en.md](worksheets/tier1-worksheets.en.md), answers [worksheets/tier1-answers.ar.md](worksheets/tier1-answers.ar.md) / [.en.md](worksheets/tier1-answers.en.md). Tier 2 worksheets and answer sheets: drafted 14/12/2026 (unreviewed): [worksheets/tier2-worksheets.ar.md](worksheets/tier2-worksheets.ar.md) / [.en.md](worksheets/tier2-worksheets.en.md), [answers](worksheets/tier2-answers.en.md). The ambassador briefing pack (P4 task 4.2): drafted 14/12/2026 (unsigned): [../../docs/ambassadors/briefing-pack.en.md](../../docs/ambassadors/briefing-pack.en.md).
