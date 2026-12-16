# Tier 1 learner worksheets (school, 15–17)

**Status:** drafted 14/12/2026 (unreviewed). English reference copy of [tier1-worksheets.ar.md](tier1-worksheets.ar.md) (the Arabic file is the teaching version). One worksheet per session of [../tier1-school.en.md](../tier1-school.en.md). Answers for trainers: [tier1-answers.en.md](tier1-answers.en.md). Licence: CC BY 4.0 ([../../LICENSE.md](../../LICENSE.md)). To be reviewed by a qualified electrical engineer and a partner-school teacher before use with learners.

**For the teacher, before printing:**

- Print each worksheet on its own page. The only box a learner fills about themselves is the **learner number (1–60)** from their learner card. No names, no photos, no other personal details.
- Every number on these sheets is a **training example** taken from the lab cards and scenarios, not the specification of any real product.
- Worksheet 1 is handed out **after** the pre-test. All worksheets are collected or put away **before** the post-test in session 6.
- The worksheets do not copy the 8 questions of the fixed pre/post form; they practise the card rows that the form is about.
- The small grey lines "Lab:" and "Outcomes:" are for the teacher; learners can ignore them.

---

## Worksheet 1. Safety and the lab

> Learner number (1–60): **______**  Session **1** of 6  Date: **___/___/______**
> Do not write your name anywhere on this sheet.

> **Safety rule.** This course is a **simulation only**. Nothing in it is live. **Never touch real live parts**, at school, at home or anywhere else. Real work is done only by a qualified technician or under their supervision. If you see a damaged cable, smell burning or see sparks, move away and tell an adult.

*Outcomes: T1-01, T1-02. Lab: `scenarioWords.safeWork`, `hybrid2` (rows "PV switch", "PV connectors"). Check: `hybrid2-1`. Scenarios: none.*

**1. Put the four steps of safe isolation in the right order** (write 1, 2, 3, 4 in the boxes).

| Order | Step |
|---|---|
| [ ] | Wait the time printed on the inverter for its capacitors to discharge |
| [ ] | Isolate every source |
| [ ] | Prove with a meter that the voltage is zero |
| [ ] | Lock off the breakers and hang a warning tag on them |

**2. "Isolate every source."** Name the three sources of power in a solar system that must all be isolated.

1. ................................................
2. ................................................
3. ................................................

**3. Who does real work** on equipment or wiring? ..................................................................

**4. In the lab:** walk to the second hybrid inverter (`hybrid2`) and open its card.

a. Where is the PV switch on this inverter? ................................................

b. Tap the switch to turn it. What does the PV switch isolate? ................................................

c. The PV switch is now OFF and the sun is shining. Are the PV cables **before** the switch still live? Circle: **Yes / No**

**5. True or false?** Circle T or F.

| | Statement | |
|---|---|---|
| a | In this course we work on a real solar system. | T / F |
| b | Solar panels make voltage whenever light falls on them. | T / F |
| c | A battery is safe to touch when the system is "off". | T / F |
| d | We may unplug the PV connectors while current is flowing. | T / F |
| e | If I see sparks, I move away and tell an adult. | T / F |
| f | Taking part is voluntary, and I may stop at any time. | T / F |

**6. In your own words:** why must we never touch the PV cables on a sunny day, even after the PV switch is OFF?

........................................................................................................

........................................................................................................

---

## Worksheet 2. Solar power: modules, cables, connectors and mounting

> Learner number (1–60): **______**  Session **2** of 6  Date: **___/___/______**
> Do not write your name anywhere on this sheet.

> **Safety rule.** This course is a **simulation only**. Nothing in it is live. **Never touch real live parts**, at school, at home or anywhere else. Real work is done only by a qualified technician or under their supervision. If you see a damaged cable, smell burning or see sparks, move away and tell an adult.

*Outcomes: T1-03 – T1-08. Lab: `pv`, `dcCable`, `mc4`, `clamps`, `galvanized`, `meccano`. Checks: `pv-1`, `pv-2`, `pv-3`, `dcCable-1`, `mc4-1`, `mc4-2`, `clamps-1`, `galvanized-1`, `meccano-2`. Scenarios: none.*

**1. Read the module label.** Open the PV module card (`pv`) and copy the example values.

| On the label | Name | Value on the card |
|---|---|---|
| Voc | open-circuit voltage | ........ V |
| Isc | short-circuit current | ........ A |
| Vmp | maximum power voltage | ........ V |
| Imp | maximum power current | ........ A |
| Pmax | power | ........ W |

**2. Check the power.** Vmp × Imp = ........ × ........ ≈ ........ W. Does it match Pmax? **Yes / No**

**3. Complete the sentence.** When modules are connected in series, their Voc values ................... . So we use Voc (after correcting it for the cold) to work out the ................... number of modules in a string.

