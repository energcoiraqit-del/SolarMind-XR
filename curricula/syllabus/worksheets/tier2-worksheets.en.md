# Tier 2 learner worksheets (college and university, 18–24)

**Status:** drafted 14/12/2026 (unreviewed). English reference copy of [tier2-worksheets.ar.md](tier2-worksheets.ar.md) (the Arabic file is the teaching version). One worksheet per session of [../tier2-college.en.md](../tier2-college.en.md), including the design exercises D1–D5 of its section 6. Answers for trainers: [tier2-answers.en.md](tier2-answers.en.md). Licence: CC BY 4.0 ([../../LICENSE.md](../../LICENSE.md)). To be reviewed by a qualified electrical engineer and a partner-site trainer before use with learners.

**For the trainer, before printing:**

- Print each worksheet on its own pages. The only box a learner fills about themselves is the **learner number (1–60)** from their learner card. No names, no photos, no student numbers, no other personal details. Learners who work in pairs still fill their own sheet with their own number.
- Every number on these sheets is a **training example** taken from the lab cards (`packages/lab/src/content`), the scenario settings (`packages/lab/src/data/scenarios.ts`) and the lab's simulation (`packages/lab/src/sim`). None of them is the specification of a real product. Where a sheet needs a value the lab does not give (for example a site temperature), the sheet states it as an **assumption**.
- Worksheet 1 is handed out **after** the pre-test. All worksheets are collected or put away **before** the post-test in session 6.
- The worksheets do not copy the 8 questions of the fixed pre/post form.
- The design exercises **D1–D5** are marked by the trainer on paper (box "Trainer's mark"); they are not entered in the lab or the statistics. Mastery needs at least 4 of the 5 marked **correct** (syllabus section 7).
- The small grey lines "Outcomes:" and "Lab:" are for the trainer; learners can ignore them.

---

## Worksheet 1. Inverter families and their protections

> Learner number (1–60): **______**  Session **1** of 6  Date: **___/___/______**
> Do not write your name anywhere on this sheet.

> **Safety rule.** This course is a **simulation and paper design only**. Nothing in it is live, and a correct calculation is **not permission to build**. **Never touch real live parts.** Real installation and measurement are done by a qualified electrician or under their supervision, after the safe-work procedure: isolate every source, lock off and tag, wait for the capacitors to discharge, prove dead with a meter. If you see a damaged cable, smell burning or see sparks, move away and tell the trainer.

*Outcomes: T2-15. Lab: `hybrid`, `hybrid2`, `offgrid`, `ongrid`, `vfd`; explainer `hybrid-flow`. Checks: `ongrid-1`, `ongrid-2`, `offgrid-1`, `offgrid-2`, `vfd-1`, `vfd-2`, `vfd-3`. Scenarios: none.*

**1. Compare the four inverter families.** Fill the table from the cards.

| | Hybrid (`hybrid`) | Off-grid (`offgrid`) | Grid-tied (`ongrid`) | Solar pump (`vfd`) |
|---|---|---|---|---|
| Rated power on the card | ........ kW | ........ kW | ........ kW | ........ kW |
| Works with a battery? (yes / no) | ........ | ........ | ........ | ........ |
| Can export to the public grid? | ........ | ........ | ........ | ........ |
| Runs the loads when the grid is down? | ........ | ........ | ........ | ........ |
| Output frequency fixed or variable? | ........ | ........ | ........ | ........ |

**2. Never into a generator.**

a. Why must no power ever flow back into a generator? (`hybrid`, row "Type") ................................................

b. A grid-tied inverter is connected to a generator. What does it "see", and what happens? (`ongrid`, row "With a generator") ................................................

c. Which setting do we use on a hybrid inverter when the grid operator does not allow export? ................................................

**3. Anti-islanding** (`ongrid`, row "Islanding protection").

a. The public grid goes down. Within how long does the grid-tied inverter stop? ........ s at most.

b. Who is protected by this, and from what? ................................................

c. A family has a grid-tied inverter and asks why they have no power during an outage on a sunny day. Explain in one sentence. ................................................

**4. Three-phase output** (`ongrid`, row "Rated power"). The grid-tied inverter gives 10 kW on a three-phase 400 V system.

