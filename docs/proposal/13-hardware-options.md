# 13. Phase 3 "Hardware": three costed options for the director's decision

**Status:** draft for discussion, 14/12/2026. **Nothing here is approved.** Phase P3 (Months 2–6) is still [TO CONFIRM] in [07-workplan-12-months.md](07-workplan-12-months.md) section B4. This file does **not** change 04-budget.md (internal, not published) or 04-budget.csv (internal, not published); if the director chooses an option, both budget files, 07 (B1, B2, B4, B5 WP 3.1–3.4) and any affected tranche amounts must be updated together. **Updated 16/12/2026:** internal decision rules added by our team (low voltage near minors, the safety reviewer's sign-off, a fixed open-hardware licence) were removed by Dr. Bilal's decision; the options below are a description for the director. **Rebased 14/12/2026:** line A1 (660) was moved to contingency by the lead's decision, so contingency is now 8,660 (8.7%) and the figures below start from that.

## ملخص بالعربية (فصحى)

المرحلة الثالثة «الأجهزة» (الأشهر 2–6) لم تُحدَّد بعد، وهامش الميزانية تحت السقف (100,000 دولار) هو 915 دولاراً فقط. نعرض ثلاثة خيارات:

- **الخيار أ:** لا أجهزة جديدة؛ نكتفي بالبنود الموجودة: 30 جهازاً لوحياً أو هاتفاً للمراكز (O1)، ونظارة واقع افتراضي واحدة للسفراء (O2)، وطاقة احتياطية لعشرة مراكز (O5). المجموع يبقى 99,085 دولاراً.
- **الخيار ب:** الخيار أ + **حقيبة تدريب محمولة منخفضة الجهد** (12 فولت تيار مستمر، دون عاكس ودون أي خرج تيار متناوب) لكل محافظة من المحافظات الثلاث، يستعملها بالغ مدرَّب. الكلفة الإرشادية نحو 1,800 دولار. **إن جاءت الحقائب من مخزون الشركة مساهمةً عينية** تبقى الميزانية كما هي تماماً. وإن مُوِّلت من المنحة نحذف بند وحدة المعالجة الرسومية الاختيارية (A5، 1,000) ونخفض الاحتياطي من 8,660 إلى 7,860، فيبقى المجموع 99,085.
- **الخيار ج:** الخيار ب + **ثلاث نظارات واقع افتراضي إضافية** (نظارة لكل محافظة). يبقى المجموع 99,085 بعد نقل مبلغ البند A1 إلى الاحتياطي في 14/12/2026، لكن الاحتياطي ينخفض إلى 6,510 (نحو 6.6%)، ويزيد عبء النظافة والحسابات والإشراف.

**التوصية:** الخيار **ب**، والأفضل أن تكون الحقائب من مخزون الشركة مساهمةً عينية بعد إخفاء العلامات التجارية وفحص السلامة. كل الأسعار نطاقات تقديرية من السوق وتحتاج إلى عروض أسعار حقيقية [QUOTE NEEDED]، وليست عروض أسعار.

---

## 1. Starting point

| Fact | Source |
|---|---|
| Total request US$99,085; cap US$100,000; margin **US$915** | 04, top and section 2 |
| Hardware already in the budget: **O1** 30 Android tablets/phones × 150 = 4,500 (two lots, Months 2–6); **O2** 1 standalone WebXR headset × 400 (Month 3); **O5** backup power, 10 centres × 230 = 2,300 (Months 3–7). Together **US$7,200** | 04, section 2 |
| 04 says new hardware is "not added as new lines while the margin under the cap is US$915"; it may come from company stock as in-kind or from contingency with UNICEF's approval | 04, "Hardware (workplan Phase 3)" |
| If costs rise, the director decides the offsets inside the budget before submission | 04, "If confirmed rates are higher" |
| In-kind table already lists "loan of real equipment for demos ... possibly a portable low-voltage training kit from company stock" [TO CONFIRM] | 04, section 3 |
| The director's message of 14/12/2026 was cut off: "the materials we moved from the shop's warehouse to ...". It may mean that company stock is available for in-kind use [TO CONFIRM with the director] | project decisions log, 14/12/2026 |
| Learners include children aged 15–17 (tier 1, ≥180 of the 600) in the school phase, after ethics approval (Pilot 0 is for adults aged 18–24 only); "Real systems can kill" message | 03 section 1; [10-pilot-protocol.md](10-pilot-protocol.md) section 11; rules for minors postponed until before the school phase ([CHILD-SAFEGUARDING.md](../CHILD-SAFEGUARDING.md) section 11) |
| Compliance for P3: brand-neutral, no company branding (commercial neutrality); three quotes above 1,000 US$ (anti-fraud contract condition); sanctions pre-screening above 500 US$ | 07 B4 and B9 item 5 |

**Out of scope for all three options:** laptops for a generative AI model (07 B4 row 3). The local generative language model was **no-go** on the laptop on 14/12/2026 ([qwen-local-test-2026-12-14.md](../deploy/qwen-local-test-2026-12-14.md)), so **no generative model is used** in the college tests: they run the on-device lesson tutor (AI semantic search over reviewed text, about 30 ms a question in the browser; no extra hardware) on the team's existing laptops (in-kind). A generative model is only a gated research track (07 WP 2.7): it may be offered **only to adults** and only if it passes `eval:live`; under-18s never use one. The team's existing laptops are used only for re-testing, with no learners. No grant line is proposed for laptops.

## 2. Safety design common to every option (description)

1. **No mains voltage and no inverter in the kit.** The portable kit is designed as **extra-low-voltage DC (SELV**, IEC 61140 / IEC 60364-4-41): a 12 V nominal system with no point above 30 V DC (a 12 V-class panel has an open-circuit voltage of about 21–25 V); **no 230 V AC output, no inverter and no mains charger**.
2. **Low voltage is not "no hazard".** A small lithium battery can still deliver a very large short-circuit current and heat a wire or a ring. So: a fuse or DC breaker at the battery terminal sized to the cable (IEC-BAT-01 in [IEC-COMPLIANCE.md](../IEC-COMPLIANCE.md)); a battery with a built-in BMS meeting IEC 62619 or equivalent (IEC-BAT-02); touch-safe terminals and connectors; a lockable DC isolator (IEC-DC-03); correct, labelled polarity (IEC-DC-05); battery kept out of direct sun (IEC-BAT-04: Iraqi summer heat).
3. **Who touches what.** The kit is set up, connected and disconnected by a trained adult (ambassador or centre staff). Learners read the multimeter and switch the small DC loads on and off under supervision, on a pre-wired board; they never open the battery, never touch bare conductors, and never connect or disconnect the battery.
4. **No real system is touched.** The real equipment lent for demos (04 section 3) is shown **de-energised and disconnected**. Field visits to working sites (O4) follow the site's own rules and a checklist; learners do not touch live equipment.
5. **Headsets.** Used seated or in a cleared area, with an adult watching; short sessions (about 15–20 minutes per learner [TO CONFIRM]); hygiene covers cleaned between users. The device is signed in with a **project account, never a learner account**; the lab runs in the browser through WebXR, so no learner data is held on the headset.
6. **Brand-neutral.** Brand names and logos are covered on every device and kit part in all sessions, photos and training material (04 section 3).

Rules for learners under 18 (equipment near minors, two adults at every session, headset use by minors only in a supervised session and above the manufacturer's minimum age): These rules are postponed with the school pilot (15–17), because the current pilot is for adults aged 18–24 only; they are activated before any session with anyone under 18.

## 3. The three options

### Option A: no new hardware (existing O1, O2, O5 only)

| Item | Purpose for learning outcomes | Brand-neutral spec | Budget |
|---|---|---|---|
| O1: 30 tablets/phones, two lots | Learners use the 3D lab, quiz and pre/post test in class at centres 1–10 | Android tablet or phone, 8–10 inch preferred, ≥4 GB RAM, current browser with WebGL 2, Wi-Fi, ≥64 GB storage, rugged case | 4,500 (unchanged) |
| O2: 1 standalone headset | Ambassador demonstrations of the immersive mode; motivation, not assessment | Standalone (no PC) headset with a browser that supports WebXR, ≥128 GB, hygiene face cover | 400 (unchanged) |
| O5: backup power, 10 centres | Sessions continue during power cuts (rural and camp sites, 03 section 2) | UPS or power bank able to run 3–4 tablets and a router for about 2 hours [TO CONFIRM sizing] | 2,300 (unchanged) |
| In-kind: real equipment loaned for display | Learners see real parts after the virtual lab | De-energised, disconnected, brands covered | 0 (in-kind) |

- **Budget effect:** none. Total stays **US$99,085**, margin **US$915**.
- **Price check:** the O2 planning figure (400) is close to the market. A 128 GB standalone headset listed at about US$350 in the US after a price rise in 2026, and about €430 with VAT in the EU [S1][S2]. Shipping and import to Iraq may push it above 400 [QUOTE NEEDED]. Any excess comes out of the US$915 margin.
- **Learning trade-off:** the "bridge" from virtual to real parts is weaker: learners never measure a real voltage or current. Outcome measures (8-question pre/post, quiz) do not depend on hardware, so the M2/M3 targets are not at risk.
- **Maintenance:** device check before each session (07 WP 4.2 checklist); browser and OS updates monthly by the project lead; UPS battery check every 3 months; devices are handed to partner centres at handover (WP 6.3) under the MoU.

### Option B: A + one portable SELV training kit per governorate (3 kits)

**Purpose for learning outcomes.** The lab teaches the safety rules in [IEC-COMPLIANCE.md](../IEC-COMPLIANCE.md). The kit lets learners **see the same rules on real parts**, safely: read a panel's voltage on a multimeter, see the charge controller move from bulk to float, see why the battery fuse is there (IEC-BAT-01), operate a DC isolator (IEC-DC-03), and check polarity (IEC-DC-05). This supports the "applied knowledge" outcome in [02-theory-of-change.md](02-theory-of-change.md) and gives tier 2 young engineers (03 section 4) a first real measurement. One kit per governorate is enough because the kit is a **demonstration station** that rotates with the ambassador team, not one per learner.

**Brand-neutral specification (one kit)**

| Part | Spec | Why |
|---|---|---|
| PV module | 12 V class, 30–100 W, open-circuit voltage ≤ 25 V, framed, with a stand | Real Voc/Isc readings; stays SELV |
| Charge controller | 12 V, 10–20 A, PWM (cheaper) or MPPT, with display of battery voltage and charge stage, LiFePO4 profile | Shows charge stages; MPPT vs PWM can be explained |
| Battery | 12.8 V LiFePO4, 6–20 Ah, built-in BMS (over/under voltage, over-current, temperature), IEC 62619 or equivalent | Low energy, stable chemistry, BMS as in IEC-BAT-02 |
| Protection | DC fuse or DC-rated miniature breaker at the battery terminal; DC isolator between panel and controller; all rated for DC | Mirrors IEC-BAT-01 and IEC-DC-03 |
| Loads | 12 V DC LED lamp, 12 V DC fan, USB charging socket | Visible load; no AC |
| Meter | Digital multimeter, CAT III 600 V rated, with shrouded probes | Safe habit from day one |
| Board and case | Pre-wired, labelled, touch-safe panel board (battery under a closed cover) in a rugged carry case; wiring diagram printed on the lid | Learners never touch bare conductors |
| Not included | **No inverter, no 230 V AC socket, no mains charger** | Keeps the whole kit SELV |

**Open hardware.** If the project designs the board layout, wiring diagram, labels or case insert, the licence for the design files is the director's decision [TO CONFIRM]; CERN-OHL-P-2.0 (permissive, compatible with the project's MIT code licence) is one open option, with the build guide and labels under CC BY 4.0 like other content ([../DPG-STANDARD.md](../DPG-STANDARD.md)). Bought, unmodified products are not "our design" and need no licence.

**Indicative prices (ranges, [QUOTE NEEDED]; these are market ranges from public listings, not quotes)**

| Part | Indicative range (US$) | Basis |
|---|---:|---|
| Panel + controller + battery (bundle) | 160–420 | 100 W 12 V starter kits with PWM controller, no battery, about 160–245 [S3][S4][S5]; 50–100 W kits with controller and battery about 260–420 [S6]; a kit with a 12 V 20 Ah LiFePO4 battery, PWM controller and two 100 W panels about 290–370 [S7] |
| Multimeter, CAT III | 30–110 | Entry-level CAT III meters about 31–35; mid-range about 70–110 [S8][S9] |
| Fuses/breaker, isolator, cables, loads, board, case | 80–200 | **Estimate** [TO CONFIRM]; no reliable public figure found for DC miniature breakers |
| Shipping and import to Iraq | +20–40% | **Estimate** [TO CONFIRM] |
| **Per kit, landed** | **about 350–750** | **Planning figure: 600** |
| **3 kits** | **about 1,050–2,250** | **Planning figure: 1,800** |

For comparison, purpose-built educational kits from specialist suppliers (for example a 10 W, 12 V suitcase learning kit with a 5 Ah lithium battery [S10]) are sold on request or quote only; they may cost more but come with lesson material. Both routes must go through three quotes (the purchase is above 1,000 US$).

**Two ways to fund Option B**

| Variant | How | Grant budget effect |
|---|---|---|
| **B1: in-kind (preferred)** | The kits are assembled from the company's existing stock ("materials moved from the shop's warehouse", [TO CONFIRM with the director]), valued at fair market value in the in-kind table (04 section 3), brands covered, new or tested parts only, safety-checked | **None.** Total stays **US$99,085**, margin **US$915**. 04 section 3 gets a value instead of [TO CONFIRM] |
| **B2: grant-funded** | New line **O10** "Portable SELV training kits, 3 × 600 = 1,800", Months 3–5, M2 | +1,800, offset as below |

**B2 offsets (to stay under the cap):**

| Line | Now | After | Change | What is lost |
|---|---:|---:|---:|---|
| O10 (new) | 0 | 1,800 | +1,800 | — |
| A5 optional research-track server | 1,000 | 0 | −1,000 | No hosted model re-test in Months 6–9 (WP 2.7 becomes "no hosted re-test in the grant"); the model stays off and learners keep the on-device tutor |
| C1 contingency | 8,660 | 7,860 | −800 | Contingency falls from 8.7% to 7.9% |
| **Total** | **99,085** | **99,085** | **0** | Margin stays **US$915** |

Category totals after B2: Pilot operations 22,275 (22.5%); Tutor safety and AI 2,900 (2.9%); Contingency 7,860 (7.9%); others unchanged. Tranche amounts and cost per trainee (US$165) do not change because the total does not change. The sentence in 04 "not added as new lines while the margin is US$915" would have to be replaced by the director's decision.

**Safeguarding effect:** no new line is cut; S3 briefing gains a 30-minute kit-safety module (no extra cost; same sessions).

**Maintenance (Option B, on top of A):** battery kept at 50–80% charge between sessions and stored out of the sun; monthly check by the ambassador team lead (BMS, fuse, cable insulation, meter battery, case closed); any damaged part → kit out of use until replaced; replacement parts from C1 or in-kind; a one-page kit log per governorate. At handover (WP 6.3) each kit goes to a partner centre with a trained adult, under the MoU.

### Option C: B + more standalone VR headsets (3 more, so 1 per governorate plus the existing demo unit)

**Purpose for learning outcomes.** More learners try the immersive mode during ambassador visits. This mainly helps **engagement and recall**; the lab's learning content and tests are the same on a tablet, so headsets do not change the measured outcomes in 02. One headset serves one learner at a time (about 3–4 learners per hour), so reach per session stays small.

**Spec (brand-neutral):** as O2: standalone, browser with WebXR, ≥128 GB, hygiene covers, carry case, spare charging cable.

**Indicative price:** a 128 GB standalone headset lists at about US$350 in the US (after a price rise in 2026) and about €430 with VAT in the EU [S1][S2]; with case, hygiene covers and import, planning figure **450 per unit** [QUOTE NEEDED]. 3 units = **1,350**. (Five units would be 2,250; that does not fit, see below.)

**Budget effect (C = B2 + 3 headsets, i.e. kits grant-funded):**

| Line | Now | After | Change | What is lost |
|---|---:|---:|---:|---|
| O10 SELV kits (new) | 0 | 1,800 | +1,800 | — |
| O2 headsets | 400 (1 unit) | 1,750 (1 × 400 + 3 × 450) | +1,350 | — |
| A5 optional research-track server | 1,000 | 0 | −1,000 | As in B2 |
| C1 contingency | 8,660 | 6,510 | −2,150 | Contingency at **6.6%**; little room left for higher confirmed salaries or quotes |
| **Total** | **99,085** | **99,085** | **0** | Margin stays **US$915** (before 14/12/2026, when contingency was 8,000, C needed a total of 99,235) |

If the kits come in-kind (B1), Option C costs +1,350 against the grant: drop A5 (−1,000) and contingency −350 → total 99,085 (margin 915, contingency 8,310 = 8.4%). Five extra headsets are possible only by also cutting a programme line (for example 7 of the 30 tablets in O1, or the D2 hack day); we do not recommend either. With C as costed above the total does not change, so the tranche amounts in 04 section 6 stay the same.

**Extra risks:** headset vendor accounts and cloud services (the device must use a project account, never learner data); hygiene and supervision load for ~50 ambassadors; theft and damage; availability and warranty in Iraq; price rises during the grant. Maintenance: charge and clean after every session, monthly browser/OS updates, a device log per governorate, spares from contingency.

## 4. Comparison

| | A: existing only | B: + 3 SELV kits | C: + 3 kits + 3 headsets |
|---|---|---|---|
| Grant total (US$) | 99,085 | 99,085 (B1 in-kind or B2 with offsets) | 99,085 (kits grant-funded or in-kind) |
| Margin under cap | 915 | 915 | 915 |
| Contingency | 8,660 (8.7%) | 8,660 (B1) or 7,860 (B2) | 6,510 (6.6%) or 8,310 |
| A5 (research-track server) kept? | Yes | Yes (B1) / No (B2) | No |
| Learning value | Lab only | Lab + real measurement on safe parts | As B + more immersive demos (engagement, not measured outcome) |
| Child-safety load | Lowest | Low (SELV, adult-operated) | Higher (headset hygiene, supervision, accounts) |
| Open-hardware work | None | Board/wiring design (licence [TO CONFIRM]) | Same as B |
| Procurement | Three quotes for O1 and O5 (WP 1.4) | + three quotes for kits (B2) or in-kind valuation (B1) | + three quotes for headsets |

## 5. Recommendation

**Option B, preferably as B1 (kits from the company's existing stock, in-kind).**

- It gives learners the one thing the virtual lab cannot: a real, safe measurement that links the IEC rules they practise in the lab to real parts. The kit is 12 V SELV with no inverter and is operated by an adult.
- **B1 changes nothing in the grant budget:** total **US$99,085**, margin **US$915**, A5 and contingency kept. Only the in-kind table in 04 section 3 gets a value.
- **If no suitable stock exists, B2** adds a 1,800 line and pays for it by dropping A5 (−1,000) and trimming contingency (8,660 → 7,860); the total stays **US$99,085**.
- **Option C is not recommended now:** it pushes contingency down to 6.6% (five headsets would take it lower still), adds safeguarding and account risks, and does not improve the measured outcomes. More headsets can be reconsidered after the Month-4 ambassador review (WP 5.2), from contingency and only with UNICEF's approval.

**Decisions needed from the director [TO CONFIRM]:** (1) choose A, B or C; (2) confirm whether company stock can supply 3 kits (and finish the cut-off message about the warehouse materials); (3) choose the licence for any kit design the project makes.

## 6. Sources (public listings used for price ranges only; prices change and are not quotes)

- [S1] tech-insider.org, "Meta Quest 3S vs PSVR2 vs Steam Frame (2026)": https://tech-insider.org/ie/meta-quest-3s-vs-psvr2-vs-steam-frame-2026/ (128 GB standalone headset list price after the 2026 rise)
- [S2] aio.lv product listing, 128 GB standalone headset (EU price with VAT): https://aio.lv/en/product--meta-0815820025252--11164086.md
- [S3] Renogy, 100 W 12 V starter kit: https://www.renogy.com/products/renogy-100w-12vstarter-kit
- [S4] Home Depot, 100 W monocrystalline panel kit with 20 A controller: https://homedepot.com/p/WindyNation-100-Watt-Monocrystalline-Solar-Panel-Kit-with-20-Amp-Solar-Charge-Controller-MSPK-100W-P20L/320221025
- [S5] Newegg, 100 W 12 V kit listing: https://www.newegg.com/p/2NZ-007X-00009
- [S6] Mr. Solar, solar panel starter kits (50 W and 100 W with battery): https://www.mrsolar.com/solar-panel-starter-kits/
- [S7] ExpertPower, 200 W kit with 12 V 20 Ah LiFePO4 battery and 20 A PWM controller: https://expertpower.us/zh/products/200w-20a
- [S8] Zoro, CAT III digital multimeter listing: https://zoro.com/kastar-hand-toolsae-hand-toolslang-cat-iii-digital-multimeter-kh13809/i/G002430284
- [S9] DigiKey, multimeters category: https://www.digikey.com/en/products/filter/equipment-multimeters/615
- [S10] We Care Solar, Solar Suitcase learning kit specification (10 W, 12 V, 5 Ah lithium): https://wecaresolar.org/wp-content/uploads/2026/07/2025-WSS-SLK-Product-Spec-A.pdf
- Standards named (not quoted): IEC 61140 and IEC 60364-4-41 (SELV), IEC 62619 (lithium batteries), and the project rules in [IEC-COMPLIANCE.md](../IEC-COMPLIANCE.md). Licence: CERN Open Hardware Licence v2, Permissive (CERN-OHL-P-2.0), https://ohwr.org/cern_ohl_p_v2.txt

Product names appear in the source titles above only because they are the titles of the public pages; the specifications in this file are brand-neutral and no brand is proposed.
