# IEC Electrical Safety Compliance Checklist

This checklist defines the safety rules that SolarMind-XR teaches and audits. Each rule has a stable **ID** (for example `IEC-DC-02`). The physics engine's safety audit and the Socratic tutor's fault scenarios refer to these IDs, so the simulator, the curriculum and this document stay aligned.

> **Educational scope.** This is a training reference for a simulator. It is not a substitute for the full text of the standards, for manufacturer datasheets or for local regulations. Real installations must follow the current edition of each standard, the equipment manufacturer's instructions, and national and utility requirements, and must be carried out or approved by a qualified electrician. Numeric values marked *typical* are teaching defaults; always use the datasheet value.

---

## 1. Standards referenced

| Standard | Subject |
|---|---|
| IEC 60364-7-712 | Low-voltage installations: requirements for solar photovoltaic (PV) power supply systems |
| IEC 60364-5-54 | Low-voltage installations: earthing arrangements and protective conductors |
| IEC 60364-4-44 / 5-53 | Protection against voltage disturbances; selection of protective, isolation and switching devices |
| IEC 61643-31 / 61643-32 | Surge protective devices (SPDs) for the DC side of PV installations: requirements and selection |
| IEC 60269-6 | Fuses for the protection of PV strings (gPV fuses) |
| IEC 60947-2 / 60947-3 | Circuit breakers; switches and switch-disconnectors (DC isolators) |
| IEC 60947-6-1 | Transfer switching equipment (ATS) |
| IEC 62109-1 / 62109-2 | Safety of power converters (inverters) for use in PV power systems |
| IEC 62619 | Safety requirements for secondary lithium cells and batteries for industrial applications |
| IEC 62930 | Electric cables for photovoltaic systems |
| IEC 62446-1 | PV systems: testing, documentation and maintenance (commissioning) |

---

## 2. Checklist by subsystem

### 2.1 PV array and DC side

| ID | Requirement | Why it matters |
|---|---|---|
| `IEC-DC-01` | The maximum array open-circuit voltage at the lowest expected cell temperature must stay below the inverter's maximum DC input voltage. | Voc rises as temperature falls. Exceeding the inverter limit on a cold morning can destroy the input stage. |
| `IEC-DC-02` | Install a **DC surge protective device (Type II)** rated for PV use (IEC 61643-31), with a maximum continuous operating voltage (Ucpv) at or above the array's maximum Voc. | Long DC cables on a roof act as antennas for induced lightning surges. Without an SPD, a surge reaches the inverter directly. |
| `IEC-DC-03` | Provide a lockable **DC switch-disconnector** rated for DC (IEC 60947-3) between the array and the inverter. | Allows safe isolation for maintenance. A DC arc does not self-extinguish like an AC arc. |
| `IEC-DC-04` | Where three or more strings are paralleled, protect each string with **gPV fuses** (IEC 60269-6) sized to the module's reverse-current rating. | A faulty string can receive reverse current from the parallel strings and overheat. |
| `IEC-DC-05` | Use PV-rated, UV-resistant cable (IEC 62930) sized for the string current, and verify polarity before connection. | Reverse polarity or undersized cable causes heating and equipment damage. |

### 2.2 Battery system (LiFePO4 with BMS)

| ID | Requirement | Why it matters |
|---|---|---|
| `IEC-BAT-01` | Protect the battery-to-inverter link with a **DC-rated breaker or fuse** sized at least 1.25 × the maximum continuous battery current, and no higher than the cable's ampacity. | A battery can deliver thousands of amps into a short circuit. The protective device must clear the fault before the cable burns. |
| `IEC-BAT-02` | The battery pack and cells must meet IEC 62619 (or equivalent), and the BMS must provide over-voltage, under-voltage, over-current, over-temperature and cell-imbalance protection. | The BMS is the last line of defence against thermal runaway. |
| `IEC-BAT-03` | Charge current and voltage settings in the inverter must not exceed the battery datasheet limits. Charge current must be derated at high temperature (*typical*: charging allowed 0–55 °C, with reduced current above ~45 °C). | Charging hot cells at full current accelerates degradation and pushes the BMS into protective cutoff. |
| `IEC-BAT-04` | Mount batteries away from direct sun and heat sources, with ventilation and clearance as specified by the manufacturer. | In Iraqi summers, ambient temperatures above 50 °C push cells toward their thermal limits. |
| `IEC-BAT-05` | Cell voltage differential must stay within the BMS limit (*typical* alarm: around 100–150 mV). Persistent imbalance requires balancing or cell inspection. | Imbalance makes one cell hit its upper voltage limit early, so the BMS disconnects the whole pack before it is full. |