**4. Hot and cold.** Circle the right word.

a. In the cold, a module's Voc **rises / falls**.

b. In the heat, a module's power **rises / falls**.

c. On a roof in an Iraqi summer the cells heat up to about ........ °C, so the real power drops by about ........ %.

**5. Looking at cells.** Monocrystalline cells are ..................... ; polycrystalline cells are ..................... .

**6. Solar DC cable** (`dcCable`).

a. Its outer sheath resists ..................... rays, ozone and water for many years on the roof.

b. What happens to the insulation of an ordinary cable left in the sun? ................................................

c. Colours: positive = ..................... , negative = ..................... .

d. Some PV cables are all black. How is polarity found then, and by whom? ................................................

**7. PV connector** (`mc4`). Give two rules, and the reason for each.

| Rule | Reason |
|---|---|
| The two halves come from ................................ | ................................................ |
| It is crimped with ................................ | ................................................ |

**8. Mounting.** Match each part to its job (draw a line).

| Part | | Job |
|---|---|---|
| Mid clamp | | Holds the last module in the row |
| End clamp | | Protected from rust by a zinc layer |
| Hot-dip galvanized steel | | Rusts quickly if it is not galvanized |
| Slotted angle | | Holds two neighbouring modules together |

**9. Class talk.** Why does Voc matter on the coldest morning of the year?

........................................................................................................

---

## Worksheet 3. Storing energy and converting it

> Learner number (1–60): **______**  Session **3** of 6  Date: **___/___/______**
> Do not write your name anywhere on this sheet.

> **Safety rule.** This course is a **simulation only**. Nothing in it is live. **Never touch real live parts**, at school, at home or anywhere else. A battery can deliver a very large current into a short circuit, even when the system is "off". Real work is done only by a qualified technician or under their supervision. If you see a damaged cable, smell burning or see sparks, move away and tell an adult.

*Outcomes: T1-09 – T1-15. Lab: `lfp`, `bms`, `tubular`, `hybrid`, `hybrid2`, `offgrid`, `ongrid`, `vfd`; explainer `hybrid-flow`. Checks: `lfp-1`, `lfp-2`, `bms-1`, `bms-2`, `bms-4`, `tubular-1`, `tubular-2`, `offgrid-1`, `offgrid-2`, `ongrid-1`, `vfd-3`, `hybrid-2`, `hybrid2-2`. Scenario link: `s1` (worksheet 5).*

### Part A. Batteries

**1. The lithium battery card** (`lfp`). Fill in.

a. Nominal voltage ........ V = 16 cells × ........ V (we call it a "48 V" battery).

b. Capacity ........ Ah. Energy = voltage × capacity = ........ × ........ = ........ Wh.

c. The highest continuous charge and discharge current the BMS allows: ........ A.

**2. Two limits.** In our example the BMS limit is 100 A and the inverter's discharge limit is set to 90 A.

a. Which one acts **first**? ................................................

b. The BMS is called the ................................ line of protection.

c. If the BMS keeps tripping, what does that tell us about the inverter settings? ................................................

**3. Cold weather.** We charge the lithium battery only between ........ °C and ........ °C. On a winter morning below zero, what do we do? ................................................

**4. Tubular battery** (`tubular`).

a. How many 12 V batteries in series make 48 V? ........ × 12 V = 48 V

b. Safe depth of discharge in our example: ........ %. What happens if we discharge it deeper? ................................................

**5. Never bypass the BMS.** A friend says: "The BMS keeps cutting off; let's connect the cells straight to the inverter." What do you answer, and who should be called?

........................................................................................................

### Part B. Inverters

**6. What does each inverter do?** Use the cards. Write a short answer in each box.

| Situation | Inverter | What it does |
|---|---|---|
| The public grid goes down at noon, sun shining | Grid-tied (`ongrid`) | ................................................ |
| Battery full, PV producing more than the loads use | Off-grid (`offgrid`) | ................................................ |
| Sun has set, battery low, a generator is connected | Off-grid (`offgrid`) | ................................................ |
| A cloud passes, sunlight gets weaker | Solar pump inverter (`vfd`) | ................................................ |

**7. Rated power** (`hybrid`). The rated power on the card is ........ kW. With the grid down, what happens if the loads go above it? First ...................................... , then ...................................... .

**8. Where to install it** (`hybrid2`, row "Cooling"; `hybrid`, row "Temperature"). Tick the **good** places.

- [ ] In direct sun
- [ ] In a well-ventilated room
- [ ] Inside a closed cupboard
- [ ] On a shaded wall with space around it

Above about ........ °C the inverter reduces its power to protect itself.

**9. Exit question.** "The grid goes down at noon. What does each inverter do?" Answer for the grid-tied inverter and for the hybrid inverter.

........................................................................................................

---

