# Tier 1 worksheets: answers for trainers

**Status:** drafted 14/12/2026 (unreviewed). English reference copy of [tier1-answers.ar.md](tier1-answers.ar.md). Answers to [tier1-worksheets.en.md](tier1-worksheets.en.md). **For teachers and trainers only: do not hand out to learners.** Licence: CC BY 4.0 ([../../LICENSE.md](../../LICENSE.md)). To be reviewed by a qualified electrical engineer and a partner-school teacher before use.

## How to use these sheets

- **Source of every answer.** Each answer names where it comes from: the item id and card row in `packages/lab/src/content/{ar,en}/items.ts`, the check id in `checks.ts`, or the scenario id in `scenarios.ts`. Scenario readings come from the lab's simulation (`packages/lab/src/sim`) with the starting values set in `packages/lab/src/data/scenarios.ts`; they are shown here rounded, as the console shows them. If a lab update changes a number, the lab is right and this sheet must be corrected.
- **All numbers are training examples**, as on the lab cards. Real work uses the equipment datasheet and the current edition of the standards.
- **Not a mark.** Worksheets are practice. They are not school marks and are not entered in the lab. Learners write only their learner number (1–60); collect any sheet that shows a name and replace it with a clean copy.
- **Order with the form.** Hand out worksheet 1 after the pre-test. Collect or put away all worksheets before the post-test. The worksheets teach the card rows behind the 8 form questions but do not copy them; do not turn them into a copy of the form.
- **Accept own words.** For "explain" questions, accept any answer that holds the key idea in **bold**.
- **Safety.** Read the worksheet's safety box aloud at the start of each session. If a learner's answer suggests they would touch live parts or try something at home, correct it in front of the class (without naming the learner) and repeat safety messages 2, 4 and 6 of the syllabus.

---

## Worksheet 1. Safety and the lab (T1-01, T1-02)

| Q | Answer | Source |
|---|---|---|
| 1 | Boxes from top to bottom: **3** wait for the capacitors, **1** isolate every source, **4** prove zero with a meter, **2** lock off and tag. So: isolate → lock off and tag → wait → prove dead | `scenarioWords.safeWork` |
| 2 | The **PV array**, the **battery**, the **grid or generator** | `scenarioWords.safeWork` |
| 3 | A **qualified technician**, or someone working **under their supervision** | `scenarioWords.safeWork`; syllabus safety message 4 |
| 4a | On the **left side** | `hybrid2`, row "PV switch" |
| 4b | It isolates the **PV (DC) power from the inverter** | `hybrid2`, row "PV switch" |
| 4c | **Yes.** The PV cables before the switch stay live as long as the sun is shining | `hybrid2`, row "PV switch"; check `hybrid2-1` |
| 5 | a **F** (simulation only); b **T**; c **F** (a battery can deliver a very large current into a short circuit); d **F** (we never disconnect PV connectors while current is flowing); e **T**; f **T** | Syllabus safety messages 1–3, 6, 7; `hybrid2`, row "PV connectors"; `dcCable`, rows "Battery cable" / "Why is it thicker?" |
| 6 | **The modules make voltage whenever light falls on them; the switch only isolates the inverter side**, so the cables between the modules and the switch stay live | `hybrid2`, row "PV switch"; check `hybrid2-1` |

---

## Worksheet 2. Solar power (T1-03 – T1-08)

