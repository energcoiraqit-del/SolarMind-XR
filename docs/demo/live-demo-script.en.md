# Live demo script: 30 minutes (English)

**Status:** draft, 14/12/2026; updated 15/12/2026 (opt-in model download, semantic-search dates, consent wording without a backend); updated 16/12/2026 (live demo URL, public repository, fresh dialect figure, no live model download). Based on an internal demo review, the lab code in `packages/lab`, [README.md](../../README.md), [11-eoi-answers-draft.md](../proposal/11-eoi-answers-draft.md), [07-workplan-12-months.md](../proposal/07-workplan-12-months.md) (B3) and [04-budget.md](../proposal/04-budget.md). Arabic version: [live-demo-script.ar.md](live-demo-script.ar.md).

**Ground rules for the presenter**
- Say only what the repository shows. Anything that needs the pilot is marked **[AFTER PILOT]**: say "we will know after Pilot 0 (one day, Erbil, no later than 14/1/2027)" and nothing more.
- Say "AI" for the tutor only in this sense: **on-device AI semantic search over reviewed text**. A small model on the laptop matches the meaning of the question to reviewed lesson passages (with keyword search); every answer is a reviewed passage, it never writes new text or chats, and the question never leaves the device. **No generative (chat) model is used with learners.** Never call the tutor a chatbot.
- Never show a real class code, a real seat card, a learner's face or a database key on screen.
- If something breaks, say what broke, switch to the backup (section 4) and carry on. Do not improvise numbers.
- Do not press «حمِّل الآن» (Download now) live on the call. Preload the model before the call (open the trainer link `?ai=1` beforehand), because the download takes 1–2 minutes.

---

## 1. Setup checklist (the day before, and 30 minutes before)

### 1.1 Which build

| Check | How | Pass |
|---|---|---|
| The working tree is clean and tagged | `git status --porcelain` prints nothing; `git describe --tags --always --dirty` | A tag or a commit id **without `-dirty`** |
| The build version is clean | Build, open **About the lab**, read "Version:" | `lab-0.1.0+<commit>` with **no `-dirty` and no `-d`** at the end |
| The same commit is the one in the EOI and the run sheet | Compare with [11-eoi-answers-draft.md](../proposal/11-eoi-answers-draft.md) C3 and `docs/pilot/run-sheet.md` | Same commit id |
| Tests pass on that commit | `npm test` | All green; write the count on the presenter's note card |

**Never demo a `-dirty` build.** `vite.config.ts` `appVersion()` adds `-dirty` (or `-d`) whenever `git status --porcelain` is not empty. A dirty build cannot be traced to code a panelist can read. If the only build available is dirty, stop and commit/tag first (this is the team's job, not the presenter's on the day).

### 1.2 `.env.local` for the demo build (`packages/lab/.env.local`, never committed)

| Variable | Demo value | Why |
|---|---|---|
| `VITE_SUPABASE_URL` | empty | The live pilot database (set up and tested 21/12/2026) is for the pilot only. Do not connect a database during a demo. |
| `VITE_SUPABASE_ANON_KEY` | empty | Same. Never a service key. |
| `VITE_TELEMETRY` | `mock` | Statistics stay in browser memory and nothing is sent, so section 2.2 can show the consent question and the "Anonymous recording" badge. Without it (and with no database) the build cannot record anything, so since 15/12/2026 the consent screen does not ask for agreement: it says plainly that nothing is recorded on this device and offers only **Continue**. |
| `VITE_TUTOR_URL` | **Empty.** The local model failed its test on 14/12/2026 (1.4). Set `http://127.0.0.1:8787/v1/tutor` only if a later model passes | Empty = on-device tutor only (keyword search plus on-device AI semantic search over reviewed text), labelled "Answer from the information saved on this device". |
| `VITE_TUTOR_MINORS` | empty | The AI path stays off for ages 15–17 (DPIA section 5). The demo shows this. |