Current per phase = P / (√3 × U) = ................ / (1.732 × ........) ≈ ........ A. Does it match the card? **Yes / No**

**5. Two MPPT trackers** (`ongrid`, row "Number of MPPT trackers"). A roof has one string facing east and one facing west. Why is an inverter with two trackers better here?

........................................................................................................

**6. Sizing the PV array for a pump** (`vfd`, rows "Power (example)" and "PV array size (example)").

a. The pump motor in the example is ........ kW. The PV array is ........ to ........ times the pump power.

b. Range of array power: ........ × 7.5 = ........ kWp to ........ × 7.5 = ........ kWp.

c. With the 550 W module of the `pv` card, how many modules is that, roughly? ........ to ........ modules.

d. Give two reasons why the array must be bigger than the pump. ................................................ / ................................................

e. What stops the pump when the well runs low, and what stops it when the tank is full? ................................................

**7. Rating and derating** (`hybrid`, rows "Rated power", "Max grid current", "Temperature").

a. With the grid down, the hybrid inverter supplies at most ........ kW continuously. With the grid present, the loads pass through (bypass) up to ........ A.

b. At 230 V, 50 A is about ........ kW. Why can the house use more power with the grid present than with the grid down?

........................................................................................................

c. In an Iraqi summer the inverter room reaches 48 °C. What happens to the inverter's output, and what is the fix?

........................................................................................................

**8. Discussion: choose the family** (session 1, last 15 minutes). For each site, write the family and one reason.

| Site | Family | Reason |
|---|---|---|
| A rural clinic with no grid at all | .................... | ................................................ |
| A farm well, water needed by day only | .................... | ................................................ |
| A house with an unreliable grid (long outages) | .................... | ................................................ |
| A school with a stable grid, daytime loads, operator allows export | .................... | ................................................ |

---

## Worksheet 2. The PV array: design exercises D1 and D2

> Learner number (1–60): **______**  Session **2** of 6  Date: **___/___/______**
> Do not write your name anywhere on this sheet.

> **Safety rule.** This course is a **simulation and paper design only**. Nothing in it is live, and a correct calculation is **not permission to build**. **Never touch real live parts.** A PV string is live whenever light falls on the modules, even with the PV switch OFF. Real installation and measurement are done by a qualified electrician or under their supervision, after the safe-work procedure: isolate every source, lock off and tag, wait for the capacitors to discharge, prove dead with a meter. If you see a damaged cable, smell burning or see sparks, move away and tell the trainer.

*Outcomes: T2-01, T2-02, T2-03, T2-05. Lab: `pv`, `hybrid`, `mc4`, `dcCable`, `fuseHolder`, `clamps`, `galvanized`, `meccano`. Checks: `pv-1`, `pv-2`, `pv-4`, `fuseHolder-2`, `dcCable-2`, `dcCable-3`, `mc4-2`. Scenarios: none. IEC: `IEC-DC-01`, `IEC-DC-04`, `IEC-DC-05`.*

### Part A. Data from the cards (item room, 35 minutes)

**1. Copy the values you will need.**

| Card and row | Value |
|---|---|
| `pv` Voc | ........ V |
| `pv` Vmp | ........ V |
| `pv` Isc | ........ A |
| `pv` Pmax | ........ W |
| `pv` temperature coefficient | ........ %/°C |
| `pv` max system voltage | ........ V DC |
| `pv` max series fuse rating | ........ A |
| `hybrid` max PV voltage | ........ V |
| `hybrid` MPPT range | ........ to ........ V |
| `hybrid` PV inputs | ........ × ........ A |
| `mc4` rated voltage / rated current | ........ V DC / ........ A |

**2. Which limit is the tightest?** The string voltage must stay below the module's max system voltage, the connector rating and the inverter's max PV voltage. Which of the three sets the number of modules here, and why?

........................................................................................................

### Part B. Design exercise D1: how many modules in a string? (T2-01, T2-02)

**Assumptions for this exercise** (training assumptions, not local climate data): coldest cell temperature **−5 °C**; summer cell temperature **70 °C**; STC cell temperature **25 °C**. Apply the card's coefficient (−0.35 %/°C) to the voltage. In real work, use the Voc and Vmp coefficients from the module datasheet and the site's climate data.