## Worksheet 4. Protection and switching

> Learner number (1–60): **______**  Session **4** of 6  Date: **___/___/______**
> Do not write your name anywhere on this sheet.

> **Safety rule.** This course is a **simulation only**. Nothing in it is live. **Never touch real live parts**, and never open a fuse holder, a breaker or a distribution board. Real work is done only by a qualified technician or under their supervision. If you see a damaged cable, smell burning or see sparks, move away and tell an adult.

*Outcomes: T1-16 – T1-21. Lab: `dcBreaker`, `spd`, `acBreaker`, `acCable`, `ats`, `changeover`, `fuseHolder`; explainer `ats-transfer`. Checks: `dcBreaker-1`, `spd-1`, `spd-2`, `acBreaker-1`, `acBreaker-3`, `acCable-1`, `acCable-2`, `acCable-3`, `ats-1`, `changeover-1`, `fuseHolder-2`. Scenarios: none.*

**1. DC breaker** (`dcBreaker`, row "Rated voltage").

a. The rated voltage on the card is ........ V DC. It must be **higher / lower** than the string Voc on the coldest day.

b. Alternating current passes through zero ........ times a second, so the arc goes out by itself. Direct current ................................ pass through zero, so the arc ................................ and the breaker can burn.

c. So, on a DC circuit we use only a ................ breaker, never an ................ breaker.

**2. Surge protective device, SPD** (`spd`).

a. Indicator green means ................................ . Indicator red means ................................ .

b. Does a red indicator turn green again by itself? **Yes / No**. Who replaces the device? ................................

c. The SPD is fitted on the PV cables **before / after** the inverter input, so it diverts the surge to ................ before it reaches the inverter.

**3. AC breaker and RCD** (`acBreaker`).

a. An AC breaker protects the ................................ first.

b. Which device protects a **person** if current leaks through their body to earth? ................................ , sensitivity ........ mA.

**4. AC cable colours (IEC)** (`acCable`). Fill in the colour.

| Conductor | Colour |
|---|---|
| Line (single-phase) | .................... |
| Neutral | .................... |
| Protective earth | .................... |
| Three phases L1, L2, L3 | .................... , .................... , .................... |

In older buildings the colours may be different. So before work, a technician never relies on colour alone, but ................................ .

**5. Two sources, never together** (`ats`, `changeover`; open the `ats-transfer` explainer).

a. An automatic transfer switch (ATS) moves the loads automatically between the ................ source and the ................ source, such as the national grid and a generator.

b. After the main source comes back, the ATS waits the ................................ (........ s on the card) before moving the loads back.

c. The changeover switch has three positions: N = ................ , O = ................ , R = ................ . Why must the handle pass through O?

........................................................................................................

**6. Fuse holder** (`fuseHolder`).

a. A gPV fuse protects a PV string from ................................................ .

b. We never open the fuse holder while current is flowing. What do we open first? ................................ Why? ................................

**7. Class talk.** Write the device next to its job.

| Job | Device |
|---|---|
| Protects the cable | .................... |
| Protects the person from leakage current | .................... |
| Protects the inverter from a voltage surge | .................... |

---

## Worksheet 5. Measuring, and the first two cases

> Learner number (1–60): **______**  Session **5** of 6  Date: **___/___/______**
> Do not write your name anywhere on this sheet.

> **Safety rule.** This course is a **simulation only**. Nothing in it is live. **Never touch real live parts**. Real measurements are taken by a qualified technician, or by a trainee under their supervision, after the power is isolated. On a real system we do not restart the inverter again and again before we know the cause. If you see a damaged cable, smell burning or see sparks, move away and tell an adult.

*Outcomes: T1-22 – T1-27. Lab: `multimeter`, `clampMeter`, `megger`, `powerAnalyzer`, `tools`. Checks: `clampMeter-1`, `megger-1`, `multimeter-1`, `tools-1`. Scenarios: `s1`, `s2`.*

### Part A. Meters and tools

**1. Clamp meter** (`clampMeter`, row "How to measure"). We put **one / two** conductor(s) inside the jaw. Explain what the reading would be with positive and negative inside together, and why.

........................................................................................................

**2. Insulation resistance tester** (`megger`). Number the steps in order (1–4).

| Order | Step |
|---|---|
| [ ] | Run the test; nobody touches the terminals |
| [ ] | Disconnect the cable at both ends from the inverter, the equipment and any source, and disconnect the SPDs |
| [ ] | Wait until the tester discharges the cable, then touch the terminals |
| [ ] | Prove with a meter that the cable is dead |

A **high / low** result means leakage in the insulation. The lowest acceptable value is usually ........ MΩ.

**3. Multimeter** (`multimeter`). Before a PV string is connected to the inverter, the technician measures the string ................ and its ................ . A continuity check (beeper) is done only while the cable is ................................ .

