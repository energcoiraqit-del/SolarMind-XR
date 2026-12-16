# Accessibility adaptations for trainers (tiers 1 and 2)

**Status:** draft v0.1, 14/12/2026. English version; the Arabic version is [accessibility-adaptations.ar.md](accessibility-adaptations.ar.md). Licence: CC BY 4.0 ([../LICENSE.md](../LICENSE.md)). Based on the lab as it is on 14/12/2026 and on the code audit in [docs/ACCESSIBILITY.md](../../docs/ACCESSIBILITY.md) (finding numbers A-01 to A-25). **Not yet tested with learners with disabilities**: no user testing has been done, and no formal accessibility audit. Applies to [tier1-school.en.md](tier1-school.en.md) and [tier2-college.en.md](tier2-college.en.md).

This sheet uses **only features that exist in the lab today**. Where the lab cannot yet support a need, it says so and gives a classroom workaround. Planned fixes are listed in [docs/ACCESSIBILITY.md](../../docs/ACCESSIBILITY.md); none of them is promised here.

## 1. Rules for every adaptation

1. **Ask the learner, privately and simply:** "Is there anything that would make the lab or the class easier for you?" The learner knows best. Do not ask about a diagnosis.
2. **Write nothing down about a disability.** Not in the lab, not next to a card number, not in the session report. The lab never asks about disability, and the project does not collect it ([PRIVACY.md](../../docs/PRIVACY.md)). If the project later wants counts of adaptations, this needs a decision and a DPIA update first [TO CONFIRM].
3. **The same learning outcomes for everyone.** Adapt how the learner sees, hears, moves or reads, not what they must understand.
4. **Fair tests.** On the fixed 8-question pre-test and post-test, any help a learner gets must be **the same at pre and post**, must not hint at the answer, and must be agreed with the pilot-protocol owner before the cohort starts [TO CONFIRM: whether reading aloud and scribing count as protocol deviations under [10-pilot-protocol.md](../../docs/proposal/10-pilot-protocol.md)]. The lab does not time the form; the 10 minutes in the session plan can be extended.
5. **Safeguarding still applies.** A helper sitting with a learner is a peer or a project adult in the open room, never alone with an under-18 ([CHILD-SAFEGUARDING.md](../../docs/CHILD-SAFEGUARDING.md) section 11, in force before any session with under-18s).
6. **Report barriers** you meet (without any learner's details) to the project lead, who adds them to [docs/ACCESSIBILITY.md](../../docs/ACCESSIBILITY.md).

## 2. Lab features you can use today

| Feature | How to use it | Helps |
|---|---|---|
| **Captions** | Everything Soly says is also shown as text on screen | Hearing loss; noisy rooms; reading along |
| **Chat history** | Captions disappear after a few seconds unless “Keep Soly’s text on screen until the next line” is on (see Settings), and every line stays in the chat: open the chat to read it again at the learner's pace | Hearing loss; reading difficulty; slow readers |
| **Voice** | Soly reads lessons, the card rows, each check question and each quiz question aloud with the device's own speech voice, then says "Choose the answer." and reads **every answer option** ("Option 1: …") | Low vision; reading difficulty |
| **Mute** | Mute button. Captions continue, and while Soly is muted each caption stays on screen until the next line. For a screen-reader learner, open the lab with the trainer link `?mute=1` (for example `…/?mute=1`, or `…/?lang=en&mute=1`): Soly starts muted, nothing is stored on the device. Mute stays on after “End session” but not after a page reload, so keep the link (D-2) | Hearing aids with feedback; shared rooms; screen-reader users |
| **Settings** (gear ⚙ above Mute, since 14/12/2026) | A small pop-over: **caption size** (Normal / Large / Larger), **“Keep Soly’s text on screen until the next line”** (on by itself while Soly is muted), **Soly’s voice speed** (Slow 0.8 / Normal / Fast 1.2) and **Comfort mode**. Works with Tab, arrow keys and Space; Esc closes it. Applies to this browser tab only, stores nothing on the device, and goes back to normal at “End session” (D-1, D-3) | Low vision; hearing loss; reading difficulty; slow readers; motion sensitivity |
| **Guided mode** ("Guide me and explain") | Soly walks the learner to all 26 parts in order, opens its card and explains every row, then asks "Did you understand the specs of …?" with on-screen buttons. No pointing or walking needed | Limited hand use; low vision; learners new to 3D |
| **"No, explain it more simply"** | Button after each card; Soly gives a simpler explanation and asks again | Reading difficulty; anyone |
| **Re-teaching after a wrong answer** | Soly explains the card row again; the learner can choose "Explain the topic to me again" and can retry the question | Reading difficulty; anyone |
| **Tap a card row** | Soly explains that row aloud | Reading difficulty; low vision |
| **Zone menu** ("Lab sections") | HTML buttons that walk the learner to a section automatically | Limited hand use; low vision |
| **"Open the nearest part’s card"** | A button in the zone menu that opens the card of the nearest part and shows it as a readable on-screen panel: the part name, each row as a button Soly explains, Previous / Next, and "Got it, close the card". Esc closes the card (A-01, A-02) | Limited hand use; keyboard and screen-reader users |
| **Keyboard walking** | W/S or arrows to walk, Q/E to turn, A/D to step sideways, C to crouch. Answer buttons, the zone menu, station sliders and dialogs work with Tab and Enter and show a clear focus outline | Limited hand use (keyboard users) |
| **Touch joystick with tap-to-step** | On phones and tablets, tapping steps forward; no dragging needed | Limited hand use on touch devices |
| **Confirm "End session"** | Hold for 2 seconds with the mouse or touch, or hold Enter or Space; **or** press once, then "End session now" in the "Are you sure?" step (A-04) | Trainers; shared devices |
| **Photo viewer** | Tap the photo on a card to see it full screen; arrows to page; Tab stays inside; Esc closes | Low vision |
| **Browser zoom** | The interface allows zoom (no zoom lock); the start screen reflows down to 320 px wide, and inside the lab the menus, chat and question card stay usable at 200 % zoom and at 320 px wide (checked in a browser on 14/12/2026; the chat scrolls if it does not fit). Soly's on-screen caption also grows with the browser's own font-size setting (A-18, A-24) | Low vision (HTML parts only, see section 3) |
| **Reduced motion / Comfort** | The interface and the 3D camera follow the device's "reduce motion" setting. **Comfort mode** in Settings (or the trainer link `?comfort=1`) does the same for learners who have not set it: the camera jumps to a place instead of gliding, Q / E turn in 30° steps, and the field of view stays at 75° or less (D-3, A-21) | Motion sensitivity |
| **Crouch** | Brings low items such as batteries to eye level | Seated learners; low vision (move closer) |
| **Language** | Arabic (فصحى) by default; English with `?lang=en` | Learners who read English better |
| **VR** | Teleport movement, controllers or hand tracking; seated use recommended | Optional only; not tested for accessibility |

## 3. What is not yet supported (say this honestly to learners and partners)

- **Screen readers cannot read the wall signs or the station screen**: they are drawn inside the 3D scene. The open card has a readable panel (A-02), and Soly's replies are announced to screen readers (A-03). The lab has not yet been tried with a real screen reader. **A blind learner cannot yet use the lab alone.**
- **Card text in the 3D scene does not get bigger with browser zoom or text settings**; only walking closer makes it bigger. The readable card panel (A-02) does grow with browser zoom.
- **Settings are not remembered** after a page reload or at “End session” (by design: nothing is stored on the device). Use the links `?mute=1` and `?comfort=1` for a learner who needs them every time. (`?ai=1` is a third trainer link, for preloading the AI model over school Wi-Fi; see the trainer guide.)
- **No sign language** support.
- **Speech depends on the device having an Arabic voice**; some devices show captions only.
- **Single-letter keys (W A S D Q E C) are active while the 3D scene or the page has focus** (A-06): learners who use speech input may make the view walk or crouch by accident.
- **Comfort mode has no vignette and no seated-height setting yet**; the VR headset comfort check is still to do (A-21).
- **The design exercises (tier 2) are on paper**; no accessible digital version exists.

## 4. Adaptations by need

### 4.1 Low vision

| When | What to do |
|---|---|
| Before | Give the learner the **largest screen** available (laptop rather than phone). Seat them away from window glare. Turn screen brightness up. Check that the device has an Arabic speech voice |
| Item room | Start in **guided mode**: Soly brings the card and reads every row. Tell the learner to walk close to a card or crouch to make it bigger. Tap the card photo for the full-screen viewer. Use browser zoom (Ctrl and +) for the buttons and chat; it does not enlarge the cards. In Settings (gear ⚙) choose **Larger** for Soly’s caption |
| Scenarios | The station sliders show the value as text beside the slider; read the station screen numbers aloud if the learner asks (the screen is part of the 3D scene) |
| Pre/post test | Soly reads the question and every option aloud ("Option 1: …"). If the device has no Arabic voice, the trainer reads the question and options **exactly as written**, in the same way at pre and post [TO CONFIRM, rule 4] |
| Paper work (tier 2 design exercises, worksheets) | Print in large type (at least 16 point) [TO CONFIRM with the worksheet author]; allow a calculator with large keys |
| Blind learners | Not supported for independent use (section 3). The learner may follow a sighted partner, with Soly's voice reading the cards, and answer aloud; class talk and oral explanation by the trainer carry the learning. Handling **unpowered, disconnected** sample parts (for example a cable piece or a connector) would help, but it is **not in the current rules** and needs the electrical-safety reviewer's written approval first [TO CONFIRM] |

### 4.2 Hearing loss

| When | What to do |
|---|---|
| Before | Seat the learner where they can see the trainer's face and the board. Give the **safety messages in print** (tier 1 section 3, tier 2 section 3). If the learner uses a sign-language interpreter, the interpreter can join the class [TO CONFIRM: budget, and safeguarding vetting of the interpreter as a representative] |
| In the lab | Captions are always on. The learner may **mute** Soly. In Settings (gear ⚙), choose a **larger caption** and turn on **“Keep Soly’s text on screen until the next line”** (on by itself while muted). The chat keeps every line too |
| Class talk | One speaker at a time; face the class; write key words and numbers on the board; repeat other learners' questions before answering |
| Pre/post test | No change needed: the question and options are on screen |
| Not supported | Sign language in the lab |

### 4.3 Limited hand use

| When | What to do |
|---|---|
| Before | Ask which works best: keyboard, mouse, touch or a helper. Give a laptop with a keyboard to keyboard users, or a tablet with tap-to-step to touch users |
| Item room | Use **guided mode** and the **zone menu**: they cover all 26 items without pointing. "Open the nearest part’s card" opens a card by keyboard, and Esc closes it (A-01). If the learner needs a click they cannot make, a partner or the trainer clicks **only what the learner says**, and the learner answers the check question themselves |
| Scenarios | Station sliders and buttons work with Tab, arrow keys and Enter |
| Speech input | Warn the learner that saying single letters may move the view (A-06); dictating whole answer labels ("Yes, I understand") is safer |
| Pre/post test | Answer buttons work by keyboard. If a helper presses for the learner, the helper presses exactly the option the learner names, with no comment, the same way at pre and post [TO CONFIRM, rule 4] |
| Paper work (tier 2) | Oral answers or a scribe who writes exactly what the learner says; marked the same way as written work |
| VR | Needs controllers or hand gestures; not recommended unless the learner wants to try, seated |

### 4.4 Reading difficulty

| When | What to do |
|---|---|
| Before | Pair the learner with a calm partner for the item room (pairs are allowed outside the tests, [10-pilot-protocol.md](../../docs/proposal/10-pilot-protocol.md) section 6, point 5). Have the glossary ([docs/GLOSSARY.md](../../docs/GLOSSARY.md)) printed for terms |
| Item room | Keep the **voice on**. Use guided mode. In Settings (gear ⚙), choose **Slow** voice speed and turn on **“Keep Soly’s text on screen until the next line”**. After each card, the learner can choose **"No, explain it more simply"**. Tapping a row makes Soly explain it. Use the chat history to re-read at their own pace |
| Check questions | Soly reads the question and every option aloud. If the device has no Arabic voice, the trainer or partner may read the options |
| Pre/post test | As for low vision: Soly reads the question and options; if the device has no Arabic voice, the trainer reads them exactly as written, the same way at pre and post, with no hints [TO CONFIRM, rule 4]. Keep the same Settings (voice speed, caption) at pre and post. Allow more time |
| Paper work (tier 2) | Read the exercise aloud; allow oral answers; mark the method, not the spelling |
| Typing questions to the tutor | Tier 2 adults may type free questions; this needs reading and typing. Suggest asking the trainer instead. For under-18s free text is off in every case |

### 4.5 Shared devices

| When | What to do |
|---|---|
| Before | Charge all devices; check the speech voice; set volume low, or one pair of headphones per learner. Give devices with bigger screens or keyboards to learners who need them (sections 4.1 and 4.3) |
| Pre/post test | **One learner per device**, each with their own card number ([10-pilot-protocol.md](../../docs/proposal/10-pilot-protocol.md) section 6, point 5). The pairing of pre and post uses the class code and card number, so a learner may take the post-test on a different device |
| Item room and scenarios | Pairs may share a device. Agree who taps and who reads; swap halfway. Each learner answers the check questions in turn aloud before tapping |
| Between learners | The trainer presses and holds **"End session"** (or holds Enter or Space), or presses it once and then "End session now". This sends waiting results if the device is online and clears the learner's class code and card number from the device. Never let a new learner carry on in the last learner's session: it mixes their pre and post results. Results that could not be sent stay on the device and are sent later; they carry no names |
| Learners without a card | Use explore mode: nothing is recorded |
| Hygiene | Wipe touch screens, keyboards and any headset between learners; seated use for headsets, with an adult watching ([headset-test.en.md](../../docs/deploy/headset-test.en.md)) |

## 5. Summary

| Need | Support today | Main gap |
|---|---|---|
| Low vision | Partly: voice, guided mode, photo viewer, zoom for the interface | Cards in the 3D scene do not enlarge (the readable panel does); wall signs and the station screen are in the 3D scene only |
| Blindness | **Not supported** for independent use | Wall signs and the station screen not available to screen readers; not tried with a real screen reader |
| Hearing loss | **Good**: captions (size and hold in Settings), chat history, mute | No sign language |
| Limited hand use | Partly: keyboard, tap-to-step, guided mode, zone menu | Single-letter keys while the scene has focus (A-06) |
| Reading difficulty | Partly: voice, simpler explanation, re-teaching, chat history | No simplified-text mode (voice speed and caption hold are in Settings) |
| Shared devices | **Good**: one learner per device for tests, End session, explore mode | Not yet tried in a real class |