**D1.1 Cold Voc per module.**
ΔT = −5 − 25 = ........ °C. Change = ΔT × (−0.35 %) = ........ %. Voc(cold) = 49.9 × (1 + ........) ≈ ........ V.

**D1.2 Maximum modules per string.**
550 ÷ ........ = ........ → maximum **........** modules. Check: with one module more, the cold string Voc would be ........ V. Is that allowed? **Yes / No**

**D1.3 String Vmp in summer and in winter.**

| | ΔT (°C) | Vmp per module (V) | Vmp of your string (V) | Inside 90–450 V? |
|---|---|---|---|---|
| Summer, 70 °C cell | ........ | ........ | ........ | Yes / No |
| Winter, −5 °C cell | ........ | ........ | ........ | Yes / No |

**D1.4 Minimum modules per string.** 90 ÷ (summer Vmp per module) = ........ → minimum **........** modules.

**D1.5 Two strings, one on each MPPT input.** String Isc = ........ A; input limit ........ A. Allowed? **Yes / No**. Array power with two of your strings = ........ × ........ × 550 W ≈ ........ kWp.

**D1.6 In your own words:** why do we size the maximum on the **coldest** morning, and the minimum in the **hottest** afternoon?

........................................................................................................

> Trainer's mark, D1: **correct / partly correct / not yet**

### Part C. Design exercise D2: cables and fuses for the array (T2-03, T2-05)

**D2.1 String cable.** Minimum current the PV string cable must carry: 1.25 × Isc = 1.25 × ........ ≈ ........ A.

**D2.2 Are string fuses needed?** (`fuseHolder`, row "When we need it")

a. One string on each MPPT input: **Yes / No**, because ................................................

b. Three strings in parallel on one input: **Yes / No**, because ................................................

**D2.3 Fuse size, if one is used.** 1.5 × Isc = ........ A; 2.4 × Isc = ........ A; the module's max series fuse rating = ........ A. Chosen fuse: **........ A gPV**. How many fuses per string, and where? ................................................

**D2.4 Battery cable against PV cable.**

| | Power | Voltage | Current = P ÷ V |
|---|---|---|---|
| From the battery | 5 kW | 51.2 V | ........ A |
| From the PV array | 5 kW | 400 V | ........ A |

The battery current is about ........ times the PV current. The `dcCable` card gives ........ mm² for the battery cable against ........ mm² for the PV cable. Explain the link:

........................................................................................................

**D2.5 What else sets a DC cable cross-section?** (`dcCable`, row "Cross-section") List the factors, and say which one matters most on a roof in an Iraqi summer.

........................................................................................................

**D2.6 Connector check.** The `mc4` connector is rated ........ A. Is it suitable for the string current of D2.1? **Yes / No**. Two halves from different makers look alike. Do we join them? ................................................

> Trainer's mark, D2: **correct / partly correct / not yet**

---

## Worksheet 3. Storage and the battery-current chain: `s1`, `s3`, design exercise D3

> Learner number (1–60): **______**  Session **3** of 6  Date: **___/___/______**
> Do not write your name anywhere on this sheet.

> **Safety rule.** This course is a **simulation and paper design only**. Nothing in it is live, and a correct calculation is **not permission to build**. **Never touch real live parts.** A battery can deliver a very large current into a short circuit even when the system is "off", and a trainee never bypasses the BMS. Real installation and measurement are done by a qualified electrician or under their supervision, after the safe-work procedure: isolate every source, lock off and tag, wait for the capacitors to discharge, prove dead with a meter. If you see a damaged cable, smell burning or see sparks, move away and tell the trainer.

*Outcomes: T2-06, T2-07, T2-08, T2-09, T2-11. Lab: `lfp`, `tubular`, `bms`, `hybrid`, `offgrid`; scenarios `s1`, `s3`. Checks: `lfp-1`, `lfp-2`, `bms-1`, `bms-2`, `bms-3`, `tubular-2`. IEC: `IEC-BAT-01`, `IEC-BAT-02`, `IEC-BAT-03`, `IEC-BAT-04`.*

### Part A. Charge settings (item room, 30 minutes) (T2-08)