### 2.3 Inverter, AC side and generator integration

| ID | Requirement | Why it matters |
|---|---|---|
| `IEC-AC-01` | The hybrid inverter must comply with IEC 62109-1/-2 and be installed with its required clearances and ventilation. | Converter safety covers insulation, enclosure and thermal design. |
| `IEC-AC-02` | Transfer between grid, generator and inverter output must use an **ATS or mechanical interlock** (IEC 60947-6-1) so that sources can never be paralleled unintentionally. | Back-feeding a generator or the grid endangers line workers and damages equipment. |
| `IEC-AC-03` | **Anti-backflow:** the inverter must not export power into the generator. Use the inverter's dedicated generator input and enable export limitation. | A generator cannot absorb reverse power. Back-feed can damage its alternator and trip its breaker. |
| `IEC-AC-04` | The inverter's AC charging current, plus the loads, must stay within the generator's breaker rating and continuous output (for example, a 15 A neighbourhood subscription). | Exceeding the generator limit causes voltage sag, frequency drop and a breaker trip. This is a very common real-world fault. |
| `IEC-AC-05` | Provide residual current protection on AC circuits. Use **Type B RCDs** where the inverter can feed smooth DC fault current, unless the manufacturer states that a Type A device is sufficient (IEC 60364-7-712). | DC fault components can blind a standard RCD so that it fails to trip. |

### 2.4 Earthing and bonding

| ID | Requirement | Why it matters |
|---|---|---|
| `IEC-EARTH-01` | Bond all exposed metal parts (module frames, mounting structures, inverter and battery enclosures) to the main earthing terminal (IEC 60364-5-54). | Without bonding, an insulation fault can leave metal frames live. |
| `IEC-EARTH-02` | Verify earth electrode resistance and the continuity of protective conductors during commissioning. | A high-resistance earth prevents protective devices from operating in time. |
| `IEC-EARTH-03` | Connect SPD earth leads by the shortest, straightest route to the earthing system. | Long SPD earth leads add inductance and reduce surge protection. |

### 2.5 Commissioning and documentation

| ID | Requirement | Why it matters |
|---|---|---|
| `IEC-COM-01` | Before energising, carry out IEC 62446-1 tests: continuity, polarity, string Voc and Isc, and insulation resistance. | Catches wiring errors before they become faults. |
| `IEC-COM-02` | Provide a single-line diagram, protective-device ratings and system data at the installation, and label DC isolators and dual-supply warnings. | Maintenance staff and emergency responders need to know that the system has multiple energy sources. |

---

## 3. Mapping to simulator scenarios

| Scenario | Rules exercised | Physical consequence in the simulator |
|---|---|---|
| **1. Generator overload and voltage sag** | `IEC-AC-03`, `IEC-AC-04` | AC charge current plus load exceeds the generator breaker limit, voltage sags, and the generator breaker trips. |
| **2. Summer thermal and cell-imbalance cutoff** | `IEC-BAT-03`, `IEC-BAT-04`, `IEC-BAT-05` | At 50 °C ambient with high charge current, cell temperature rises, imbalance grows, and the BMS disconnects at about 85% SOC. |
| **3. IEC safety audit** | `IEC-DC-02`, `IEC-BAT-01`, `IEC-EARTH-01` | A missing DC SPD, an undersized battery breaker or missing frame earthing produces a failing safety audit with the specific rule IDs. |

The physics engine exposes the audit result in its telemetry snapshot as a list of rule IDs with a pass or fail status. The tutor uses those IDs to choose the right line of questioning.