| Q | Answer | Source |
|---|---|---|
| 1 | Voc **49.9 V**; Isc **13.98 A**; Vmp **41.9 V**; Imp **13.13 A**; Pmax **550 W** | `pv`, rows "Voc" to "Power Pmax" |
| 2 | 41.9 × 13.13 ≈ **550 W**. **Yes** | `pv`, row "Imp maximum power current" |
| 3 | "…their Voc values **add up**… the **maximum** number of modules in a string" | `pv`, row "Voc open-circuit voltage"; check `pv-1` (form Q3: teach the row, do not read out the form question) |
| 4a | **rises** | `pv`, rows "Voc", "Temperature coefficient"; check `pv-2` |
| 4b | **falls** | `pv`, row "Temperature coefficient" |
| 4c | About **70 °C**; power drops about **15–20 %** | `pv`, row "Power Pmax" |
| 5 | Mono: **uniform black**; poly: **speckled blue** | `pv`, row "Cell type"; check `pv-3` |
| 6a | **Ultraviolet (UV)** | `dcCable`, row "Sun resistance"; check `dcCable-1` (form Q6) |
| 6b | It **cracks** | `dcCable`, row "Sun resistance" |
| 6c | Positive **red**, negative **black** | `dcCable`, row "Colours" |
| 6d | A **qualified technician checks polarity with a meter** before connecting | `dcCable`, row "Colours" |
| 7 | Same **maker and type**, because mixing makers **can cause overheating or fire**. Crimped with **the special tool for its size**, not ordinary pliers, because **a poor crimp heats up** | `mc4`, rows "Compatibility", "Cable cross-section"; checks `mc4-1`, `mc4-2` |
| 8 | Mid clamp → holds two neighbouring modules; end clamp → holds the last module in the row; hot-dip galvanized steel → zinc layer against rust; slotted angle → rusts quickly if not galvanized | `clamps` rows 1–2; `galvanized` row "Treatment"; `meccano` row "Rust"; checks `clamps-1`, `galvanized-1`, `meccano-2` |
| 9 | **Voc rises in the cold, and the Voc values in a string add up**, so on the coldest morning the string voltage is highest and must not exceed the max voltage the inverter accepts | `pv`, row "Voc"; `hybrid`, row "Max PV voltage" |

---

## Worksheet 3. Storage and inverters (T1-09 – T1-15)

| Q | Answer | Source |
|---|---|---|
| 1a | **51.2 V** = 16 × **3.2 V** | `lfp`, row "Nominal voltage" |
| 1b | **200 Ah**; 51.2 × 200 = **10240 Wh** (10.24 kWh) | `lfp`, rows "Capacity", "Energy" |
| 1c | **100 A** | `lfp`, row "Charge and discharge current" |
| 2a | The **inverter's discharge limit (90 A)** acts first | `bms`, row "Last line of protection"; check `bms-1` |
| 2b | **last** | `bms`, row "Last line of protection" |
| 2c | **The inverter settings are wrong** | `bms`, row "Last line of protection" |
| 3 | **0** and **55 °C**. **Wait until the battery warms above 0 °C** before charging (the BMS blocks charging below 0 °C) | `lfp`, row "Charging temperature"; `bms`, row "Temperature limits"; checks `lfp-2`, `bms-2` |
| 4a | **4** × 12 V = 48 V | `tubular`, row "Voltage"; check `tubular-1` |
| 4b | **50 %**. Deeper discharge **shortens its life quickly** | `tubular`, row "Depth of discharge"; check `tubular-2` |
| 5 | **Refuse**: a trainee never bypasses the BMS, because it protects the cells from damage and fire. Repeated tripping means a fault: **call a specialist technician** | `bms`, row "Safety"; check `bms-4` |
| 6 | Grid-tied: **stops (within two seconds at most) until the grid comes back** (anti-islanding). Off-grid, battery full: **cuts back the PV output** (it exports nothing). Off-grid, generator: **takes power from the generator, charges the battery and passes power to the loads**. Pump inverter: **lowers the frequency, the pump turns slower** | `ongrid` row "Islanding protection"; `offgrid` rows "Export", "AC input"; `vfd` row "Function"; checks `ongrid-1`, `offgrid-2`, `offgrid-1`, `vfd-3` |
| 7 | **6 kW**. First **an overload alarm**, then **it trips** a few seconds later (the bigger the load, the faster) | `hybrid`, row "Rated power"; check `hybrid-2` (form Q1: teach the row only) |
| 8 | Good: **well-ventilated room** and **shaded wall with space around it**. Not: direct sun, closed cupboard. About **45 °C** | `hybrid2`, row "Cooling"; `hybrid`, row "Temperature"; check `hybrid2-2` |
| 9 | Grid-tied: **stops**, so the house gets no power from it during the outage. Hybrid: **runs the loads from the battery and the PV array**, up to its rated power (6 kW) | `ongrid` row "Islanding protection"; `hybrid` rows "Type", "Rated power"; explainer `hybrid-flow` |

---

## Worksheet 4. Protection and switching (T1-16 – T1-21)