**1. Lithium battery** (`lfp`, `bms`).

a. 0.5C for a 200 Ah battery = ........ A. The BMS limit on the card is ........ A. So the charge-current setting in the inverter must be **below / above** ........ A.

b. Absorption voltage ........ V, float voltage ........ V, cut-off voltage ........ V. Where do the correct values for a real battery come from? ................................................

c. The inverter's shutdown (low-battery) voltage is set **a little above / a little below** 43.5 V. Why? ................................................

d. Charging is allowed only between ........ °C and ........ °C. What does the BMS do on a winter morning below zero? ................................................

e. What do we do in an Iraqi summer to protect the battery from heat? ................................................

**2. Tubular battery** (`tubular`, `offgrid`). Bank of four 12 V, 200 Ah (C10) batteries.

a. Charge current ≈ one tenth of the capacity = ........ A. The off-grid inverter can charge at up to ........ A. Which value do we set? ........ A

b. Safe depth of discharge ........ %. Usable energy of the bank ≈ 48 V × 200 Ah × ........ = ........ kWh (assume the nominal voltage and C10 capacity).

c. Compare with the lithium battery: usable energy ≈ 10.24 kWh × 90 % = ........ kWh (`lfp`, row "Energy").

**3. Communication** (`bms`, row "Link to the inverter"). What does the CAN or RS485 cable carry, and what must match on both devices? ................................................

### Part B. Scenario `s1`: predict first, then test (T2-09)

*Context on the screen: night, no grid, no PV. A 6 kW inverter whose battery port handles 135 A; a 51.2 V battery with a BMS limit of 100 A.*

**4. Battery current for a load.** I ≈ P ÷ (V × η), with V = 51.2 V and η = 0.94 (lab model).

| Load | Your calculation | Current the lab shows |
|---|---|---|
| 3 kW | ........ A | ........ A |
| 4.5 kW | ........ A | ........ A |
| 6 kW | ........ A | ........ A |
| 7.5 kW | ........ A | ........ A |

Why might the lab show a slightly different current from your calculation? ................................................

**5. Which protection acts first?** For each pair, predict on paper: **none**, **F01** (discharge limit set in the inverter), **F02** (inverter overload) or **B01** (BMS). Then set the pair in the lab and record the code.

| # | Discharge limit (setting) | Load | Prediction | Code in the lab |
|---|---|---|---|---|
| a | 80 A | 3 kW | ........ | ........ |
| b | 80 A | 4 kW | ........ | ........ |
| c | 90 A | 4 kW | ........ | ........ |
| d | 90 A | 4.5 kW | ........ | ........ |
| e | 100 A | 5 kW | ........ | ........ |
| f | 100 A | 6 kW | ........ | ........ |
| g | 90 A | 6.5 kW | ........ | ........ |
| h | 90 A | 7.5 kW | ........ | ........ |
| i | 135 A | 7 kW | ........ | ........ |

**6. Write the rule.** Complete: B01 can only happen when the setting is ................................ the BMS limit. When more than one condition is true at once, the code on the screen shows ................................................ .

**7. Rows g and h.** In both rows the current is above 90 A and the load is above 6 kW. Why do they give different codes?

........................................................................................................

**8. A setting that avoids B01.** Give one setting and say what load it allows: ........ A → about ........ kW.

### Part C. Scenario `s3`: grid-side current while charging (T2-11)

*Context on the screen: a 6 kW inverter, max grid current 50 A, its charger gives the battery at most 80 A from the grid, BMS limit 100 A, 230 V grid.*

The lab works out the grid-side current of the charger as: I(grid) ≈ I(charge) × V(charging) ÷ (230 V × 0.94), where V(charging) ≈ 52 V + 0.01 V per ampere of charge current.

**9. Predict, then test.**

| # | Charge setting | House load | V(charging) | Charge current, grid side | Total | Prediction (none / F03 / notice) | Lab |
|---|---|---|---|---|---|---|---|
| a | 40 A | 35 A | ........ V | ........ A | ........ A | ........ | ........ |
| b | 60 A | 35 A | ........ V | ........ A | ........ A | ........ | ........ |
| c | 80 A | 35 A | ........ V | ........ A | ........ A | ........ | ........ |
| d | 85 A | 20 A | | | | ........ | ........ |
| e | 100 A | 20 A | | | | ........ | ........ |

