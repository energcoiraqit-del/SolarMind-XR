# Tier 2 worksheets: answers for trainers

**Status:** drafted 14/12/2026 (unreviewed). English reference copy of [tier2-answers.ar.md](tier2-answers.ar.md). Answers to [tier2-worksheets.en.md](tier2-worksheets.en.md), following the worked answers of [../tier2-college.en.md](../tier2-college.en.md) section 6. **For trainers only: do not hand out to learners.** Licence: CC BY 4.0 ([../../LICENSE.md](../../LICENSE.md)). To be reviewed by a qualified electrical engineer and a partner-site trainer before use.

## How to use these sheets

- **Source of every answer.** Each answer names where it comes from: the item id and card row in `packages/lab/src/content/{ar,en}/items.ts`, the check id in `checks.ts`, the scenario id in `scenarios.ts`, or the syllabus design exercise (D1–D5). Scenario readings come from the lab's simulation (`packages/lab/src/sim/index.ts`, ratings and delays in `sim/system.ts`) with the starting values in `packages/lab/src/data/scenarios.ts`; they are shown here rounded, as the console shows them. If a lab update changes a number, the lab is right and this sheet must be corrected.
- **All numbers are training examples**, as on the lab cards. Real work uses the equipment datasheet, the site's climate data and the current edition of the standards.
- **Assumptions.** Where a worksheet needs a value the lab does not give, it is stated on the sheet and repeated here under "Assumptions". Do not present an assumption as a property of real equipment.
- **Marking the design exercises.** D1–D5 are marked on paper: **correct** (right method and right conclusion), **partly correct** (right method with a slip in arithmetic or one missing check, or right conclusion without the reason), **not yet** (wrong method, or a conclusion that would be unsafe). An answer that would be unsafe on a real system (for example a string above 550 V cold, an AC device on the DC side, a discharge setting at or above the BMS limit) is **not yet**, however neat the arithmetic. Mastery needs at least 4 of 5 **correct** (syllabus section 7). Marks are not entered in the lab or the statistics.
- **Accept own words and own rounding.** For "explain" questions, accept any answer that holds the key idea in **bold**. Accept arithmetic within about ±2 % of the figures below.
- **Only learner numbers.** Learners write only their learner number (1–60). Collect any sheet that shows a name and replace it with a clean copy.
- **Order with the form.** Hand out worksheet 1 after the pre-test. Collect or put away all worksheets before the post-test. Do not turn the worksheets into a copy of the 8-question form.
- **Safety.** Read the worksheet's safety box aloud at the start of each session. If an answer suggests a learner would build or touch a real system on the strength of the course, correct it in front of the group (without naming the learner) and repeat tier 2 safety messages 1 and 2 (syllabus section 3).

---

## Worksheet 1. Inverter families (T2-15)

| Q | Answer | Source |
|---|---|---|
| 1 | Rated power: hybrid **6 kW**, off-grid **5 kW**, grid-tied **10 kW**, pump **7.5 kW** (example). Battery: hybrid **yes**, off-grid **yes**, grid-tied **no**, pump **no**. Export: hybrid **yes, if the grid operator allows** (else export limit or zero export), off-grid **no**, grid-tied **yes, if allowed**, pump **no**. Grid down: hybrid **yes** (battery and PV, up to 6 kW), off-grid **yes** (it does not need a grid), grid-tied **no** (anti-islanding), pump **yes, by day from the PV array** (no battery). Frequency: hybrid, off-grid, grid-tied **fixed 50 Hz**; pump **variable** | `hybrid` rows "Type", "Rated power"; `offgrid` rows "Type", "Export"; `ongrid` rows "Type", "Islanding protection"; `vfd` rows "Function", "Difference from a house inverter" |
| 2a | **Power flowing back into a generator damages it** | `hybrid`, row "Type" |
| 2b | It **sees the generator as a grid and sends PV power into it**; this damages the generator. Never run a grid-tied inverter on a generator | `ongrid`, row "With a generator" |
| 2c | An **export limit** or **"zero export"** | `hybrid`, row "Type" |
| 3a | **2 s** at most | `ongrid`, row "Islanding protection"; check `ongrid-1` |
| 3b | **Line workers**, from **voltage sent into grid lines they are working on** | same |
| 3c | **Anti-islanding stops the inverter when the grid goes down**, and it has no battery, so it gives no power during the outage | `ongrid` rows "Type", "Islanding protection" |
| 4 | 10000 / (1.732 × 400) ≈ **14.4 A**. **Yes** | `ongrid`, row "Rated power" |
| 5 | **Each tracker follows one string on its own**, so the east and west strings each work at their own maximum power point at different times of day | `ongrid`, row "Number of MPPT trackers"; check `ongrid-2` |
| 6a | **7.5 kW**; **1.3** to **1.5** | `vfd`, rows "Power (example)", "PV array size (example)" |
| 6b | 1.3 × 7.5 = **9.75 kWp**; 1.5 × 7.5 = **11.25 kWp** (card: "about 10–11 kWp"; check `vfd-2` uses 1.4 → 10.5 kWp) | `vfd`, row "PV array size (example)"; check `vfd-2` |
| 6c | 9750 / 550 ≈ 17.7 → about **18**; 11250 / 550 ≈ 20.5 → about **20** (accept 18–21). The string layout must then also suit the pump inverter's PV voltage range, 350–750 V DC on the card, and its max DC voltage, which is on the rating label but **not on the lab card**: do not invent it | `pv`, row "Power Pmax"; `vfd`, row "PV voltage (example)" |
| 6d | Any two: **heat**, **dust**, **morning and evening** (low sun); modules give less than their rating | `vfd`, row "PV array size (example)" |
| 6e | Low well: the **dry-run sensor**; full tank: the **float switch** | `vfd`, row "Protections"; check `vfd-1` |
| 7a | **6 kW**; **50 A** | `hybrid`, rows "Rated power", "Max grid current" |
| 7b | 230 × 50 ≈ **11.5 kW**. With the grid present, the loads **pass straight through from the grid (bypass)**, limited by the max grid current, not by the inverter's 6 kW rating. Note: the 50 A covers **loads and battery charging together** (worksheet 3, `s3`) | `hybrid`, rows "Rated power", "Max grid current" |
| 7c | Above about 45 °C **the inverter reduces its power (derating)**, so it may give less than 6 kW. Fix: **install it in a shaded, well-ventilated place** with space around it | `hybrid`, row "Temperature"; `hybrid2`, row "Cooling" |
| 8 | Clinic, no grid: **off-grid** (or hybrid run without a grid): runs from PV and battery, needs no grid. Farm well: **solar pump inverter**, no battery, speed follows the sun, array 1.3–1.5 × pump. House with unreliable grid: **hybrid**: battery backup in outages, grid and PV when present. School with stable grid, daytime loads, export allowed: **grid-tied** is acceptable (cheapest, no battery), but it gives **no power in outages**; a hybrid if backup is needed. Accept any choice with a correct reason | `hybrid`, `offgrid`, `ongrid`, `vfd` cards; explainer `hybrid-flow` |