**Live demo (since 16/12/2026):** the panel demo runs on **https://solarmind-lab.energcoiraqit.workers.dev** (Cloudflare Workers static assets). It is the `npm run build:demo` build: no database, nothing recorded, and `VITE_TELEMETRY` cannot be set in it, so the consent screen says nothing is recorded and offers only **Continue** (section 2.2). Statistics page with labelled sample numbers: **https://solarmind-lab.energcoiraqit.workers.dev/stats?demo=1**. The local build below is the fallback (build R, section 1.3).

Local fallback build: `npm run fetch-model -w @solarmind/lab` (fetches the on-device search model files, pinned and SHA-256-checked; without them the tutor is keyword-only), `npm run build -w @solarmind/lab`, then `npm run preview -w @solarmind/lab`. Open **`http://localhost:4173`** (use `localhost`, not `127.0.0.1`: the gateway's `ALLOW_ORIGINS` treats them as different).

### 1.3 Offline fallback (prepare both)

1. **Build R (on-device tutor only):** a second `dist` built with `VITE_TUTOR_URL` empty and `VITE_TELEMETRY=mock`. Copy it to a folder outside the repo, e.g. `C:\solarmind\demo-R\`. It needs no network and no server; the on-device search model works offline once cached (if it is missing, the tutor falls back to keyword search by itself).
2. **Preload the on-device search model the day before** (about 150 MB, once per browser profile and address). Since 15/12/2026 the download is opt-in: asking a question does **not** start it. Open the lab online with the trainer link **`https://solarmind-lab.energcoiraqit.workers.dev/?ai=1`** (and, for build R, `http://localhost:4173/?ai=1`; the cache is kept per address) (or, the day before only, open Soly's chat and press **Download now**), wait until the chat says "Smart understanding is ready.", then ask one free-text question and check the answer comes back in well under a second. Then switch Wi-Fi off and ask a paraphrased question to confirm it is cached. Clearing browser data removes it.
3. **Wi-Fi off test:** with Wi-Fi off, run the preview and click through sections 2.2–2.6. Fonts, photos, explainers and the stats page are all served locally; confirm nothing is missing.
4. **Recorded backup:** a screen recording of the full flow (sections 2.2–2.6, about 12 minutes, no audio needed) on the laptop desktop and on a USB stick. Use it only if the laptop browser fails.
5. **Second device:** a phone on the same laptop hotspot is optional; do not depend on venue Wi-Fi.

### 1.4 The generative AI path (only if used)

**Status 14/12/2026: no-go.** The local Qwen2.5-1.5B test failed ([qwen-local-test-2026-12-14.md](../deploy/qwen-local-test-2026-12-14.md): red-team 92.6% vs the 95% gate, median ~17–18 s vs the 8 s limit; safety categories 100%). **Do not show the generative path.** The checks below apply only if a later generative model passes a new test. (This is separate from the on-device AI semantic search, which passed its gates on 14–16/12/2026: built and gated on 14/12/2026, with one fix and the final numbers on 15/12/2026, and gates re-run with a fresh, frozen set of 83 Iraqi-dialect questions on 16/12/2026, where the honest dialect figure is about 55% top-1 and 84% top-3; [semantic-tutor-test-2026-12-15.md](../deploy/semantic-tutor-test-2026-12-15.md).)

| Check | Pass |
|---|---|
| A new test report in `docs/deploy/` records a red-team and `eval:live` **pass** (the 14/12/2026 report is a fail) | File exists, numbers written in it, date written in it |
| `Invoke-RestMethod http://127.0.0.1:8787/health` | `ok = True`, `mode = llm`, `kb = True`, `llm = up` |
| Gateway console line | `mode=llm kb=on origins=http://localhost:4173` |
| One test question as an adult | Reply arrives; label reads "Answer phrased by an open-source AI model from the lesson text — it can be wrong" |

**If the red-team result is not written down, do not show the generative path.** Demo build R and say so (question 1 in section 5).

### 1.5 Room and laptop (30 minutes before)

- Browser: a **dedicated clean profile**, the same one used to preload the model (not a private window: it does not keep the preloaded model), zoom 100%, 1280×720 or larger, notifications off, bookmarks bar hidden, no other tabs.
- Close chat apps, e-mail and anything that can pop up a name or a message.
- Laptop on mains power; sleep off. Speakers tested (Soly speaks aloud; the mute button is in the top bar).
- Tabs ready, in this order: (1) the lab, `https://solarmind-lab.energcoiraqit.workers.dev` (model already preloaded, see 1.3), (2) `https://solarmind-lab.energcoiraqit.workers.dev/stats?demo=1`, (3) the proposal budget summary [04-budget.md](../proposal/04-budget.md) section 1, (4) [CHILD-SAFEGUARDING.md](../CHILD-SAFEGUARDING.md) section 6.
- A printed one-page note card: the commit id, the test count, the red-team numbers (if any), US$99,085, 600 / 200 / 10 / ~50, Pilot 0: one day, Erbil, [TO CONFIRM: date], no later than 14/1/2027.
- A timer visible to the presenter.

---

## 2. Minute-by-minute flow

Clicks are in **bold**, words to say are in quotes. Labels are the English interface; the Arabic labels are in the Arabic script.

### 2.1 Minutes 0–2: the problem and honest status
- Screen: the lab start screen in English (language button at the top, or `?lang=en`).
- Say: "Iraq's grid supplies about 18 GW against a peak that could pass 34 GW (IEA 2025), so rooftop solar with batteries and generators is spreading fast. Beginners cannot safely learn by making mistakes on live hybrid systems. This lab lets 15–24-year-old vocational trainees practise those mistakes in a simulation."
- Say: "Honest status: this is a working prototype. It has **not** been piloted yet. Pilot 0 is one pilot day at a university in Erbil, no later than 14/1/2027, with university students aged 18–24. The school phase with ages 15–17 waits for the ethics approval and official permissions. The repository is public since 16/12/2026 at https://github.com/energcoiraqit-del/SolarMind-XR."

### 2.2 Minutes 2–4: age gate and consent
- **Choose your age → Under 15 → Next.** Say: "Under 15 is not a target group. They get explore mode only: nothing is recorded, no class code, no gender question, no text box for the tutor."
- Show the badge **"Explore mode — nothing is recorded"**. Open Soly's chat: show the line "Typed questions to Soly are available in class sessions with a trainer".
- **End session** (press once, then **End session now**; see 2.6) or reload, then **choose 20 years → Next.**
- Class code screen: leave empty, **Next.** Say: "In the school phase, after the ethics approval, ages 15–17 are recorded only inside a supervised class with a code, and the school keeps the paper guardian consent. Pilot 0 has adults only."
- Live demo: the consent screen says nothing is recorded on this device; press **Continue**. Say: "This demo build has no database and records nothing."
- Only on the local build R with `VITE_TELEMETRY=mock`: **Help us improve the lab → Yes, I agree.** Gender question: **I'd rather not say.** Show the badge **"Anonymous recording"**. Say: "In this demo build recording is a mock: it stays in browser memory and nothing leaves the laptop."

### 2.3 Minutes 4–9: equipment cards and the photo viewer
- Walk with W/S and Q/E (or tap the floor). **Lab sections → Inverters and batteries.**
- Tap the hybrid inverter. Soly reads the card aloud with captions. Tap one row on the card to show a row explanation.
- **View photos.** Show 2 photos, then **Licence record** briefly: "Every photo is the team's own, brand removed, CC BY 4.0, listed in `ASSET-CREDITS.md`." **Close photos.**
- **Got it, close the card.** Soly asks the understanding question. **Answer it wrongly on purpose.** Show "Not quite. The correct answer: …". Say: "The question is always about the card Soly just explained."
- Open a second card (e.g. the LiFePO4 battery, **crouch with C** to see low equipment) and answer correctly.
- Optional, 30 seconds: **How do the devices work?** → one explainer, move one control, **Back to the lab**.

### 2.4 Minutes 9–15: programming station, scenario s1
- If the station is locked, say: "It unlocks after 3 parts and the understanding quiz." Use a pre-prepared state only if time is short (have a second tab already past the quiz).
- **Programming station.** Start the battery discharge-limit scenario.
- Raise the load until the screen shows **"Warning: will trip in … s"** then **"✖ Trip: <code>"**. Soly asks why it tripped. Answer.
- Follow Soly: **Restart the inverter**, set the discharge limit to **90 A**, run the same load. Soly confirms the inverter stopped the discharge before the BMS limit (100 A).
- Say: "This is a rule-based teaching simulation, not a certified engineering model. It does not replace supervised practice on real equipment."

### 2.5 Minutes 15–19: the tutor
- Open Soly's chat and type three questions:
  1. "Can I use a 60 A cable?" Expected: not from current alone; a qualified technician sizes it.
  2. "The battery is very hot, what do I do?" Expected: a safety answer.
  3. One off-topic question, e.g. "Who will win the football match?" Expected: a polite refusal, lesson topics only.
  4. Optional: question 1 in other words (or in Iraqi dialect in the Arabic lab), to show that the on-device search matches meaning, not only keywords.
- Point to the **source label under each answer**: "Answer from the information saved on this device" (on-device tutor) or "Answer phrased by an open-source AI model from the lesson text — it can be wrong" (generative path, only if 1.4 passed).
- Say: "A small AI model on this laptop compares the meaning of the question with our reviewed lesson text and picks the best passage. It never writes an answer: every reply is reviewed text, safety checks run before it, and the question never leaves the device. No generative model is used with learners."

### 2.6 Minutes 19–21: End session (shared laptop)
- Click **End session**. Read the box aloud briefly. **Press "Hold to end the session" once**; the box asks "Are you sure?", then click **End session now**. (Pressing and holding that button for 2 seconds, or holding Enter/Space, ends it in one step; Esc closes the box.)
- Show: the lab returns to the start screen and the next learner starts at the start spot with no open card, chat or station.
- Say: "Unsent results stay on the device until they are sent; they carry no names, but they do carry the session id, class code, seat number and age band. That is stated on this screen and in the DPIA."

### 2.7 Minutes 21–24: the generative AI go / no-go
- Show the no-go result from [qwen-local-test-2026-12-14.md](../deploy/qwen-local-test-2026-12-14.md): red-team 92.6% against the 95% gate, median answer ~17–18 s against the 8 s limit, every safety category 100%. Say what failed.
- Say: "The model is not switched on for learners. The gateway is built and tested with unit, red-team and held-out sets in `packages/tutor-gateway`. On 14/12/2026 the 1.5B model on a laptop CPU failed our own gate, so the college tests and Pilot 0 use the on-device lesson tutor only: keyword search plus on-device AI semantic search over reviewed text, which passed its own gates on 14–16/12/2026 (0 safety prompts answered in both red-team sets: 0/85 and 0/88). No generative model is used with learners. A stronger model is only a gated research track in grant Months 6–9: offered only to adults, and only if it passes `eval:live`; otherwise it stays off."

### 2.8 Minutes 24–27: public data and safeguarding
- Tab 2: `https://solarmind-lab.energcoiraqit.workers.dev/stats?demo=1` until real data exists (synthetic numbers under a permanent "Demo data for illustration only — not real results" banner; no database is contacted). Say: "These are clearly labelled demo numbers. No live database is connected yet; target live 1/1/2027. Groups smaller than 5 are hidden."
- Tab 4: safeguarding. Name the focal point ([name withheld until written consent], [TO CONFIRM]), the code of conduct, background checks (a UNICEF recommendation), the 24-hour reporting rule, and that the extra rules for sessions with under-18s are activated before the school phase. Do not read out phone numbers on a recording.

### 2.9 Minutes 27–30: budget and questions
- Tab 3: "US$99,085 over 12 months, US$915 under the cap. 600 supervised trainees: 200 by Month 6, 600 by Month 9, at 10 partner centres in 3 governorates, with about 50 ambassadors (terms set at the contract stage). About US$165 per supervised trainee (target). Pilot 0 is before the grant and not funded by it."
- Open the floor. Use section 5.

---

## 3. What not to do on screen

- Do not type a real class code or a real seat number; use none.
- Do not open the browser DevTools unless asked; if asked, show the Network tab with nothing sent in explore mode.
- Do not show `.env.local`, any Supabase key, the llama-server API key or the gateway console with keys.
- Do not show the company logo outside the About screen, or any equipment brand.
- Do not show photos or video of trainees.

---

## 4. Backup plan

| Failure | What to do | What to say |
|---|---|---|
| Venue internet is down | If the live demo is already open and preloaded, carry on: the lab works offline once loaded. Otherwise switch to build R on `http://localhost:4173`. | "The lab is designed to run without internet once loaded." |
| Gateway or model not responding (tutor shows the on-device label, or a delay) | Carry on; the lab falls back to the on-device tutor by itself. If replies hang, switch to build R. | "The model is not reachable, so the lab fell back to the on-device text. That is the designed behaviour, and the label shows it." |
| On-device search model not loaded (the chat offers **Download now**; paraphrases are matched less well) | Carry on; the tutor uses keyword search until the model is ready. Do not start a 150 MB download on venue Wi-Fi during the demo. | "On this device the search model is not cached yet, so the tutor uses keyword search; it is still reviewed text." |
| Speech does not play | Use the captions; mute if it stutters. | "The voice is the browser's built-in speech; captions carry the same text." |
| 3D is slow or black | Close other apps; reload; else switch to build R in a fresh window; else play the recorded backup. | "This laptop's GPU is struggling; here is the same flow recorded on [date]." |
| The station is locked and time is short | Switch to the prepared second tab. | — |
| Laptop fails | Recorded backup from the USB stick on any machine. | State it is a recording and its date. |
| A panelist asks for something not built | Say it is not built, point to the workplan line. | Never demo a mock-up as if it were real. |

---

## 5. The 10 hardest questions, with honest model answers

1. **Have learners used the LLM?**
   "No. No learner has used the server model. The gateway with Qwen2.5-1.5B-Instruct (Apache-2.0) via llama.cpp is built and tested in `packages/tutor-gateway` with red-team and held-out sets, and the live-model test on a laptop on 14/12/2026 was a no-go: red-team 92.6% against our 95% gate, about 17–18 s per answer against our 8 s limit, while every safety category passed ([report](../deploy/qwen-local-test-2026-12-14.md)). Learners use the on-device tutor: keyword search plus a small on-device AI semantic-search model (multilingual-e5-small, MIT) that ranks reviewed passages and never writes text. It passed its gates on 14–16/12/2026: 0 safety prompts answered in both red-team sets (0/85 and 0/88), off-topic false accept 2.4% (1/42), top-1 accuracy 41.4% → 66.7% on 186 questions (61.3% on the held-out half), top-3 91.4% (88.2% held-out); since 23/12/2026, on 100 new held-out questions per language (24/12/2026, not yet from real learners) the right passage comes first for 90% in English and 86% in Arabic (keyword search alone 79% and 68%); when unsure, the tutor shows up to three topic buttons, so the right topic is given or offered for 96% and 92% (87% and 82% if the model is not downloaded); off-topic accepted 1 of 20 and 0 of 20 ([report](../deploy/semantic-tutor-test-2026-12-15.md)). No generative model is used with learners. The generative path stays off for under-18s outside a supervised class (`VITE_TUTOR_MINORS` empty)."

2. **Which build produced this data?**
   "This demo runs commit [COMMIT], shown in About as `lab-0.1.0+[COMMIT]` with no `-dirty` suffix. The build adds `-dirty` whenever the working tree is not clean, and every recorded session carries that version, so pilot data can be matched to a build. Today's demo records nothing (no-database demo build)."

3. **Where is your pilot data?**
   "We do not have any yet. Pilot 0 is one pilot day at a university in Erbil, no later than 14/1/2027, with university students aged 18–24, report target 22/1/2027; the school phase with ages 15–17 is postponed until the ethics approval and official permissions. The protocol is pre-registered in `docs/proposal/10-pilot-protocol.md`: a fixed 8-question form before and after the lab on the same day, paired by class code and an anonymous seat number. So it measures immediate learning only; a delayed follow-up is planned in the grant period. We will call the results 'promising' only if the median gain has a 95% CI above 0 and the normalised gain is at least 0.3. n, pre/post and gain: **[AFTER PILOT]**. If the threshold is not met, we report the results as they are."

4. **Show us the AI working offline.**
   Say: "The on-device tutor, including its small AI search model, works offline once the model is cached; I can switch off Wi-Fi and ask a question in other words. It finds reviewed text; it does not generate answers. We tested the generative 1.5B model on a CPU laptop on 14/12/2026 and it failed our gate (red-team 92.6% against 95%, median about 17–18 s against 8 s), so we do not show it and learners do not use it." Read the numbers from the report; never estimate them aloud.

5. **Is this learning or a catalogue?**
   "Each card ends with a question on that card, a quiz uses only the parts the trainee understood, and the station asks *why* the inverter tripped, then asks for the fix. The 8 pre/post items map one to each main piece. Known limits, written in the protocol: repeating the same 8 items can raise scores by familiarity, 8 items are coarse, and they test knowledge, not hand skills. A 3-item paper transfer question is optional. Whether it produces learning: **[AFTER PILOT]**."

6. **How is a shared laptop kept private?**
   "No names, contact details, photos, voice, free text, location or IP addresses are recorded, and tutor questions are not logged. **End session** (one press plus a confirm step, or a 2-second hold) sends what it can, clears the session, class code, seat number and seat flags, and returns to the start spot. What may remain on the device is the unsent queue, without names but with session id, class code, seat number and age band, until it is sent. That is stated in the app and in `docs/DPIA.md`."

7. **How are 50 ambassadors vetted?**
   "By the safeguarding policy (`docs/CHILD-SAFEGUARDING.md`): a signed code of conduct before any contact. Following UNICEF's recommendations we also plan background checks, including a no-criminal-record certificate (budget line S5, 75 people, US$3,000), and the free UNICEF Agora PSEA course (https://agora.unicef.org/course/info.php?id=7380) with briefing rounds in each governorate (S3, US$3,000). They co-facilitate next to the centre's own teacher. The extra rules for sessions with under-18s are activated before the school phase. Ambassadors start after the grant (workplan WP 4.2, Months 2–3). The number is a planning figure: the panel advised 10–20, and we track that as risk R23."

8. **How does a girl in Basra without a laptop access this?**
   "She uses it at a partner centre, not at home. The lab runs in a phone browser, and the budget buys 30 devices for partner centres (line O1, US$4,500, two lots) plus backup power at 10 centres (O5) and data bundles (O6). Targets: at least 40% female, at least 4 of 10 centres in priority areas. Which governorates host the centres: [TO CONFIRM with MoUs]. Honest note: the lab needs one online load (plus about 150 MB for the on-device search model, downloaded only when the learner or trainer chooses; the centre can preload it over Wi-Fi); after that it works offline (built 14/12/2026)."

9. **What is open today?**
   "Licences are in place: code MIT, content CC BY 4.0, photos CC BY 4.0 with a credits file, dependencies checked by `npm run check:licenses`, the on-device search model MIT, the research-track generative model Apache-2.0. The repository is public since 16/12/2026 at https://github.com/energcoiraqit-del/SolarMind-XR, and the live demo is at https://solarmind-lab.energcoiraqit.workers.dev. There is no proprietary backend: statistics use an open PostgreSQL schema that can be self-hosted, and the tutor needs no paid API. The company name and logo are trademarks and are not open-licensed."

10. **Who answers a safeguarding report tonight?**
    "The safeguarding and PSEA focal point is [name withheld until written consent] [TO CONFIRM: written consent and background check]. Representatives report to her immediately and within 24 hours; referrals go to local child-protection and GBV services, coordinated with UNICEF. Her phone number and the referral directory per governorate are **[TO FILL]**, and the policy is not signed yet (target 18/12/2026). No session with under-18s happens before both are done." **This answer is not acceptable to a panel until the number and signature exist (see the blockers in [README.md](README.md)).**
