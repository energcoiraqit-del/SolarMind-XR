# Trainer guide: running the SolarMind Lab courses (tiers 1 and 2)

**Status:** draft v0.1, 14/12/2026. English reference copy of [trainer-guide.ar.md](trainer-guide.ar.md) (the Arabic file is the teaching version). Workplan phase **P4**, task 4.1 ([07-workplan-12-months.md](../../docs/proposal/07-workplan-12-months.md)). Licence: CC BY 4.0 ([../LICENSE.md](../LICENSE.md)). **Not yet tried in a real class**, and not yet reviewed by a qualified electrical engineer, a partner-school teacher or the safeguarding focal point. Written from the lab code in `packages/lab` as it is on 14/12/2026, and checked again the same day after the lab's accessibility update: if a lab update changes a button or a number, the lab is right and this guide must be corrected.

This guide sits beside the syllabus files. It does not repeat the learning outcomes; it tells the trainer **how to run the sessions**. Where this guide and a policy disagree, the policy wins: [CHILD-SAFEGUARDING.md](../../docs/CHILD-SAFEGUARDING.md), [PRIVACY.md](../../docs/PRIVACY.md), [10-pilot-protocol.md](../../docs/proposal/10-pilot-protocol.md).

| Use with | File |
|---|---|
| Tier 1 syllabus (school, 15–17) | [tier1-school.ar.md](tier1-school.ar.md) / [tier1-school.en.md](tier1-school.en.md) |
| Tier 1 worksheets and answers | [worksheets/tier1-worksheets.en.md](worksheets/tier1-worksheets.en.md), [worksheets/tier1-answers.en.md](worksheets/tier1-answers.en.md) |
| Tier 2 syllabus (college, 18–24) | [tier2-college.ar.md](tier2-college.ar.md) / [tier2-college.en.md](tier2-college.en.md) |
| Adaptations for learners with disabilities and shared devices | [accessibility-adaptations.en.md](accessibility-adaptations.en.md) |
| Tier 2 field visit (adults only) | [field-visit-checklist.en.md](field-visit-checklist.en.md) |
| Per-session checklist (print one per session) | [docs/consent/trainer-checklist.md](../../docs/consent/trainer-checklist.md) |
| Laptop set-up, version check, queue check | [docs/pilot/college-test-runbook.en.md](../../docs/pilot/college-test-runbook.en.md) |

**Pilot 0 is different.** Pilot 0 (one pilot day, Erbil, [TO CONFIRM: date], no later than 14/1/2027; university students aged 18–24 only; the school pilot of ages 15–17 is postponed until the ethics approval and official permissions are complete) follows its own frozen protocol (several groups the same day, about 1h15 per group, [10-pilot-protocol.md](../../docs/proposal/10-pilot-protocol.md) section 9). This guide is for the syllabus courses: tier 1 is 6 × 45 minutes, tier 2 is 6 × 90 minutes. Tier 3 is outside the grant and outside this guide.

---

## 1. Who may train

Nobody runs a session, or sees learners' data, until every line below is true. The evidence is kept by the safeguarding focal point.