---

## Worksheet 2. PV array, D1 and D2 (T2-01, T2-02, T2-03, T2-05)

### Part A

| Q | Answer | Source |
|---|---|---|
| 1 | Voc **49.9 V**; Vmp **41.9 V**; Isc **13.98 A**; Pmax **550 W**; coefficient **−0.35 %/°C**; max system voltage **1500 V DC**; max series fuse **25 A**; inverter max PV voltage **550 V**; MPPT **90–450 V**; PV inputs **2 × 32 A**; connector **1500 V DC / 30 A** | `pv`, `hybrid`, `mc4` cards |
| 2 | The **inverter's max PV voltage (550 V)**, because it is **far lower than the 1500 V of the module and connector** ("much lower in home inverters") | `pv`, row "Max system voltage"; `hybrid`, row "Max PV voltage" |

### D1 (T2-01, T2-02)

**Assumptions** (stated on the sheet; from syllabus section 6, D1): coldest cell −5 °C, summer cell 70 °C, the card's −0.35 %/°C applied to voltage. Real Voc coefficients are often smaller; site temperatures come from local climate data [TO VERIFY].

| Step | Answer |
|---|---|
| D1.1 | ΔT = **−30 °C**; change = **+10.5 %**; Voc(cold) = 49.9 × 1.105 ≈ **55.1 V** |
| D1.2 | 550 / 55.1 = 9.98 → **9 modules**. With 10: 10 × 55.14 ≈ **551 V**, above 550 V → **No** |
| D1.3 | Summer: ΔT = **+45 °C**, −15.75 % → Vmp ≈ **35.3 V**; × 9 ≈ **318 V**, **inside**. Winter: ΔT = **−30 °C**, +10.5 % → Vmp ≈ **46.3 V**; × 9 ≈ **417 V**, **inside** (10 modules would give about 463 V, outside the MPPT range as well) |
| D1.4 | 90 / 35.3 = 2.55 → **3 modules** |
| D1.5 | String Isc **13.98 A** < **32 A** per input → **Yes**. 2 × 9 × 550 W ≈ **9.9 kWp** |
| D1.6 | **Voc rises in the cold and adds up in series**, so the highest string voltage is on the coldest morning and must stay below the inverter's max; **Vmp falls in the heat**, so the lowest operating voltage is on the hottest afternoon and must stay above the MPPT minimum |

Sources: `pv` rows "Voc", "Vmp", "Isc", "Temperature coefficient"; `hybrid` rows "Max PV voltage", "MPPT range", "PV inputs"; checks `pv-1`, `pv-2`; `IEC-DC-01`; syllabus D1.

**Marking D1.** Correct: 9 modules maximum with the cold-Voc reason, both Vmp checks inside 90–450 V, 3 minimum, Isc check. Partly correct: one slip, for example rounding 9.98 **up** to 10 but noticing the 551 V check, or forgetting the Isc check. Not yet: using STC Voc (550 / 49.9 = 11 modules) or Vmp to set the maximum.

### D2 (T2-03, T2-05)