**10. Largest charge current.** With a 35 A house load, the charger may take at most 50 − 35 = ........ A from the grid. The largest charge current is about ........ A. With the lab's 5 A steps, the setting is ........ A.

**11.** Why is the grid-side current so much smaller than the battery charge current? ................................................

**12.** Rows d and e give notices, not trips. Explain each notice, and why the setting in row e is wrong even though nothing trips.

........................................................................................................

### Part D. Design exercise D3: the battery-current chain (T2-06, T2-07, T2-09)

*Battery (`lfp`): 51.2 V, 200 Ah, BMS limit 100 A. Inverter (`hybrid`): 6 kW, battery port 135 A, efficiency 94 % (lab model).*

**D3.1** Battery energy = ........ × ........ = ........ kWh.

**D3.2** Battery current at a 6 kW load = 6000 ÷ (........ × ........) ≈ ........ A.

**D3.3** Which discharge setting do you choose? ........ A. Why not 135 A?

........................................................................................................

**D3.4** AC load allowed by that setting ≈ ........ A × 51.2 V × 0.94 ≈ ........ kW.

**D3.5 Battery protective device** (`IEC-BAT-01`: at least 1.25 × the maximum continuous battery current, and not above the cable ampacity).

a. Which current do you take as the "maximum continuous" current, and why? ................................................

b. Minimum rating = 1.25 × ........ = ........ A.

c. What else limits the choice? (two things) ................................................ / ................................................

d. If someone could later raise the inverter setting to 135 A, what rating would the device then need? 1.25 × 135 ≈ ........ A. What does this tell you about locking the settings?

........................................................................................................

**D3.6 Check in the lab.** Set your answer to D3.3 in `s1` and raise the load in 0.5 kW steps. The first load that gives a code: ........ kW, code ........ . Does it match D3.4? **Yes / No**

> Trainer's mark, D3: **correct / partly correct / not yet**

---

## Worksheet 4. Protection, switching and grid quality: `s4`, `s5`, design exercise D4

> Learner number (1–60): **______**  Session **4** of 6  Date: **___/___/______**
> Do not write your name anywhere on this sheet.

> **Safety rule.** This course is a **simulation and paper design only**. Nothing in it is live, and a correct calculation is **not permission to build**. **Never touch real live parts**, and never open a fuse holder, a breaker or a distribution board. Real installation and measurement are done by a qualified electrician or under their supervision, after the safe-work procedure: isolate every source, lock off and tag, wait for the capacitors to discharge, prove dead with a meter. If you see a damaged cable, smell burning or see sparks, move away and tell the trainer.

*Outcomes: T2-04, T2-12, T2-13, T2-17, T2-18, T2-19. Lab: `dcBreaker`, `spd`, `fuseHolder`, `acBreaker`, `acCable`, `ats`, `changeover`, `galvanized`, `tools`; explainer `ats-transfer`; scenarios `s4`, `s5`. Checks: `dcBreaker-1`, `dcBreaker-2`, `spd-2`, `acBreaker-2`, `acBreaker-3`, `acCable-3`, `ats-1`, `ats-2`, `changeover-1`, `changeover-2`. IEC: `IEC-DC-02`, `IEC-DC-03`, `IEC-AC-02`, `IEC-AC-05`, `IEC-EARTH-01`, `IEC-EARTH-03`.*

### Part A. DC side (T2-04)

**1. DC breaker** (`dcBreaker`).

a. Rated voltage ........ V DC. Your D1 string has a cold Voc of about ........ V. Suitable? **Yes / No**

b. Rated current In = ........ A. For string overcurrent protection the breaker should be 1.5–2.4 × Isc and not above the module's max fuse. With the lab module (Isc 13.98 A), what is this 20 A breaker used for instead, and what gives the overcurrent protection? ................................................

c. Instantaneous trip Ii = 10 × In = ........ A. Why does this help with a battery but not with a PV string? ................................................

d. The 4 poles are connected ................................ , as the printed diagram shows. Why? ................................................

e. A polarized breaker is wired in reverse. What happens? ................................................ When do we prefer a non-polarized breaker? ................................................