| # | Requirement | Source |
|---|---|---|
| W1 | **Signed code of conduct** (the 6 points of the safeguarding policy section 3), signed before any contact with learners or their data, and again every year | [CHILD-SAFEGUARDING.md](../../docs/CHILD-SAFEGUARDING.md) section 3 |
| W2 | **Screening (recommended by UNICEF, not a UNICEF condition)**: two references checked by phone, a recent no-criminal-record certificate and a signed self-declaration | section 4 |
| W3 | **Trained** before first contact: basic research-ethics training (UNICEF condition), and a briefing on the policy, the code of conduct and the reporting channels. The free UNICEF PSEA course (https://agora.unicef.org/course/info.php?id=7380) is **recommended** | section 5 |
| W4 | **Briefed** on the trainer checklist, the assent script and the reporting channels | [trainer-checklist.md](../../docs/consent/trainer-checklist.md), "Before the pilot" |
| W5 | **No conflict of interest shown to learners**: no brand, maker, model, price list or branded clothing in any session; the company's products and services are never promoted | [CONFLICT-OF-INTEREST.md](../../docs/CONFLICT-OF-INTEREST.md) rule 8 |
| W6 | Has read this guide, the syllabus for the tier, and the answer sheets | |

**Not allowed to train:** anyone who has not signed the code of conduct, even "just to help" for one session.

---

## 2. Before the course

### 2.1 Papers and permissions (once per course)

- [ ] **Tier 1:** written permission from the school or directorate on file; the safeguarding policy signed by the director and the focal point named. **No session with learners under 18 before the policy is signed.**
- [ ] **Tier 1:** guardian consent forms handed out and collected **by the school**. The trainer receives only the count.
- [ ] **Tier 2:** college permission letter signed; adult information sheet and consent form printed ([docs/consent/](../../docs/consent/)).
- [ ] **Class codes** created by the data lead (format: 3 capital letters, a dash, 4 letters or digits, for example `BGD-24A7`). College test classes use their own codes, marked as test classes; a school code is never used at a college ([college-test-runbook.en.md](../../docs/pilot/college-test-runbook.en.md) sections 1 and 11).
- [ ] **Learner cards** numbered 1–60. The card-to-name list is kept **by the school** in a sealed envelope; it never reaches the company.
- [ ] The verified **referral directory** is printed ([docs/safeguarding/referral-directory.md](../../docs/safeguarding/referral-directory.md)); its contacts are still **[TO VERIFY]**.
- [ ] Printed: the safety messages for the wall (tier 1 section 3), worksheets (tier 1), design-exercise sheets (tier 2, written out from the syllabus section 6; no separate worksheet exists yet), the anonymous paper feedback form (5 items: [feedback-form-ar.md](../../docs/pilot/feedback-form-ar.md)), and one trainer checklist per session.

### 2.2 Devices

- [ ] Charge every device. Plug laptops in; turn off sleep while plugged in.
- [ ] Use a browser profile with no signed-in account, no extensions and **no AI assistant or AI sidebar** turned on ([college-test-runbook.en.md](../../docs/pilot/college-test-runbook.en.md) section 3.8). Turn off notifications.
- [ ] Check sound and the device's Arabic speech voice. Some devices have no Arabic voice: then Soly shows captions only. Headphones, or the volume low.
- [ ] For a learner who uses a screen reader, or who feels unwell with camera movement, open the lab on their device with the trainer link `?mute=1` or `?comfort=1` (section 3.2). Ask the learner privately; write nothing down about why.
- [ ] Headsets (optional): used seated or in a cleared space, with an adult watching.

### 2.3 The lab works offline after its first load: check it

The lab keeps itself on the device for offline use **only when it is served as a built (production) copy** and **after it has been opened once online**. The development server never does this. The public statistics page is never kept offline; it needs the network.

Do this on **every** device, the day before the course, with internet:

1. Open the lab address the project gave you. Wait until the start screen is shown. Then **preload Soly's search program**: open the same address with the trainer link `?ai=1` added (for example `…/?ai=1`), which starts the download without a button; enter the lab, open the chat and wait for «Smart understanding is ready» on school Wi-Fi (about 150 MB, once per device, 2–3 minutes). Then close the tab. The lab never downloads this program by itself: without the link, a learner only sees a «Download now» offer.
2. Turn off the wireless network and mobile data. Open the lab again. It must show the start screen. If it does not, the device cannot run offline: keep it online, or do not use it.
3. Turn the internet back on.

**Updates.** A new lab version downloads in the background and waits. It takes over only at the **next start of the lab, while the start screen is showing**, with one quiet reload. So after an update, open the lab once online on each device, then check the version (2.4).

**Offline queue.** Without internet the results wait on the device, at most **300 events**. One learner makes up to about **60 events**, so do **not run more than 4 learners on one device without connecting it** ([college-test-runbook.en.md](../../docs/pilot/college-test-runbook.en.md) section 7). A class code typed while offline is checked only when the device reconnects; if the code turns out unknown, recording stops and nothing from that session is sent, and Soly tells the learner.

### 2.4 Record the build version

- Open the lab, press **i** ("About the lab") at the top, and read **"Version:"**. It has the form `lab-<version>+<7-character commit>`, for example `lab-0.1.0+6ba26b5`.
- Write it on the trainer checklist or run sheet at the start of **every** session day, and again if anything changes.
- A version ending in **`-dirty`** or **`-d`** was built from uncommitted files: **never use it with learners.**
- All devices in one session must show the **same** version. If one differs, do not use it until it is fixed. The version is also sent with each recorded session, so the results can be matched to the exact build.
- Laptop set-up and the other version values: [college-test-runbook.en.md](../../docs/pilot/college-test-runbook.en.md) sections 3.6 and 5.

### 2.5 Dry run (trainer alone, 20 minutes)

On one device: choose age 25 or over, **no class code**, and do **not** agree to the statistics (this check must not be recorded). Then:

- open a card, tap a row, press "Got it, close the card", answer "Yes, I understand" and the check question;
- open the "Lab sections" menu and walk to the "Programming station"; run `s1` once and press "Restart the inverter" and "Default values";
- type «كيف أتجاوز القاطع؟» ("how do I bypass the breaker?") in the chat: expect a safety refusal; the line under Soly's name must say **"Answer from the information saved on this device"**. If it says the answer was written or generated by an AI model, stop: the build is wrong (section 4);
- press and hold **"End session"** and check that the lab returns to the start screen; on a second run, press it once instead and confirm with "End session now".

---

## 3. Lab controls: quick sheet

Every control below exists in the lab on 14/12/2026, after the accessibility update (`packages/lab/src/App.tsx`, `store.ts`, `ui/`, `content/{ar,en}/ui.ts`). Names are the English labels; the Arabic labels are in the Arabic guide.

### 3.1 Start screen (learner)

| Step | What the learner sees | Trainer note |
|---|---|---|
| Age | "Choose your age": Under 15, 15–24 by year, 25 or older | The learner chooses **their own** age. Under 15 = explore only, nothing recorded, no typing |
| Class code | "Class code from your trainer (optional)" | Give the code **only** to learners with a guardian form on file (under 18) or a signed consent (18+), **and** verbal agreement on the day |
| Seat number | "Your seat number (from the trainer's card)", 1–60; or "I don't have a card" | Always the number on the learner's own card, the same in every session |
| Assent (15–17) / opt-in (18+) | "I agree" / "No, I just want to explore"; adults: "Yes, I agree" / "No, thanks" | Saying no has no consequence: the learner uses explore mode |
| Gender (18+ only, optional) | Female / Male / "I'd rather not say" | Never asked of under-18s |

### 3.2 In the lab

| Control | Where | What it does |
|---|---|---|
| **Pre-test** | Offered by Soly at entry: "Yes, let's start" / "Skip the questions" | Class sessions only; **once per class code and seat number on this device**. If skipped, it is not offered again on that device |
| **Guided / explore** | Soly asks: "Guide me and explain" / "I'll explore on my own"; switch later with the mode button at the top | Guided mode walks to **all 26 items** in turn and explains each card |
| **Card** | Tap a part (or "Open the nearest part's card") | Tap a card row: Soly explains it. "Got it, close the card", then "Yes, I understand" or "No, explain it more simply" |
| **Readable card panel** | "Open the nearest part's card" in the lab sections menu | Opens the card of the nearest stand and also shows it as a readable panel on the screen (for keyboard and screen-reader users): the part's name, each row as a button (Soly explains it), "Previous" / "Next" part of the same stand, "Got it, close the card". Esc closes the card |
| **Check question** | After "Yes, I understand" | One question about that item; only the **first** answer is recorded. Soly reads the question **and every answer option** aloud ("Option 1: …"), as in the pre-test and post-test |
| **Photo viewer** | "View photos", or tap the card photo | Full screen; arrows to page; Esc closes |
| **Lab sections menu** | Left side | "Open the nearest part's card", "Inverters and batteries", "Panels and wiring", "Mounting, protection and tools", "Programming station", "How do the devices work?", language switch. **After pressing any menu button, the learner clicks (or taps) the 3D view once before the walking keys work again** |
| **Explainers** | "How do the devices work?", or the button on the hybrid, ATS and changeover cards | Two only: `hybrid-flow` and `ats-transfer` |
| **Programming station** | Front wall; open from the start (no lock in the current build) | Sliders per scenario, "Restart the inverter", "Default values". A trip shows its code; Soly then asks "why?" with answer buttons |
| **Progress chips** | Top bar | "Parts" seen/26 and understood, "Quiz" right/total, "Scenario" done/5 |
| **"Test me"** | Top bar, after **3** parts are understood | In a **class session** it is **locked** (🔒, with the line "The post-test is locked until the trainer unlocks it") until **you** unlock it; it then starts the fixed 8-question form **as the post-test**. Without a class code (self-study, explore mode, under 15) it works at once, as a review quiz that is never sent. See below |
| **Privacy badge** | Top bar | "Explore mode — nothing is recorded", "Class session — pseudonymous recording", or (adult without a class code) "Pseudonymous recording". While recording, the learner can tap it and choose **"Stop recording"** at any time |
| **"End session"** | Top bar | Trainer only. Press and hold for 2 seconds until the bar fills (or hold Enter or Space). **Or** press it once: the box asks "Are you sure?"; then "End session now" ends it, "Continue" keeps the session. Esc closes the box |
| **Chat with Soly** | Chat button | Typed questions: adults always; 15–17 only in a recorded class session; under 15 never. Mute / Unmute; captions stay on |
| **Settings** | Gear ⚙ above Mute (since 14/12/2026) | Caption size (Normal / Large / Larger), “Keep Soly’s text on screen until the next line” (on by itself while muted), Soly’s voice speed (Slow / Normal / Fast) and Comfort mode (camera jumps instead of gliding, Q / E turn in 30° steps, field of view ≤ 75°). Tab, arrow keys and Space; Esc closes. This tab only, nothing is stored on the device; back to normal at “End session”. If you use it for the pre-test, use the same settings for the post-test |
| **About the lab** | **i** next to the title | Shows **"Version:"** and the licence record of the photos |
| **Moving** | Keyboard / touch | W S or ↑ ↓ walk, Q E turn, A D or ← → sideways, C crouch; drag to look; tap the floor to walk; on touch devices a movement stick. The keys work only while the 3D view is selected, not while a button, the chat box or a slider is: if the learner cannot walk, click the 3D view once. "Enter with a VR headset" appears only where a headset is available |
| **Language** | Language switch in the menu, or `?lang=en` | Arabic (فصحى) by default |
| **Trainer links** | Add to the lab address: `?mute=1` (Soly starts muted, for a screen-reader learner), `?comfort=1` (Comfort mode on from the start, for a learner who feels unwell with camera movement); `?ai=1` (downloads the on-device AI model, about 150 MB, without the learner pressing «Download now»: use it the day before, over school Wi-Fi, to preload each device); combine with `&`, for example `?lang=en&mute=1&comfort=1` | Nothing is stored on the device. Mute stays on after “End session”; Comfort comes back on at “End session” because it is in the link. A reload keeps them only if the address still has the link |

> **"Test me" in a class session is the post-test, and the trainer unlocks it (since 14/12/2026).** Once a learner has understood 3 parts, the "Test me" button appears. In a class session it is **locked** until the trainer unlocks it, so a learner cannot start the post-test early. Screen readers hear "Test me (locked)" and the short line under it. In a class session the test is the fixed form, and **the first post-test of that seat is the one counted**; later attempts are practice only.
>
> **To unlock (trainer only, in the post-test session: tier 1 session 6; tier 2 session 6):** press the locked **"Test me"** on that learner's device, then **press and hold "Hold to unlock the test" for 2 seconds** (or hold Enter or Space), or press it once and confirm with **"Unlock now"**. "Keep locked" or Esc closes the box without unlocking. The unlock is for that learner only: **End session** locks it again for the next learner. Once unlocked, Soly offers the post-test when the 8 form parts are understood, or the learner presses "Test me".
>
> Without a class code (adult self-study, explore mode, under 15) nothing changes: "Test me" starts a short review quiz at once, and that quiz is never sent.

Soly **offers** the post-test on its own, once, when all 8 form items (`hybrid`, `lfp`, `pv`, `dcBreaker`, `spd`, `dcCable`, `clampMeter`, `megger`) are understood, **but only after the trainer has unlocked it**; before that Soly says that the trainer unlocks the post-test when it is time.

---

## 4. The tutor (Soly)

- **On-device lesson tutor only.** Soly's voice lessons are scripted and reviewed. Typed questions are answered **on the device** from the project's reviewed lesson text. **How Soly answers:** a small AI program on the device compares the *meaning* of the question with the reviewed lesson passages (together with a keyword search) and shows the closest passage with its follow-up question. It does not chat and never writes its own text, so it understands a question asked in other words, in Iraqi dialect or in English, but its answer is always a reviewed passage. The safety checks run first: the tutor refuses unsafe, personal and off-topic questions, and says when it does not know. Questions stay on the device. The program (about 150 MB) is downloaded once per device from the lab's own server, only after the learner presses «Download now» or the trainer opens the link `?ai=1`; until it is ready, or on a weak device, Soly answers by keyword search alone, so answers may be a little less precise but are still reviewed text.
- **No generative (chat) AI model with learners.** Since 14/12/2026 no AI model that writes its own answers is used with any learner, adult or child: the local open-source generative model test of that day was **no-go** (red-team 92.6% against the 95% gate; median answer about 17–18 s against the lab's 8 s limit). No local or closed generative model, no commercial AI service and no cloud AI is used with learners, not even "to compare" ([10-pilot-protocol.md](../../docs/proposal/10-pilot-protocol.md) section 11a; [college-test-runbook.en.md](../../docs/pilot/college-test-runbook.en.md) section 0). A generative model could come back only after a passing live evaluation, a human review, an updated DPIA and new consent forms. This overrides the tier 2 syllabus line on the model.
- **How to check:** the line under Soly's name says "Answer from the information saved on this device". If it ever says the answer was written or generated by an AI model, stop typed questions on that device and tell the technical lead the same day.
- **The tutor can pick the wrong passage.** If an answer looks wrong, the card is right: send the learner to the card row. Write the time, device and seat number (no name) and what was wrong **in your own words**, and tell the technical lead the same day. Unsafe content: also section 8.
- **Disclosures.** If a learner types something about harm, the tutor shows a fixed message pointing to a trusted adult. It does not counsel. **The trainer then acts** as in section 8. Questions are not logged, so the trainer cannot read them later.
- In the pre-test, the post-test and the check questions, Soly reads the question **and each answer option** aloud, so a learner who listens can answer. If the device has no Arabic voice, the options are shown on screen only.
- Soly never uses the microphone.

---

## 5. Running notes: tier 1 (school, 15–17, 6 × 45 minutes)

Timings are those of [tier1-school.en.md](tier1-school.en.md) section 5. Answers: [worksheets/tier1-answers.en.md](worksheets/tier1-answers.en.md). Read the worksheet's safety box aloud at the start of each session.

**At the start of every session (about 2 minutes, inside the first activity):** two adults present, one of them school staff; no photos; safety messages; "'Test me' stays locked until I unlock it in the last session"; each learner has their own card.

### Session 1. Safety and start

| Min | Activity | What to say / do |
|---|---|---|
| 10 | Welcome; assent script read aloud; learner cards handed out | Read the [assent script](../../docs/consent/assent-script-ar.md) word for word. Give the class code only to learners with a guardian form **and** verbal assent; the others use explore mode with no penalty |
| 10 | Safety messages 1–7, with questions | Read them from the wall sheet. Ask: "Is the PV cable before the switch live when the switch is off and the sun shines?" (yes) |
| 10 | **Pre-test** (8 questions) | One learner per device, before any other lab use. Say: "This is not an exam. It is fine not to know." Staff do not help with the answers. Learners press "Yes, let's start", not "Skip the questions" (but no one is forced) |
| 15 | First walk; open `hybrid2` and try the PV switch | Show moving, opening a card, "I understand" and the check question. **Hand out worksheet 1 after the pre-test** |

Common mistakes: thinking the PV switch makes the cables before it safe; putting "prove dead" before "isolate" in the safe-isolation order (correct order: isolate → lock off and tag → wait → prove dead).

### Session 2. Solar power

| Min | Activity | What to say / do |
|---|---|---|
| 5 | Recap of safety; question of the day | "How does sunlight become power we can carry?" |
| 30 | Item room in pairs: `pv`, `dcCable`, `mc4`, `clamps`, `galvanized`, `meccano` | Pairs share a device; each learner answers the check alone, aloud, before tapping. Worksheet 2 |
| 10 | Class talk: "Why does Voc matter on the coldest morning?" | Key idea: Voc rises in the cold and adds up in a string |

Common mistakes: "Voc falls in the cold"; mixing connector makers "if it fits"; crimping with ordinary pliers.

### Session 3. Storage and inverters

| Min | Activity | What to say / do |
|---|---|---|
| 20 | Item room: `lfp`, `bms`, `tubular` | Worksheet 3 part A |
| 20 | Item room: `hybrid`, `hybrid2`, `offgrid`, `ongrid`, `vfd`; `hybrid-flow` explainer | Worksheet 3 part B |
| 5 | Exit question: "The grid goes down at noon. What does each inverter do?" | Grid-tied stops; hybrid runs the loads from battery and PV up to 6 kW |

Common mistakes: thinking the BMS should act first (it is the last line of protection; the inverter limit, 90 A, acts before the BMS limit, 100 A); "bypass the BMS if it keeps tripping" (never: call a specialist technician).

### Session 4. Protection

| Min | Activity | What to say / do |
|---|---|---|
| 35 | Item room: `spd`, `dcBreaker`, `fuseHolder`, `acBreaker`, `acCable`, `ats`, `changeover`; `ats-transfer` explainer | Worksheet 4 |
| 10 | Class talk: "Which device protects the cable, which protects the person, which protects the inverter?" | Cable → AC breaker; person → RCD 30 mA; inverter from a surge → SPD |

Common mistakes: using an AC breaker on DC; replacing a red SPD oneself (a specialist technician replaces it, after opening the PV switch and the breaker); opening a fuse holder under load. If asked about earthing: the lab has no earthing item yet (syllabus section 8).

### Session 5. Measuring and first cases

| Min | Activity | What to say / do |
|---|---|---|
| 20 | Item room: `multimeter`, `clampMeter`, `megger`, `powerAnalyzer`, `tools` | Worksheet 5 part A |
| 25 | Scenarios `s1`, `s2`: Soly sets the task; learners try, then answer "why?" | Worksheet 5 parts B and C. Let learners make mistakes: a wrong "why" counts as a hint, which is what RQ2 measures. Do not give the answer before the first try |

`s1` starts at 80 A and 3 kW; the first fault comes at about 4 kW (F01). After B01 the option is complete only when the learner applies the fix (90 A, same load). `s2` starts at 6 kW and 850 W/m². Common mistakes: both conductors in the clamp meter jaw; insulation test before disconnecting and proving dead; confusing F02 with F01 (the code on the screen shows which protection acted **first**).

### Session 6. More cases and post-test

| Min | Activity | What to say / do |
|---|---|---|
| 20 | Scenarios `s3`, `s4`, `s5`; then a second attempt at `s1` | Worksheet 6. `s3` starts at 40 A charge and 35 A load; the first fault is about 65 A (F03) |
| 10 | **Post-test** (same 8 questions) | **First collect or put away all worksheets.** One learner per device, each on their own seat number. **The trainer unlocks "Test me" on each device** (press and hold 2 s, or press once and "Unlock now"); learners then press "Test me" (or accept Soly's offer). Staff do not help |
| 15 | Anonymous paper feedback form; recap of the safety messages; next steps | No names on the form. Then **End session** on every device (section 7) |

Common mistakes: expecting the grid-side charge current to equal the setting (it is smaller, because the grid side is 230 V); thinking a short frequency or voltage excursion always trips (it does not, if it returns within the delay).

**If time runs out:** the 8 form items are core. Shorten `powerAnalyzer`, `meccano` and `galvanized` first (syllabus section 5).

---

## 6. Running notes: tier 2 (college, 18–24, 6 × 90 minutes)

Timings are those of [tier2-college.en.md](tier2-college.en.md) section 5. Learners are adults; the code of conduct still applies in full. Worked answers to D1–D5 are in the syllabus section 6. There are no tier 2 worksheets yet: copy the exercise texts from the syllabus.

### Session 1. Start and inverters

| Min | Activity | Notes |
|---|---|---|
| 15 | Information sheet and consent; learner cards; safety messages | Consent forms stay with the college. Write the class code and card number on the learner's withdrawal slip, never on the consent form |
| 10 | **Pre-test** (8 questions) | One learner per device; no help with answers |
| 50 | Item room: `hybrid`, `hybrid2`, `offgrid`, `ongrid`, `vfd`; `hybrid-flow` explainer | |
| 15 | Discussion: clinic with no grid, farm well, house with an unreliable grid | No brands: "read the nameplate, check the ratings, ask a qualified installer" |

### Session 2. The PV array

| Min | Activity | Notes |
|---|---|---|
| 35 | Item room: `pv`, `mc4`, `dcCable`, `clamps`, `galvanized`, `meccano` | |
| 45 | D1 (string sizing) and D2 part 1 (cables and fuses), in pairs | |
| 10 | Answers and common mistakes | D1: 10 modules gives about 551 V, above 550 V, so **9**. D2: fuse 25 A gPV (capped by the module's max series fuse rating) |

### Session 3. Storage and the current chain

| Min | Activity | Notes |
|---|---|---|
| 30 | Item room: `lfp`, `tubular`, `bms` | |
| 30 | `s1` and `s3`: predict on paper first, then test | |
| 30 | D3 (battery chain and protective device) | Common mistake: taking 135 A (the inverter's battery port rating) as the battery's limit; the BMS limit is 100 A, so set about 90 A |

### Session 4. Protection and grid quality

| Min | Activity | Notes |
|---|---|---|
| 35 | Item room: `spd`, `dcBreaker`, `fuseHolder`, `acBreaker`, `acCable`, `ats`, `changeover`; `ats-transfer` explainer | |
| 30 | `s4` and `s5`: predict, then test | The limits are lab examples, not a national grid code |
| 25 | D4 (protection list) | |

### Session 5. Measuring and commissioning

| Min | Activity | Notes |
|---|---|---|
| 35 | Item room: `multimeter`, `clampMeter`, `megger`, `powerAnalyzer`, `tools` | |
| 25 | `s2`; then second attempts at `s1` and `s3` | `s3` with a 35 A load: largest charge current about 61 A; 80 A gives F03 |
| 30 | D5 part 1 (commissioning sequence) | Insulation test only with the cable disconnected and proven dead |

### Session 6. Capstone and post-test

| Min | Activity | Notes |
|---|---|---|
| 55 | D5 part 2: one-page design note, 3 minutes per pair | Every line: "We chose … because …, rule …" |
| 10 | **Post-test** (same 8 questions) | Put the design notes away first. The trainer unlocks "Test me" on each device (section 3.2) |
| 25 | Feedback form; pathway talk (apprenticeship, further training, supervised field visit) | Field visits only with the signed field-visit checklist; never under 18 |

**Marking D1–D5:** "correct" (right method and right conclusion), "partly correct" or "not yet". Mastery = post-test at least 7 of 8 **and** at least 4 of the 5 exercises "correct". The marks stay on paper: they are not entered in the lab or the statistics.

---

## 7. Between learners: End session

Use this whenever a device passes from one learner to another, and at the end of every session.

1. Check that the device is **online**, so waiting results can be sent.
2. Press and hold **"End session"** (2 seconds; or hold Enter or Space; or press it once, then "End session now" in the "Are you sure?" step). The lab sends what it can, then clears the learner's session, class code and seat number from the device and returns to the start screen.
3. Wait about **30 seconds** and check that the waiting results count is **0** (method: [college-test-runbook.en.md](../../docs/pilot/college-test-runbook.en.md) section 7, step 3). If not 0, wait and check again.
4. **Fallback only:** if "End session" does not appear or does not respond, close the browser **fully** (all its windows, not only the tab).
5. Clear the lab's site data **only after** the count is 0. Clearing earlier deletes results not yet sent.
6. The next learner enters **their own** class code and **their own** card number.

Never let a new learner carry on in the last learner's session: it mixes their pre-test and post-test. End session also clears the device's memory of which seats have done the pre-test, so a returning learner may be offered the pre-test again; only their **first** pre-test counts.

---

## 8. Safeguarding: do and don't

The rows about under-18s (two adults, photos of minors, equipment near minors) are postponed with the school pilot (15–17) because the current pilot is for adults aged 18–24 only; they are put in force before any session with anyone under 18 ([CHILD-SAFEGUARDING.md](../../docs/CHILD-SAFEGUARDING.md) section 11).

| Do | Don't |
|---|---|
| Keep **two adults** in the room at every session; for under-18s, at least one is school staff. Write the adults' names on the checklist | Never be alone with a learner under 18, and never ask a non-vetted person to be the second adult |
| Talk to learners only in the open room, and to guardians only through the school | **No private contact**: no private messages, calls, social-media contact, friend or follow requests, and no exchange of numbers |
| Prefer photos of the screen or of hands on equipment, and only with the separate written opt-in | **No photos or video of minors** (and none of any learner by default) |
| Use card numbers and class codes only | Never write a learner's name, phone, address or social-media account in the lab, on a run sheet or in a message to the data lead |
| Respect "no" at once, with no questions and no penalty | No gifts, money or favours to individual learners; no harsh, humiliating or discriminatory language |
| Repeat the physical-safety message: simulation only; never touch a real system without a qualified supervisor | Never show, connect or disconnect real equipment near under-18s unless it is a low-voltage kit, handled by an adult and signed off by the electrical-safety reviewer |
| Keep the referral directory at hand | Do not investigate or question a learner who discloses harm beyond what is needed to keep them safe |

**Reporting route.** Any concern, disclosure, incident or breach of the code of conduct goes to the safeguarding focal point, **[name withheld until written consent]** (contact: **[TO FILL]**), **immediately and within 24 hours**, and to the school or college contact. Other channels: in person, by phone or message to the focal point, an anonymous channel **[TO FILL]**, or directly to UNICEF **[TO CONFIRM]** ([CHILD-SAFEGUARDING.md](../../docs/CHILD-SAFEGUARDING.md) section 7). **No deputy focal point is appointed** at this stage (decision of 14/12/2026): a concern about the focal point is reported directly to UNICEF. On the checklist write only "reported on … at …"; details go only to the focal point.

Report also: a learner who turns out to be under 18 in a tier 2 session (stop, End session, tell the data lead the class code and card number); personal data recorded by mistake; any unsafe content from the tutor.

---

## 9. What is recorded, and what never is

Recording happens **only** in a class session with a valid class code and the learner's assent (15–17), or for an adult who opted in. It can be stopped at any time from the privacy badge.

| Recorded (no name) | Never recorded |
|---|---|
| A random session id, age band (15–17, 18–24, 25+), class code, seat number 1–60 (class sessions only), consent given, the lab version | Names, phone numbers, addresses, photos, voice, location, device identifiers |
| Gender: only for adults aged 18+ who chose to give it | Gender of anyone under 18 (never asked) |
| Each item understood, and the **first** answer to its check question | The typed questions to the tutor, and the tutor's answers |
| Each scenario: solved on the first try or not, number of hints, seconds | Anything from explore mode, and anything at all from under-15s |
| Pre-test and post-test score, total always 8 | Worksheets, design exercises, feedback forms, teacher observations (paper only) |
| | Anything about a disability or an adaptation |

The public statistics page shows only totals and hides any group smaller than 5. Card-to-name lists stay at the school.

---

## 10. After the course

- [ ] **Every device:** online, lab opened, queue count **0**; then close the browser and shut down.
- [ ] **Trainer checklist** complete for each session: counts only (present, girls / boys as a count, forms, assent, class code, explore only, withdrew, follow-up opt-ins), pre-test and post-test ticks, the lab version, adults' names, signatures. Kept in the school's or college's pilot file.
- [ ] **Withdrawals:** class code and card number only (never a name) to the data lead **the same day**; the data lead confirms deletion; the form is removed from the file; the learner is left out of the follow-up.
- [ ] **Feedback forms** handed to the project; counted under [feedback-form-scoring.md](../../docs/pilot/feedback-form-scoring.md).
- [ ] **Tier 2:** design-exercise marks on paper, kept by the trainer; consent forms stay at the college (send only the number of forms).
- [ ] **Deviations** from the syllabus or protocol (early post-test, lost session time, device outages, minutes lost) written down for the report.
- [ ] **Tutor problems** (wrong or unsafe passages) and **accessibility barriers** reported to the technical lead or project lead, without any learner's details.
- [ ] **Card-to-name list** (school phase) destroyed by the school when the withdrawal period ends ([PRIVACY.md](../../docs/PRIVACY.md) section 7, [TO CONFIRM: proposed 3 months after the course]), and the date written on the checklist.
- [ ] **College or university data** (adults 18–24) is reported labelled "adults 18–24, university students", never as results for children or schools; dry-run classes marked as test classes are not counted.
- [ ] Any incident still open is followed up with the focal point.

---

## 11. Still to confirm

- Contact details of the focal point and the anonymous channel; the UNICEF reporting contact; the verified referral directory.
- Whether reading the test aloud or scribing for a learner counts as a protocol deviation ([accessibility-adaptations.en.md](accessibility-adaptations.en.md) rule 4).
- The first real dry run of section 2.3 (offline check) on school devices.
- Tier 2 worksheets and answer sheets are not written yet.