| Step | Answer | Source |
|---|---|---|
| D2.1 | 1.25 × 13.98 ≈ **17.5 A** | `pv`, row "Isc"; `dcBreaker`, row "Rated current In" |
| D2.2a | **No**: one string per input, there is **no parallel string to feed reverse current** into it | `fuseHolder`, row "When we need it"; `IEC-DC-04` |
| D2.2b | **Yes**: with 3 or more in parallel **the reverse current from the other strings can exceed what the module can carry** | `fuseHolder`, rows "When we need it", "Fuse"; check `fuseHolder-2` |
| D2.3 | 1.5 × 13.98 ≈ **21.0 A**; 2.4 × 13.98 ≈ **33.6 A** (check `pv-4` rounds it to 33.5 A); cap **25 A** → **25 A gPV**. **Two per string: one on positive and one on negative**, in a 1000 V DC holder | `pv`, row "Max series fuse rating"; `fuseHolder`, rows "Voltage", "Fuse"; check `pv-4` |
| D2.4 | Battery: 5000 / 51.2 ≈ **98 A**; PV: 5000 / 400 = **12.5 A**; about **8 times** (7.8). Card: battery **25–50 mm²**, PV **4–6 mm²**. **The same power at a low voltage needs a much higher current, and high current needs thicker copper so the cable does not heat up** | `dcCable`, rows "Cross-section", "Battery cable", "Why is it thicker?"; check `dcCable-3` |
| D2.5 | **Current, distance (run length), ambient temperature**, to limit **voltage drop and heating**. On a hot roof the **ambient temperature** matters most: the cable carries less current, so a bigger cross-section may be needed | `dcCable`, row "Cross-section"; check `dcCable-2`; `IEC-DC-05` |
| D2.6 | **30 A** > 17.5 A → **Yes**. **No**: both halves from **the same maker and type**; mixing can cause overheating or fire | `mc4`, rows "Rated current", "Compatibility"; check `mc4-2` |

**Gap to mention if asked:** the `dcCable` card names voltage drop but gives no method or limit; a voltage-drop limit is [TO VERIFY] (syllabus section 8). Do not mark learners on a voltage-drop figure.

**Marking D2.** Correct: 17.5 A cable current, fuses needed only from 3 strings in parallel, 25 A gPV with both the 1.5–2.4 × Isc range and the 25 A cap, the current comparison with the reason. Not yet: a fuse above 25 A, or "battery cable thicker because the voltage is higher".

---

## Worksheet 3. Storage, `s1`, `s3`, D3 (T2-06 – T2-09, T2-11)

### Part A. Charge settings (T2-08)

| Q | Answer | Source |
|---|---|---|
| 1a | 0.5 × 200 = **100 A**; BMS limit **100 A**; **below 100 A** (for example 90 A) | `lfp`, row "Charge and discharge current"; `bms`, row "Current limits"; `s3` fault `bmsSetting` tip ("at most about 0.5C") |
| 1b | **56.8 V**, **54 V**, **43.5 V**. Real values: **the battery maker's datasheet**, never exceeded | `lfp`, rows "Charge voltage", "Cut-off voltage" |
| 1c | **A little above**: **the inverter stops first and the BMS stays the last line of protection** | `lfp`, row "Cut-off voltage"; `bms`, row "Last line of protection" |
| 1d | **0** and **55 °C**. Below zero the BMS **blocks charging until the cells warm above 0 °C** | `lfp`, row "Charging temperature"; `bms`, row "Temperature limits"; checks `lfp-2`, `bms-2` |
| 1e | **Shaded, well-ventilated place** (high heat shortens its life); the BMS stops charging above about 55 °C. Accept "reduce the charge current in heat" (syllabus T2-08) | `lfp`, row "Charging temperature" |
| 2a | 200 / 10 = **20 A**; off-grid charges up to **80 A**; set **about 20 A** (battery type "tubular" chosen in the inverter, voltages from the maker) | `tubular`, row "Charge settings"; `offgrid`, row "Max charge current"; check `tubular-2` |
| 2b | **50 %**; 48 × 200 × 0.5 = **4.8 kWh** (assumption: nominal 48 V and the C10 capacity; a faster discharge gives less) | `tubular`, rows "Voltage", "Capacity", "Depth of discharge" |
| 2c | 10.24 × 0.9 ≈ **9.2 kWh**; about twice the tubular bank's usable energy | `lfp`, row "Energy" |
| 3 | **Information, not load current**: the charge and discharge limits and the state of charge, which the inverter follows. **The communication type** (CAN or RS485) must match on both, and the right battery type is chosen in the inverter | `bms`, row "Link to the inverter"; check `bms-3` |

### Part B. `s1` (T2-09)

Starting values: discharge limit **80 A**, load **3 kW**. Load steps 0.5 kW (0.5–8 kW); setting steps 5 A (20–135 A).

**Q4.** Calculation with 51.2 V × 0.94: 3 kW → **62 A**; 4.5 kW → **94 A**; 6 kW → **125 A**; 7.5 kW → **156 A**. Lab console: **61 A**, **92 A**, **123 A**, **155 A**. **The lab uses the battery terminal voltage under load** (about 53.2 V minus a small sag, `sim/index.ts` `battVoltageDischarging`), which is a little above the nominal 51.2 V, so the current is slightly lower. Both are fine for the design; the card and the scenario text round it to "about 125 A".