**4. Hand tools** (`tools`).

a. A loose bolt in a distribution board ................................ as current flows. Which tool tightens it to the maker's torque? ................................

b. True or false: "An insulated screwdriver makes it safe to work on a live circuit." **T / F**

### Part B. Scenario 1: battery discharge limit (`s1`)

*Context on the screen: night, no grid, no PV. A 6 kW inverter, a 51.2 V battery with a BMS limit of 100 A.*

**5. Try the three steps Soly gives you, and record what you see.**

| Try | Discharge limit (setting) | Load | Battery current on the screen | Fault code |
|---|---|---|---|---|
| 1 | leave as it starts (........ A) | raise step by step until a fault appears: ........ kW | ........ A | ........ |
| 2 | 100 A or more | 6 kW | ........ A | ........ |
| 3 | 90 A | 7.5 kW or more | ........ A | ........ |

**6. Which protection acted first?** For each code, write the letter.

- A = the inverter's overload protection (load above 6 kW)
- B = the battery's own internal protection, the BMS (battery current above 100 A)
- C = the discharge limit set in the inverter (current above the setting)

F01 → ........  F02 → ........  B01 → ........

**7.** Which of the three codes shows the **right** setting doing its job? ........ Why?

........................................................................................................

### Part C. Scenario 2: PV power limit (`s2`)

*Context on the screen: a 12 kW inverter, a 10 kWp array, noon in an Iraqi summer.*

**8. Record.**

| Irradiance | Max PV power (setting) | PV power available | Actually drawn | Lost |
|---|---|---|---|---|
| as it starts (........ W/m²) | as it starts (........ kW) | ........ kW | ........ kW | ........ kW |
| 1000 W/m² | 6 kW | ........ kW | ........ kW | ........ kW |
| 1000 W/m² | 10 kW | ........ kW | ........ kW | ........ kW |

**9.** Why does the array give only about 80% of its 10 kWp at noon in summer? ................................................

**10.** What is the cause of the lost energy, and what is the fix?

........................................................................................................

---

## Worksheet 6. More cases, and looking back

> Learner number (1–60): **______**  Session **6** of 6  Date: **___/___/______**
> Do not write your name anywhere on this sheet.

> **Safety rule.** This course is a **simulation only**. Nothing in it is live. **Never touch real live parts**, and do not try any of this at home. Real work is done only by a qualified technician or under their supervision. If you see a damaged cable, smell burning or see sparks, move away and tell an adult.

*Outcomes: T1-26, T1-28, T1-29. Lab: scenarios `s3`, `s4`, `s5`, then a second attempt at `s1`. Hand this sheet in or put it away **before** the post-test.*

### Part A. Scenario 3: bypass overload (`s3`)

*Context on the screen: a 6 kW inverter, max grid current 50 A, its charger gives the battery at most 80 A, BMS limit 100 A, 230 V grid.*

**1. Raise the battery charge current from the grid step by step and record.**

| Charge setting | Load current | Charge current (grid side) | Total | Message or fault code |
|---|---|---|---|---|
| as it starts (........ A) | ........ A | ........ A | ........ A | ........ |
| ........ A (first fault) | ........ A | ........ A | ........ A | ........ |

**2. Complete.** The grid input carries the ................................ and the ................................ together. When the total goes above ........ A, the inverter shows ........ .

**3.** Give two ways to fix it. ................................................ / ................................................

**4.** The charger gives no more than ........ A however high we set it. We always set the charge limit **below / above** the battery's BMS limit (........ A).

### Part B. Scenarios 4 and 5: frequency and voltage protection (`s4`, `s5`)

**5. Frequency** (`s4`, normal 50 Hz). Set each value and record.

| Frequency | Level | Trip time |
|---|---|---|
| 50 Hz | ........ | ........ |
| 48 Hz | ........ | ........ s |
| 47 Hz | ........ | ........ s |

**6. Voltage** (`s5`, normal 230 V). Set each value and record.

| Voltage | Level | Trip time |
|---|---|---|
| 230 V | ........ | ........ |
| just above 253 V | ........ | ........ s |
| above 265 V | ........ | ........ s |

**7. Complete the rule.** The further the frequency or voltage goes out of range, the **faster / slower** the inverter trips. If it comes back into range **before** the delay time ends, ................................ .

**8.** When the hybrid inverter trips on frequency or voltage, what does it do for the house? ................................................

### Part C. Second attempt at scenario 1 (`s1`)

**9.** Did you choose the right protection on the first try this time? **Yes / No**. Which code was the hardest for you, and why?

........................................................................................................

### Part D. Looking back at safety

**10.** Write the four steps of safe isolation again, in order.

1. .................................... 2. .................................... 3. .................................... 4. ....................................

**11.** One safety message you will tell your family:

........................................................................................................