**2. Surge protective device, SPD** (`spd`).

a. Uc = ........ V DC must be **above / below** the cold string Voc of ........ V.

b. Up ≤ ........ kV must be lower than ................................................ .

c. Where is the SPD fitted, and when do we add a second one? ................................................

d. Why must the SPD be a PV (DC) type, never an AC SPD? ................................................

### Part B. Earthing and bonding (T2-18)

**3.** (`spd`, row "Earthing"; `tools`, row "Cable tray"; `galvanized`)

a. The SPD earth terminal goes to ................................ with a ................................ conductor of at least ........ mm². Why short and straight? ................................................

b. Name three metal parts of a PV system that are bonded to the main earthing terminal. ................................ / ................................ / ................................

c. Why not a separate earth rod just for the SPD? ................................................

*Note: the lab has no earthing item and no earth-resistance measurement yet (syllabus section 8).*

### Part C. AC side and transfer (T2-17, T2-19)

**4. AC breaker, cable and RCD** (`acBreaker`, `acCable`).

a. The 32 A breaker protects the ................................ first. Trip curve ........ , because ................................................ . A 2P breaker disconnects ................................................ .

b. In Iraqi heat (50 °C) a 6 mm² PVC cable carries only about ........ A. Is it protected by a 32 A breaker? **Yes / No**. Give two fixes. ................................................ / ................................................

c. The RCD protects ................................ ; sensitivity ........ mA. Who decides whether it is type A or type B, and why can it matter with an inverter? ................................................

**5. Transfer** (`ats`, `changeover`; explainer `ats-transfer`).

a. The ATS moves the loads to the other source if the voltage rises above ........ V or drops below ........ V. Its return delay is ........ s (adjustable ........ to ........ s). Why wait before moving back? ................................................

b. The changeover switch has positions N, O, R. Why can its handle never connect both sources together? ................................................

c. The changeover switch differs from the ATS in two ways (`changeover`, row "Operation"). ................................................

### Part D. Scenarios `s4` and `s5`: predict, then test (T2-12, T2-13)

**6. Frequency** (`s4`, normal 50 Hz). Copy the three levels from the screen, then predict for each case whether the inverter trips. A trip happens only if the value stays out of range **for at least** the delay time.

| Level | Range | Delay |
|---|---|---|
| 1 | ........ | ........ s |
| 2 | ........ | ........ s |
| 3 | ........ | ........ s |

| # | Frequency | Lasts for | Level | Trip? (yes / no) |
|---|---|---|---|---|
| a | 50.5 Hz | 10 s | ........ | ........ |
| b | 48.5 Hz | 1 s | ........ | ........ |
| c | 48.5 Hz | 3 s | ........ | ........ |
| d | 52.5 Hz | 0.4 s | ........ | ........ |
| e | 47 Hz | 0.6 s | ........ | ........ |
| f | 45.5 Hz | 0.2 s | ........ | ........ |

Set each frequency in the lab and check the level and the delay shown.

**7. Voltage** (`s5`, normal 230 V).

| # | Voltage | Lasts for | Level | Trip? (yes / no) |
|---|---|---|---|---|
| a | 250 V | 10 s | ........ | ........ |
| b | 255 V | 1 s | ........ | ........ |
| c | 255 V | 3 s | ........ | ........ |
| d | 270 V | 0.1 s | ........ | ........ |
| e | 270 V | 0.3 s | ........ | ........ |
| f | 190 V | 3 s | ........ | ........ |

**8. Compare with the ATS.** The inverter's level-1 voltage band is ........ to ........ V; the ATS card's normal band is ........ to ........ V. When the voltage leaves the band, what does the **inverter** do for the house, and what does the **ATS** do?

........................................................................................................

**9. Generator input.** Why is a generator input usually set to **wider** frequency limits than a grid input? ................................................

### Part E. Design exercise D4: protection list (T2-04, T2-17, T2-19)

**D4.** For the system of D1–D3 (two strings of your D1 size on the `hybrid` inverter, the `lfp` battery), list each protective and switching device, its key rating, and the rule it follows.