**Q5.** The lab picks the protection with the **shortest delay** (`sim/index.ts` `firstFault`). Training delays (`sim/system.ts` `DELAY`): BMS **1 s**; overload above 120 % of rating **1.5 s**; discharge-limit setting **3 s**; overload 100–120 % **10 s**. B01 is only possible when the setting is **at or above** the 100 A BMS limit.

| # | Setting | Load | Battery current | Code | Why |
|---|---|---|---|---|---|
| a | 80 A | 3 kW | ≈ 61 A | **none** | below the setting |
| b | 80 A | 4 kW | ≈ 82 A | **F01** | above the setting, setting below BMS |
| c | 90 A | 4 kW | ≈ 82 A | **none** | below 90 A |
| d | 90 A | 4.5 kW | ≈ 92 A | **F01** | above 90 A |
| e | 100 A | 5 kW | ≈ 102 A | **B01** | above 100 A and setting not below the BMS limit |
| f | 100 A | 6 kW | ≈ 123 A | **B01** | as e (the `lfp-1` lesson) |
| g | 90 A | 6.5 kW | ≈ 134 A | **F01** | load 108 % (overload delay 10 s), setting delay 3 s acts first |
| h | 90 A | 7.5 kW | ≈ 155 A | **F02** | load 125 % (> 120 %, delay 1.5 s) acts before the setting (3 s) |
| i | 135 A | 7 kW | ≈ 145 A | **B01** | setting above BMS limit; BMS (1 s) acts first |

**Q6.** "…when the setting is **at or above** the BMS limit (100 A)." "…the code shows **which protection acted first**" (`s1` options comment in `content/en/scenarios.ts`).

**Q7.** **The size of the overload sets its delay**: at 6.5 kW (108 %) the overload waits about 10 s, so the 3 s discharge limit acts first (F01); at 7.5 kW (125 %) the overload trips in 1.5 s, before the setting (F02). These delays are shortened training values; real devices differ by model (`sim/system.ts`). Accept "more overload trips faster" with the comparison of the two delays.

**Q8.** Any setting **below 100 A**, for example **90 A → about 4.3 kW** (90 × 51.2 × 0.94), or 95 A → about 4.6 kW. Also accept: lower settings with the matching load. The setting must also stay within the battery maker's recommended continuous current and the cable and fuse rating (`s1` why-tip).

### Part C. `s3` (T2-11)

Starting values: charge setting **40 A**, house load **35 A**. Charge steps 5 A (0–135 A); load steps 1 A (0–50 A). Formula: `sim/index.ts` `acChargeCurrent`.

| # | Setting | Load | V(charging) | Grid side | Total | Result |
|---|---|---|---|---|---|---|
| a | 40 A | 35 A | 52.4 V | ≈ **9.7 A** | ≈ **44.7 A** | **none** |
| b | 60 A | 35 A | 52.6 V | ≈ **14.6 A** | ≈ **49.6 A** | **none** (just under 50 A) |
| c | 80 A | 35 A | 52.8 V | ≈ **19.5 A** | ≈ **54.5 A** | **F03** Bypass overload |
| d | 85 A | 20 A | (charger gives 80 A: 52.8 V) | ≈ 19.5 A | ≈ 39.5 A | notice **"Charging limited to 80A"** |
| e | 100 A | 20 A | (80 A flows) | ≈ 19.5 A | ≈ 39.5 A | notice **"Charge setting above the BMS limit"** |

- Q10: **15 A** from the grid; largest charge current ≈ **61.6 A** (the syllabus rounds to 61 A); with 5 A steps the setting is **60 A**. In the lab, 65 A gives about 50.8 A → F03. Extra, if asked: with a 40 A load the largest charge is about 41 A; with a 30 A load the 80 A charger cap is reached first (total about 49.5 A).
- Q11: **The setting is the DC current into a 51–53 V battery; on the 230 V grid side the same power needs a much smaller current** (≈ 230 / 52, about 4.4 times smaller, divided again by 0.94 for losses). Same idea as `dcCable`, row "Why is it thicker?".
- Q12: d: **the charger gives no more than 80 A however high it is set**, so charging stays at 80 A (`s3` fault `chgLimit`). e: the 80 A charger stops the BMS from tripping now, but **if PV charging and grid charging add up the current can pass 100 A and the BMS disconnects the battery**; always set below the BMS limit, at most about 0.5C (`s3` fault `bmsSetting`). Both are notices, not trips. Accept: "e is a hidden fault waiting for a sunny day".

### D3 (T2-06, T2-07, T2-09)

