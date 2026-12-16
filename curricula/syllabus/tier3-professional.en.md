# Tier 3 outline: professional track (working engineers and technicians, 18+)

**Status:** outline only, draft v0.1, 14/12/2026. Licence of this outline: CC BY 4.0 ([../LICENSE.md](../LICENSE.md)).

> **Outside the grant.** Tier 3 is a paid service of the company, not a grant activity ([03-target-groups.md](../../docs/proposal/03-target-groups.md) section 1; [09-sustainability.md](../../docs/proposal/09-sustainability.md) section 3). It uses no grant money, no grant staff time and no ambassador time. Ambassadors never mention or sell it in grant sessions. Grant trainee data is never used to find customers for it. It is not counted in the 600 trainees and is never presented as a grant result. Prices are not set here (see 09: [TO ESTIMATE]). The open lab stays free for everyone, professionals included, and any content written for this track is published under CC BY 4.0, as all curricula are.

## 1. Purpose

Give working engineers and technicians a structured route from the open lab to a **proctored practical assessment on real equipment**, run by qualified engineers. The lab is the theory and settings practice; the paid part is the supervised hands-on work and the assessment.

## 2. Entry requirements

- Age 18+; working or seeking work in electrical or solar installation.
- Completion of the tier 2 outcomes (self-study in the open lab) is recommended; a short entry check uses the fixed 8-question form plus the tier 2 design exercises D1–D3 ([tier2-college.en.md](tier2-college.en.md) section 6).

## 3. Outline of modules

| # | Module | Builds on | Mainly in | IEC rules ([IEC-COMPLIANCE.md](../../docs/IEC-COMPLIANCE.md)) |
|---|---|---|---|---|
| P1 | Review: inverter families, settings and the five protection cases | Lab items, `s1`–`s5` | Open lab (free) | `IEC-AC-01`, `IEC-BAT-03` |
| P2 | System design from a load survey: string sizing, battery bank, cables, voltage drop | `pv`, `hybrid`, `lfp`, `dcCable`, `powerAnalyzer` | Paper and lab | `IEC-DC-01`, `IEC-DC-05`, `IEC-BAT-01` |
| P3 | Protection design: DC isolation, SPD selection, gPV fuses, battery protection, RCD type | `dcBreaker`, `spd`, `fuseHolder`, `acBreaker` | Paper | `IEC-DC-02`–`04`, `IEC-BAT-01`, `IEC-AC-05` |
| P4 | Earthing and bonding; earth-resistance measurement | `spd` (Earthing row) | Real equipment | `IEC-EARTH-01`–`03` |
| P5 | Generator integration: dedicated generator input, export limitation, charge current within the subscription | `hybrid`, `ats`, `changeover` | Real equipment; older client tree `generator-overload` | `IEC-AC-02`–`04` |
| P6 | Battery systems in heat: placement, ventilation, derating, cell imbalance, BMS communication | `lfp`, `bms` | Real equipment; older client tree `summer-bms-cutoff` | `IEC-BAT-02`–`05` |
| P7 | Commissioning and documentation: test sequence, test records, single-line diagram, labels and dual-supply warnings | `multimeter`, `clampMeter`, `megger` | Real equipment | `IEC-COM-01`, `IEC-COM-02` |
| P8 | Safe isolation and lock-off on a real board (isolate, lock and tag, wait, prove dead) | `scenarioWords.safeWork` | Real equipment | `IEC-DC-03` |

Real-equipment modules use de-energised or training rigs under a qualified engineer's direct supervision. Clause-level references to the standards are [TO VERIFY] by the reviewing engineer; none are given in the repo.

## 4. Assessment (outline)

- **Knowledge:** fixed 8-question form plus a longer professional question bank [TO WRITE].
- **Design:** a written design and protection note for a given site brief, marked against a rubric [TO WRITE].
- **Practical (proctored):** safe isolation, polarity and Voc checks, insulation resistance test, settings entry on an inverter, fault diagnosis from a fault code. Observation checklist [TO WRITE].
- **Certificate:** optional, issued by the company; it is not a national licence and does not replace any legal qualification required in Iraq [TO VERIFY].

## 5. Open questions

- Who assesses, and what qualifications they need [TO CONFIRM].
- Whether a national body or TVET authority recognises the certificate [TO VERIFY].
- Equipment and site for the practical [TO CONFIRM]; all equipment shown brand-neutral where possible.
- Pricing and fee waivers [TO ESTIMATE in 09-sustainability.md; not in this document].

## 6. Gaps in the lab for tier 3

Most tier 3 content is not in the lab: earthing (P4), generator integration (P5), heat and imbalance (P6, only in the older client), documentation (P7) and all hands-on skills. A professional question bank and practical rubrics do not exist yet.