| Device | Where | Key rating(s) | Rule or reason |
|---|---|---|---|
| PV switch-disconnector | ................ | ................ | ................................ |
| DC breaker | ................ | ................ | ................................ |
| PV SPD | ................ | ................ | ................................ |
| String fuses (if any) | ................ | ................ | ................................ |
| Battery protective device | ................ | ................ | ................................ |
| AC breaker | ................ | ................ | ................................ |
| RCD | ................ | ................ | ................................ |
| Transfer switch | ................ | ................ | ................................ |

> Trainer's mark, D4: **correct / partly correct / not yet**

---

## Worksheet 5. Measuring and commissioning: `s2`, second attempts, design exercise D5 part 1

> Learner number (1–60): **______**  Session **5** of 6  Date: **___/___/______**
> Do not write your name anywhere on this sheet.

> **Safety rule.** This course is a **simulation and paper design only**. Nothing in it is live, and a correct calculation is **not permission to build**. **Never touch real live parts.** Real measurements are taken by a qualified electrician, or by a trainee under their supervision, with a meter of the right category, after the safe-work procedure: isolate every source, lock off and tag, wait for the capacitors to discharge, prove dead with a meter. On a real system we do not restart the inverter again and again before we know the cause. If you see a damaged cable, smell burning or see sparks, move away and tell the trainer.

*Outcomes: T2-10, T2-14, T2-16 (and second attempts at T2-09, T2-11). Lab: `multimeter`, `clampMeter`, `megger`, `powerAnalyzer`, `tools`, `pv`; scenarios `s2`, `s1`, `s3`. Checks: `multimeter-1`, `multimeter-2`, `clampMeter-1`, `megger-1`, `megger-2`, `powerAnalyzer-1`, `powerAnalyzer-2`. IEC: `IEC-COM-01`.*

### Part A. Choosing the instrument (T2-14)

**1. Fill the table from the cards.**

| Instrument | Safety category | Max voltage | Used for |
|---|---|---|---|
| Multimeter (`multimeter`) | ........ | ........ V DC | ................................ |
| Clamp meter (`clampMeter`) | ........ | ........ V | ................................ |
| Insulation resistance tester (`megger`) | — | test ........ / ........ V | ................................ |

**2.** Your D1 string has a cold Voc of about ........ V. Which instrument measures the string Voc, and why never the clamp meter's probes on a PV string? ................................................

**3. Measuring DC current with a clamp meter.** Which kind of clamp meter measures DC, and what do we press before measuring? ................................................ How many conductors go inside the jaw? ........

**4. Insulation resistance.**

a. Test voltage for a 230 V house circuit: ........ V; for PV cables up to 1000 V: ........ V.

b. Before the test we disconnect the cable at ........ , prove it dead, and disconnect the ................ too. Why the last one? ................................................

c. A PV cable gives 0.4 MΩ. Pass or fail? ........ What does it mean, and what is the next step? ................................................

d. After the test, why do we wait before touching the terminals? ................................................

### Part B. Planning a site load survey (T2-16)

**5.** A school asks for a hybrid system. Plan the survey with a power analyzer (`powerAnalyzer`).

a. Who installs the analyzer in the electrical board? ................................................

b. What will you log? ................................ For how long? ................................ Why that long? ................................................

c. What does a high THD reading warn you about? ................................................

d. Name two design choices that the survey results feed into (for example from worksheets 1–3). ................................................

### Part C. Scenario `s2`: PV power limit (T2-10)

*Context on the screen: a 12 kW inverter and a 10 kWp array at noon in an Iraqi summer; the array gives about 80 % of its rating in summer heat.*

**6. STC.** Standard test conditions are ........ W/m² and a **cell / air** temperature of ........ °C. Why does the array give only about 80 % at noon in summer? ................................................

**7. Record.**

| Max PV power (setting) | Irradiance | Available | Drawn | Lost now | Approximate daily loss |
|---|---|---|---|---|---|
| 6 kW (start) | 850 W/m² (start) | ........ kW | ........ kW | ........ kW | ........ kWh |
| 6 kW | 1000 W/m² | ........ kW | ........ kW | ........ kW | ........ kWh |
| 8 kW | 1000 W/m² | ........ kW | ........ kW | ........ kW | ........ kWh |
| 10 kW | 1000 W/m² | ........ kW | ........ kW | ........ kW | ........ kWh |