| Step | Answer | Source |
|---|---|---|
| D3.1 | 51.2 × 200 = **10.24 kWh** | `lfp`, row "Energy"; check `lfp-1` |
| D3.2 | 6000 / (51.2 × 0.94) ≈ **125 A** (lab shows about 123 A; see worksheet 3 Q4) | `hybrid`, row "Battery charge/discharge current"; `s1` context |
| D3.3 | About **90 A**: **below the 100 A BMS limit so the inverter (F01) acts before the BMS (B01)**. **135 A is the inverter port rating, not the battery's limit** | `bms`, row "Last line of protection"; `hybrid`, row "Battery charge/discharge current"; check `bms-1` |
| D3.4 | 90 × 51.2 × 0.94 ≈ **4.3 kW** | syllabus D3 |
| D3.5a | **90 A, the inverter setting**, because the inverter will not draw more than it continuously. Also accept **100 A, the BMS limit** (the most the battery will deliver continuously) → 125 A, if the learner says why. This choice is an **assumption** the reviewing engineer must confirm | syllabus D3; `IEC-BAT-01` |
| D3.5b | 1.25 × 90 = **112.5 A** (or 1.25 × 100 = 125 A) | `IEC-BAT-01` |
| D3.5c | **Not above the cable ampacity** (from the cable datasheet [TO VERIFY]; the lab has no ampacity table) and **suits the battery maker's recommendation**; it must also be **DC-rated** with a breaking capacity for battery fault current (`dcBreaker`, rows "Instantaneous trip Ii", "Breaking capacity Icu") | syllabus D3; `IEC-BAT-01` |
| D3.5d | 1.25 × 135 ≈ **169 A**. **The device must match the highest setting anyone can enter, so settings should be locked or documented**, or the device sized for the port rating. Accept any answer linking the device rating to the setting | syllabus D3 |
| D3.6 | With 90 A, from 3 kW in 0.5 kW steps: first code at **4.5 kW**, **F01** (about 92 A). **Yes**: 4.3 kW lies between 4.0 and 4.5 kW | `s1`; `sim/index.ts` `evalS1` |

**Gap to mention if asked:** the lab has no battery-breaker task and no cable ampacity tables; D3.5 is paper only (syllabus section 8).

**Marking D3.** Correct: 10.24 kWh, about 125 A, a setting below 100 A with the "inverter before BMS" reason, the matching load, 1.25 × the chosen current with the cable-ampacity limit named. Not yet: a setting at or above 100 A, or a protective device below the continuous current.

---

## Worksheet 4. Protection, `s4`, `s5`, D4 (T2-04, T2-12, T2-13, T2-17 – T2-19)

### Part A. DC side (T2-04)

| Q | Answer | Source |
|---|---|---|
| 1a | **1000 V DC**; cold Voc ≈ **496 V** (9 × 55.1 V); **Yes** | `dcBreaker`, row "Rated voltage"; check `dcBreaker-1`; D1 |
| 1b | **20 A**. With Isc 13.98 A it serves **only as an isolator for maintenance**, because 20 A is above 1.25 × Isc (17.5 A) but the string protection range starts at 21 A; overcurrent protection comes from a **25 A gPV fuse** | `dcBreaker`, row "Rated current In"; `fuseHolder`, row "Fuse" |
| 1c | **200 A**. **A battery can give a large short-circuit current**, so it trips at once; **a PV string's short-circuit current is only close to Isc**, so it never reaches 200 A | `dcBreaker`, row "Instantaneous trip Ii" |
| 1d | **In series**, two poles for positive and two for negative, so **breaking the high voltage is shared across more than one point** | `dcBreaker`, row "Number of poles" |
| 1e | **It cannot put out the arc and may burn**. Prefer a **non-polarized** breaker **with more than one string or with a battery**, because fault current can flow the opposite way | `dcBreaker`, row "Polarity"; check `dcBreaker-2` |
| 2a | **1000 V DC**; **above** ≈ 496 V | `spd`, row "Uc"; D4 |
| 2b | **4 kV**; lower than **what the inverter can withstand** | `spd`, row "Up" |
| 2c | **On the PV cables before the inverter input**; add a **second device near the modules if the run is longer than about 10 m** | `spd`, row "Location"; check `spd-2` |
| 2d | **An AC SPD can burn out on PV direct current**; the PV side uses a PV (DC) type, the AC side has a separate device in the board | `spd`, row "For PV" |

### Part B. Earthing (T2-18)

| Q | Answer | Source |
|---|---|---|
| 3a | **The system's own main earthing terminal**, with a **short, straight green-yellow** conductor of at least **6 mm²**. Short and straight: **a long or looped lead adds voltage during the surge and weakens the protection** (the card says "short, straight"; the reason in terms of lead impedance is standard practice, **not on the card**: accept "so the surge reaches earth quickly") | `spd`, row "Earthing"; `IEC-EARTH-03` |
| 3b | Any three: **module frames / mounting structure** (galvanized steel or slotted angle), **metal cable tray**, **inverter and battery enclosures**, distribution board enclosure | `tools`, row "Cable tray"; syllabus T2-18; `IEC-EARTH-01` |
| 3c | The card says **to the main earthing terminal, not to a separate rod**; **without good earthing it cannot protect anything**. Separate earths can sit at different voltages during a surge | `spd`, row "Earthing" |

**Gap:** no earthing item, no earth-resistance measurement in the lab (syllabus section 8). Teach T2-18 from the SPD card and on paper; do not give earth-resistance values.

### Part C. AC side and transfer (T2-17, T2-19)