| Q | Answer | Source |
|---|---|---|
| 1a | **1000 V DC**; **higher** | `dcBreaker`, row "Rated voltage"; check `dcBreaker-1` (form Q4: teach the row only) |
| 1b | **a hundred** times; direct current **never passes** through zero; the arc **stays** | `dcBreaker`, row "Rated voltage" |
| 1c | **DC** breaker; never an **AC** breaker | `dcBreaker`, row "Rated voltage" |
| 2a | Green: **ready**. Red: **it has absorbed a large surge and is used up** | `spd`, row "Indicator"; check `spd-1` (form Q5) |
| 2b | **No**. **A specialist technician** replaces it (or its cartridge), only after opening the PV switch and the breaker | `spd`, row "Indicator" |
| 2c | **Before**; to **earth** | `spd`, row "Location"; check `spd-2` |
| 3a | The **cable** | `acBreaker`, row "Rated current"; check `acBreaker-1` |
| 3b | A **residual current device (RCD)**, **30 mA** | `acBreaker`, row "Earth leakage protection"; check `acBreaker-3` |
| 4 | Line **brown**; neutral **blue**; protective earth **green-yellow**; three phases **brown, black, grey**. "…but **checks with a meter**" | `acCable`, rows "Colours", "Three-phase"; checks `acCable-1`, `acCable-2`, `acCable-3` |
| 5a | The **main** source and the **backup** source | `ats`, row "Function"; check `ats-1` |
| 5b | The **return delay**, **10 s** | `ats`, row "Return delay" |
| 5c | N = **main source**; O = **fully off**; R = **backup source**. Passing through O means **the two sources can never be connected together** | `changeover`, row "Positions"; check `changeover-1`; explainer `ats-transfer` |
| 6a | **Current flowing back into it from other strings** | `fuseHolder`, row "Fuse"; check `fuseHolder-2` |
| 6b | **The breaker or the PV switch**, because opening the fuse holder under load **draws a dangerous DC arc** | `fuseHolder`, row "Warning" |
| 7 | Cable → **AC breaker**; person → **RCD (30 mA)**; inverter from a surge → **SPD** | `acBreaker` rows "Rated current", "Earth leakage protection"; `spd` row "Location" |

**Gap to mention if asked:** the SPD only works with good earthing (`spd`, row "Earthing"), but the lab has no earthing item yet (syllabus section 8).

---

## Worksheet 5. Measuring, `s1` and `s2` (T1-22 – T1-27)

| Q | Answer | Source |
|---|---|---|
| 1 | **One** conductor. With both inside, the reading is **close to zero**, because **the current goes out in one conductor and comes back in the other by the same amount, so they cancel out** | `clampMeter`, row "How to measure"; check `clampMeter-1` (form Q7: teach the row only) |
| 2 | Boxes from top to bottom: **3** run the test; **1** disconnect at both ends and disconnect the SPDs; **4** wait for the discharge; **2** prove dead. A **low** result means leakage; usually **1 MΩ** | `megger`, rows "Warning", "During the test", "After the test", "Result"; check `megger-1` (form Q8) |
| 3 | The string **Voc** (voltage) and its **polarity**. Continuity only while the cable is **isolated from power** | `multimeter`, rows "DC voltage", "Continuity"; check `multimeter-1` |
| 4a | **Heats up**; a **torque wrench** | `tools`, row "Torque wrench"; check `tools-1` |
| 4b | **F.** It is only an extra layer of protection; we isolate the power first and prove with a meter that there is no voltage | `tools`, row "Insulated screwdrivers" |

### `s1` battery discharge limit (T1-26)

Starting values in the lab: discharge limit **80 A**, load **3 kW**. Readings are approximate, as on the console.

| Try | Setting / load | Battery current | Code | Protection that acted first |
|---|---|---|---|---|
| 1 | 80 A; fault from about **4 kW** | a little above **80 A** (about 81–82 A) | **F01** Discharge limit exceeded | **C** the inverter's discharge limit |
| 2 | 100 A or more; 6 kW | about **123–125 A** (the scenario text says about 125 A) | **B01** BMS trip: discharge overcurrent | **B** the BMS |
| 3 | 90 A; 7.5 kW | about **155 A** | **F02** Inverter overload | **A** the inverter's overload protection |

- Q6: F01 → **C**; F02 → **A**; B01 → **B**. (`s1` why-options; answers 2, 0, 1 in `scenarios.ts`.)
- Q7: **F01.** The inverter stopped discharging **before the current reached the BMS limit**, which is the right behaviour: the inverter acts first and the BMS stays the last line of protection. The fix is to reduce the loads, or keep the limit **below 100 A** (for example 90 A). (`s1` why-tip; `bms` row "Last line of protection".)
- Why F02 and not F01 in try 3: at 7.5 kW the current is also above 90 A, but the load is far above 6 kW, so the overload protection trips first. More than one condition can be true at once; **the code on the screen shows which protection acted first**.
- In this lab the BMS is set to act fastest (about one second); real devices differ by model (`s1` B01 tip).