**8. How big is the daily loss?** At 1000 W/m² the lab's day gives about 5.5 peak sun hours. The energy available over the day ≈ 10 kWp × 0.8 × 5.5 h = ........ kWh. The daily loss with a 6 kW setting is ........ kWh, about ........ % of the day.

**9. Clipping by setting or by rating?** The inverter is rated ........ kW and the array gives at most ........ kW. Can the inverter rating cause clipping here? **Yes / No**. So the cause on the screen is ................................................ , and the fix is ................................................ .

### Part D. Second attempts at `s1` and `s3`

**10.** Choose two pairs from worksheet 3 that you predicted wrongly (or, if none, two new pairs). Predict again, then test.

| Scenario | Setting | Load | Prediction | Lab |
|---|---|---|---|---|
| ........ | ........ | ........ | ........ | ........ |
| ........ | ........ | ........ | ........ | ........ |

### Part E. Design exercise D5, part 1: commissioning sequence (T2-14)

**D5.1** Put these tests in order (1–5) and say which instrument and safety category each uses, and the state of the circuit.

| Order | Test | Instrument and category | Circuit state (isolated / live, connected / disconnected) |
|---|---|---|---|
| [ ] | Insulation resistance | ................ | ................ |
| [ ] | Polarity | ................ | ................ |
| [ ] | Continuity | ................ | ................ |
| [ ] | String Voc | ................ | ................ |
| [ ] | String current | ................ | ................ |

**D5.2** For each test write the pass criterion you would use from the lab cards (or "from the datasheet" if the lab gives none).

........................................................................................................

........................................................................................................

---

## Worksheet 6. Capstone: design exercise D5, part 2 (the design note)

> Learner number (1–60): **______**  Session **6** of 6  Date: **___/___/______**
> Do not write your name anywhere on this sheet.

> **Safety rule.** This course is a **simulation and paper design only**. Nothing in it is live, and this design note is **not permission to build**: a real system is designed, installed and commissioned by or under a qualified electrician, from the equipment datasheets and the current standards. **Never touch real live parts.** If you see a damaged cable, smell burning or see sparks, move away and tell the trainer.

*Outcomes: T2-23 (draws on T2-01 – T2-19). Lab: all cards used in worksheets 1–5. IEC: `IEC-DC-01`–`05`, `IEC-BAT-01`, `IEC-BAT-03`, `IEC-COM-01`. Present in 3 minutes per pair. Hand this sheet in or put it away **before** the post-test.*

**One-page design note: small hybrid system with the lab's example parts.** Write one line per choice: "We chose … because …; rule …". Use your answers to D1–D5 part 1.

| # | Part of the design | We chose… | because… | Rule (IEC id or card row) |
|---|---|---|---|---|
| 1 | Inverter family | ................ | ................................ | ................ |
| 2 | Modules per string, number of strings | ................ | ................................ | ................ |
| 3 | Cold string Voc and summer / winter Vmp | ................ | ................................ | ................ |
| 4 | String cable and string fuses | ................ | ................................ | ................ |
| 5 | Battery cable | ................ | ................................ | ................ |
| 6 | Inverter discharge limit | ................ | ................................ | ................ |
| 7 | Inverter charge current and charge voltages | ................ | ................................ | ................ |
| 8 | Battery protective device | ................ | ................................ | ................ |
| 9 | DC breaker and PV SPD | ................ | ................................ | ................ |
| 10 | AC breaker, cable and RCD | ................ | ................................ | ................ |
| 11 | Transfer switch | ................ | ................................ | ................ |
| 12 | Commissioning tests, in order | ................ | ................................ | ................ |

**Assumptions we made** (values the lab does not give, and where a real design would take them from):

........................................................................................................

........................................................................................................

**What we would check in the datasheets before a real design** (at least three):

........................................................................................................

**The safe-work procedure that comes before any work on this system**, in order:

1. .................................... 2. .................................... 3. .................................... 4. ....................................

> Trainer's mark, D5 (parts 1 and 2 together): **correct / partly correct / not yet**

**Looking back.** One design choice you would now make differently from your first try, and why:

........................................................................................................