| Q | Answer | Source |
|---|---|---|
| 4a | **Cable**; curve **C**, because it **rides through the brief inrush current of loads such as motors**; **line and neutral together** | `acBreaker`, rows "Rated current", "Trip curve", "Number of poles"; checks `acBreaker-1`, `acBreaker-2` |
| 4b | **About 29 A**; **No** (29 A < 32 A, the breaker would not protect the cable). Fixes: **XLPE 90 °C insulation** or **a bigger cross-section**, so the derated rating stays above the breaker | `acCable`, rows "Cross-section", "Insulation" |
| 4c | **People** (shock); **30 mA**. **The inverter maker** decides type A or B; **the type depends on whether the inverter can feed smooth DC fault current** (syllabus T2-19). The lab has only this one card row; no exercise (gap) | `acBreaker`, row "Earth leakage protection"; check `acBreaker-3`; `IEC-AC-05` |
| 5a | **253 V**, **195 V**; return delay **10 s**, adjustable **1–999 s**. Wait **to make sure the main source is stable** before moving back | `ats`, rows "Overvoltage protection", "Undervoltage protection", "Return delay"; check `ats-2` |
| 5b | **The handle can only reach either source by passing through O (off)**, so the two sources are never connected together (`IEC-AC-02`) | `changeover`, row "Positions"; check `changeover-1`; explainer `ats-transfer` |
| 5c | **A built-in breaker against overcurrent** (CB) and **a handle for manual transfer** during maintenance or a fault | `changeover`, rows "Operation", "Utilization category"; check `changeover-2` |

### Part D. `s4` and `s5` (T2-12, T2-13)

Slider steps: frequency 0.5 Hz (40–55 Hz), voltage 5 V (150–290 V). Levels from `sim/index.ts` `freqProtection`, `voltProtection`.

| Level | `s4` range | Delay |
|---|---|---|
| 1 | < 49 or > 51 Hz | 2 s |
| 2 | < 47.5 or > 52 Hz | 0.5 s |
| 3 | < 46 or > 53 Hz | 0.1 s |

| # | Frequency, duration | Level | Trip? |
|---|---|---|---|
| a | 50.5 Hz, 10 s | Normal | **No** |
| b | 48.5 Hz, 1 s | 1 (2 s) | **No** |
| c | 48.5 Hz, 3 s | 1 (2 s) | **Yes**, after 2 s |
| d | 52.5 Hz, 0.4 s | 2 (0.5 s) | **No** |
| e | 47 Hz, 0.6 s | 2 (0.5 s) | **Yes** |
| f | 45.5 Hz, 0.2 s | 3 (0.1 s) | **Yes** |

| # | Voltage, duration | Level | Trip? |
|---|---|---|---|
| a | 250 V, 10 s | Normal | **No** |
| b | 255 V, 1 s | 1 (2 s) | **No** |
| c | 255 V, 3 s | 1 (2 s) | **Yes** |
| d | 270 V, 0.1 s | 2 (0.2 s) | **No** |
| e | 270 V, 0.3 s | 2 (0.2 s) | **Yes** |
| f | 190 V, 3 s | 1 (2 s) | **Yes** |

- Q8: inverter level-1 band **195–253 V**; ATS band **195–253 V**, the same. The **inverter disconnects the grid or generator input and keeps supplying the house from the battery**, then reconnects after the voltage is stable (`s5` why-tip). The **ATS moves the loads to the other source**, and back after the return delay (`ats` rows). The ATS has no trip-delay row on the card; do not invent one.
- Q9: **Generator frequency varies more** than the grid's, so grid limits would trip it too often (`s4` context). The real limits come from the grid code and the generator settings [TO VERIFY].

### D4 (T2-04, T2-17, T2-19)

Key points (syllabus D4); accept a table that holds them.

| Device | Where | Key rating | Rule or reason |
|---|---|---|---|
| PV switch-disconnector | between strings and inverter (built into `hybrid2` on the left side) | DC-rated, above cold string Voc ≈ 496 V | isolates the PV side for maintenance; cables before it stay live in daylight (`hybrid2` row "PV switch") |
| DC breaker | PV side | **1000 V DC** > 496 V; 20 A; 4 poles in series; polarity or non-polarized | DC-rated only; used as isolator here (`IEC-DC-02`; `dcBreaker` rows) |
| PV SPD | before the inverter input; second near modules if > 10 m | Type 2, **Uc 1000 V DC** > 496 V, Up ≤ 4 kV | short straight earth lead ≥ 6 mm² to main earthing terminal (`IEC-DC-03`, `IEC-EARTH-03`) |
| String fuses | **none** with one string per MPPT input | would be **25 A gPV**, 1000 V DC, + and − | needed from 3 strings in parallel (`IEC-DC-04`) |
| Battery protective device | battery to inverter | DC-rated, **≥ 112.5 A** (1.25 × 90 A), ≤ cable ampacity | `IEC-BAT-01`; D3 |
| AC breaker | inverter output | **32 A**, curve C, 2P | protects the cable; cable rating after derating above 32 A (`acBreaker`, `acCable`) |
| RCD | inverter output circuit | **30 mA**; type A or B per inverter maker | protects people (`IEC-AC-05`) |
| Transfer switch | between grid / generator and loads | ATS up to 63 A, or changeover 63 A with N–O–R | sources never paralleled (`IEC-AC-02`) |