### `s2` PV power limit (T1-27)

Starting values in the lab: setting **6 kW**, irradiance **850 W/m²**.

| Irradiance | Setting | Available | Drawn | Lost |
|---|---|---|---|---|
| 850 W/m² | 6 kW | **6.8 kW** | **6.0 kW** | **0.8 kW** |
| 1000 W/m² | 6 kW | **8.0 kW** | **6.0 kW** | **2.0 kW** |
| 1000 W/m² | 10 kW | **8.0 kW** | **8.0 kW** | **0 kW** |

- Q9: power is rated at STC (1000 W/m² and **25 °C cell temperature, not air temperature**); in summer **the cells are much hotter**, so the array gives about 80 % (`s2` context; `pv` row "Power Pmax").
- Q10: cause: **the max PV power setting is lower than what the array gives now** (`s2` why-option 2). Fix: **raise the setting to match the design (10 kW)** (`s2` why-tip). Accept: the screen shows the notice "PV power clipping"; it is not a trip.

---

## Worksheet 6. `s3`, `s4`, `s5`, second try at `s1` (T1-26, T1-28, T1-29)

### `s3` bypass overload (T1-28)

Starting values in the lab: charge setting **40 A**, house load **35 A**. Readings approximate.

| Charge setting | Load | Charge (grid side) | Total | Message |
|---|---|---|---|---|
| 40 A | 35 A | about **9.7 A** | about **44.7 A** | none |
| about **65 A** (first fault, in 5 A steps) | 35 A | about **15.8 A** | about **50.8 A** | **F03** Bypass overload |

- Why the grid-side charge current is smaller than the setting: the setting is the DC current into the 51.2 V battery; on the 230 V grid side the same power needs a smaller current (the same idea as `dcCable`, row "Why is it thicker?"). Tier 1 learners only need to read the screen; no calculation is expected.
- Q2: the **house load** and the **battery charge current**; above **50 A**; **F03** (`s3` why-tip).
- Q3: **lower the grid charge current**, or **charge at times of low load** (`s3` why-tip).
- Q4: **80 A**; **below**; **100 A** (`s3` faults `chgLimit`, `bmsSetting`). If a learner lowers the house load and raises the setting above 80 A, the notice "Charging limited to 80A" appears; at 100 A or more, "Charge setting above the BMS limit". Both are notices, not trips.

### `s4` frequency, `s5` voltage (T1-29)

| `s4` frequency | Level | Trip time |
|---|---|---|
| 50 Hz | Normal | no trip |
| 48 Hz | Level 1 (< 49 or > 51) | **2 s** |
| 47 Hz | Level 2 (< 47.5 or > 52) | **0.5 s** |
| (extra: below 46 or above 53 Hz) | Level 3 | 0.1 s |

| `s5` voltage | Level | Trip time |
|---|---|---|
| 230 V | Normal | no trip |
| just above 253 V | Level 1 (< 195 or > 253) | **2 s** |
| above 265 V | Level 2 (< 180 or > 265) | **0.2 s** |

- Q7: **faster**; "…**there is no trip**" (`s4` why-tip; `s4`/`s5` why-options "stayed out of range longer than the delay time").
- Q8: it **disconnects the grid or generator input and keeps supplying the house from the battery**, then reconnects after the frequency or voltage has been stable for a while (`s4`, `s5` why-tips).
- These limits are lab examples for a grid input; a generator input is usually set to wider limits (`s4` context). The real limits come from the grid code [TO VERIFY] (outcome-map T1-29).

### Second try at `s1`, and safety

- Q9: open answer. Use it to see which code confused the class; go back to the `s1` table above. The lab records first-try success and hints (syllabus section 6); the worksheet answer is not recorded.
- Q10: **isolate every source → lock off and tag → wait for the capacitors to discharge → prove dead with a meter** (`scenarioWords.safeWork`).
- Q11: open answer. Accept any of the syllabus safety messages 1–7, for example: "never touch live parts", "PV cables stay live while the sun shines", "do not open an inverter, battery or distribution board at home", "if you see sparks, move away and tell an adult".