**Marking D4.** Correct: every device present, DC side only DC-rated devices, both voltage checks against the cold Voc, SPD position and earthing, RCD 30 mA, transfer without paralleling. Partly correct: one device missing or one rating without its reason. Not yet: an AC breaker or AC SPD on the DC side, or a transfer arrangement that could parallel sources.

---

## Worksheet 5. Measuring, `s2`, D5 part 1 (T2-10, T2-14, T2-16)

### Part A–B

| Q | Answer | Source |
|---|---|---|
| 1 | Multimeter: **CAT III 1000 V**, DC up to **1000 V**, string **Voc and polarity**, AC voltage, **continuity** on isolated cables. Clamp meter: **CAT III 600 V**, **current** (AC and DC up to 400 A) without breaking the circuit. Insulation tester: test **500 / 1000 V**, **insulation resistance** of isolated cables | `multimeter`, `clampMeter`, `megger` cards |
| 2 | ≈ **496 V**. The **multimeter** (CAT III 1000 V, insulated probes, after opening the PV switch). The clamp meter is rated **600 V**, and the card says **never use its probes on PV strings with a higher voltage**; strings vary and the margin is small, so the multimeter is the instrument for string voltage | `multimeter`, rows "DC voltage", "Safety category"; `clampMeter`, row "Safety category"; check `multimeter-1` |
| 3 | A clamp meter with a **Hall-effect sensor**; press **zero** first. **One** conductor | `clampMeter`, rows "DC current", "How to measure"; check `clampMeter-1` |
| 4a | **500 V**; **1000 V** | `megger`, row "Test voltage" |
| 4b | **Both ends** (inverter, equipment, any source); disconnect the **SPDs**: **the high test voltage would make them conduct or damage them and spoil the reading** (card: "the high test voltage can damage electronics") | `megger`, row "Warning"; check `megger-1` |
| 4c | **Fail** (below the usual 1 MΩ). **Leakage in the insulation**. Next: **the cable is not energised; a qualified electrician finds and repairs the fault, then the test is repeated** | `megger`, row "Result"; check `megger-2` |
| 4d | **A long cable holds a charge after the test**; wait until the tester discharges it | `megger`, row "After the test" |
| 5a | **A qualified technician**; the trainee works under their supervision | `powerAnalyzer`, row "Measurements" |
| 5b | **V, A, kW, power factor** (and THD); for **several days**; to see **the real loads**, including peaks and day-to-night patterns, before designing | `powerAnalyzer`, rows "Measurements", "Logging"; check `powerAnalyzer-1` |
| 5c | **Waveform distortion that can cause overheating or faults** | `powerAnalyzer`, row "Harmonics"; check `powerAnalyzer-2` |
| 5d | Any two: **inverter rated power** (worksheet 1, Q7), **battery energy and discharge setting** (D3), **max grid current and charge current** (`s3`), **AC breaker and cable** (D4) | syllabus T2-16 |

### Part C. `s2` (T2-10)

Starting values: setting **6 kW**, irradiance **850 W/m²**. Available = 10 kWp × irradiance / 1000 × 0.8 (`sim/index.ts` `pvAvailableKW`). Daily loss: `dailyClip` over a 12 h clear-day shape giving 5.5 peak sun hours at 1000 W/m².

| Setting | Irradiance | Available | Drawn | Lost now | Daily loss |
|---|---|---|---|---|---|
| 6 kW | 850 W/m² | **6.8 kW** | **6.0 kW** | **0.8 kW** | ≈ **1.3 kWh** |
| 6 kW | 1000 W/m² | **8.0 kW** | **6.0 kW** | **2.0 kW** | ≈ **4.7 kWh** |
| 8 kW | 1000 W/m² | **8.0 kW** | **8.0 kW** | **0 kW** | **0 kWh** |
| 10 kW | 1000 W/m² | **8.0 kW** | **8.0 kW** | **0 kW** | **0 kWh** |

- Q6: **1000 W/m²** and a **cell** temperature of **25 °C**. **In summer the cells are much hotter** (about 70 °C on the `pv` card), so voltage and power fall; dust adds to the loss (`s2` context; `pv` rows "Power Pmax", "Temperature coefficient"). The lab's 0.8 also covers dust, wiring and mismatch (`sim/system.ts` `pvDerate`).
- Q8: 10 × 0.8 × 5.5 = **44 kWh**; loss **4.7 kWh**, about **11 %** (10.7 %). The 5.5 h is close to Iraq's yearly average; a clear summer day gives more, so the real summer loss would be larger (`s2` why-tip).
- Q9: inverter **12 kW**, array at most **8 kW** → **No**. Cause: **the max PV power setting is lower than the array gives now** (`s2` why-option 2); fix: **raise the setting to the design value (10 kW)** (`s2` why-tip). Option 3 ("inverter rating smaller than the array") is the trap: it would only apply if the inverter were smaller than the array's real output.

### Part D. Second attempts

- Q10: open. Use the tables of worksheet 3 Q5 and Q9. The lab records first-try success and hints for the scenarios (RQ2 data); the worksheet is not recorded.

### D5 part 1 (T2-14)

| Order | Test | Instrument and category | Circuit state |
|---|---|---|---|
| **1** | Continuity | multimeter (beeper), CAT III | **isolated**, proven dead |
| **2** | Polarity | multimeter, CAT III 1000 V | string open-circuit, **not connected** to the inverter, PV switch open |
| **3** | String Voc | multimeter, CAT III 1000 V | same as polarity |
| **4** | Insulation resistance | insulation resistance tester, 1000 V for PV cables | **disconnected at both ends, SPDs disconnected, proven dead** |
| **5** | String current | clamp meter (DC, Hall-effect, zeroed), one conductor | **in operation**, after the other tests pass |

- Order follows `IEC-COM-01` and syllabus D5; the exact sequence in IEC 62446-1 is [TO VERIFY]. Accept polarity and Voc in either order, as long as both come before connecting and the insulation test is on an isolated, disconnected cable.
- Q D5.2 pass criteria from the cards: continuity **beeps** (connection sound); polarity **+ and − where marked**; Voc **close to the calculated string Voc** for the conditions and **below 550 V** (the lab gives no tolerance: "from the datasheet" accepted); insulation **≥ 1 MΩ**; current **close to the expected string current, below 32 A per input** (no tolerance on the cards: "from the datasheet").

---

## Worksheet 6. Capstone design note (T2-23)

Model note for the trainer (accept other correct designs within the lab's parts). One line per row of the worksheet:

| # | We chose… | because… | Rule |
|---|---|---|---|
| 1 | Hybrid inverter, 6 kW | battery backup in outages, grid and PV when present; zero export if the operator does not allow export | `hybrid` row "Type" |
| 2 | 2 strings × 9 modules, one per MPPT input (≈ 9.9 kWp) | cold Voc ≈ 496 V < 550 V; Isc 13.98 A < 32 A | `IEC-DC-01`; D1 |
| 3 | Cold Voc ≈ 496 V; Vmp ≈ 318 V summer, ≈ 417 V winter | inside 90–450 V both seasons | `IEC-DC-01`; D1 |
| 4 | PV cable 4–6 mm² rated ≥ 17.5 A; no string fuses | 1.25 × Isc; only one string per input | `IEC-DC-04`, `IEC-DC-05`; D2 |
| 5 | Battery cable 25–50 mm², short, crimped lugs | about 98 A at 5 kW, 8 × the PV current | `dcCable` rows; D2 |
| 6 | Discharge limit 90 A (≈ 4.3 kW) | below the 100 A BMS limit: inverter acts before BMS | `IEC-BAT-03`; D3; `s1` |
| 7 | Charge current below 100 A (for example 60 A from the grid with a 35 A house load); 56.8 V / 54 V; no charging below 0 °C | below BMS and 0.5C; within 50 A grid limit; maker's datasheet | `IEC-BAT-03`, `IEC-BAT-04`; `s3` |
| 8 | Battery protective device ≥ 112.5 A, DC-rated, ≤ cable ampacity | 1.25 × 90 A | `IEC-BAT-01`; D3 |
| 9 | DC breaker 1000 V DC; PV SPD Type 2, Uc 1000 V DC, before inverter, short earth lead | both above 496 V; surge diverted before the inverter | `IEC-DC-02`, `IEC-DC-03`; D4 |
| 10 | AC breaker 32 A C 2P; 6 mm² XLPE (or larger); RCD 30 mA, type per inverter maker | breaker protects cable after heat derating; RCD protects people | `IEC-AC-05`; D4 |
| 11 | ATS or changeover with N–O–R | sources never paralleled | `IEC-AC-02`; D4 |
| 12 | Continuity → polarity → Voc → insulation (≥ 1 MΩ) → current in operation | D5 part 1 | `IEC-COM-01` |

- **Assumptions** the learners should list: cell temperatures −5 °C and 70 °C; the card's coefficient applied to Voc and Vmp; which current counts as "maximum continuous" for the battery device; the 35 A house load in row 7 (from `s3`, not from a survey). Accept any honest list; reward naming where a real design would take the value from (climate data, datasheets, the load survey).
- **Datasheet checks** (any three): module Voc and Vmp temperature coefficients; inverter max PV voltage and MPPT range; battery charge voltages, BMS limits and delays; cable ampacity and derating; RCD type required by the inverter maker; SPD Up against inverter withstand voltage.
- **Safe-work procedure:** isolate every source (PV array, battery, grid or generator) → lock off and tag → wait for the capacitors to discharge → prove dead with a meter (`scenarioWords.safeWork`).
- **Marking D5** (parts 1 and 2 together). Correct: a complete commissioning order with instruments, and a note in which every row has a choice, a reason and a rule that agree with D1–D4. Partly correct: one or two rows without a rule, or one inconsistency with D1–D4 that the pair corrects when asked. Not yet: a choice that would be unsafe, or a note without reasons. The 3-minute presentation is not marked separately.
- **"Looking back":** open answer; not marked.
