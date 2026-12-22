# Demo video brief: 2 minutes (English)

**Status:** draft, 14/12/2026. Target: video ready by 22/1/2027 (workplan [07](../proposal/07-workplan-12-months.md), phase 6, 16/1–22/1/2027; EOI form Q33: "a 2-min pitch video in English (or with English subtitles)", no faces of minors). Arabic version: [video-brief.ar.md](video-brief.ar.md). Live demo script: [live-demo-script.en.md](live-demo-script.en.md).

**Format:** 16:9, 1920×1080, 30 fps, MP4 (H.264, AAC). Length **2:00 exactly** (the EOI form asks for a 2-minute video; do not go over 2:00). Voice-over in Arabic فصحى, so **English subtitles are required**, not optional (the form asks for "a 2-min pitch video in English (or with English subtitles)"): burned in, on every voice-over line, plus a separate `.srt` file (English) and `.ar.srt` (Arabic) for accessibility. One calm voice, no music under the voice louder than −20 dB.

**What the video must say honestly:** it is a working prototype; it has not been piloted (until the pilot report exists); the tutor in learners' hands uses on-device AI semantic search over reviewed lesson text (it finds a reviewed passage and never writes new text; questions stay on the device), and no generative (chat) model is used with learners. Say "AI" only in that sense: never imply a chatbot or generated answers.

---

## 1. Source footage rules

- **Screen recordings only from a clean, tagged build.** The About screen must show `lab-0.1.0+<commit>` with no `-dirty` or `-d`. Write the commit id in the video's description and in the credits file.
- Build with `VITE_TELEMETRY=mock`, Supabase variables empty and `VITE_TUTOR_MINORS` empty (same as [live-demo-script.en.md](live-demo-script.en.md) section 1.2). Use the age **20** or **25 or older** path for the tutor shots; use **Under 15** only for the explore-mode shot.
- Browser in a fresh profile, full screen (F11), zoom 100%, no bookmarks, no notifications, no other tabs, the mouse pointer visible but still when not clicking.
- Record each shot separately (OBS Studio, GPL, or the OS recorder) at 1920×1080; record 3–5 seconds of spare before and after.
- **Do not record the generative-model shot.** The local generative model failed its test on 14/12/2026 ([qwen-local-test-2026-12-14.md](../deploy/qwen-local-test-2026-12-14.md)). Record the on-device tutor and its label "Answer from the information saved on this device".
- **Load the on-device search model before recording** (about 150 MB, once per device): ask one free-text question online, wait until answers come back in well under a second, then record shot 7. On-device semantic search passed its gates on 14/12/2026 ([semantic-tutor-test-2026-12-15.md](../deploy/semantic-tutor-test-2026-12-15.md)).

---

## 2. Shot list and voice-over

Times are cumulative. "VO (AR)" is read by the narrator; "Subtitle (EN)" is burned in.

| # | Time | Length | Picture (what to capture) | VO (AR, فصحى) | Subtitle (EN) |
|---|---|---|---|---|---|
| 1 | 0:00–0:08 | 8 s | Slow walk into the empty training hall, the three zones and the guide Soly. No text except the title "SolarMind-XR". | في العراق يتعلّم كثير من الشباب تركيب الطاقة الشمسية على منظومات حية، والخطأ فيها خطِر. | In Iraq, many young people learn solar installation on live systems, where a mistake is dangerous. |
| 2 | 0:08–0:18 | 10 s | Wide shot of the hall from the station; then the start screen of the lab in Arabic. | SolarMind-XR مختبر ثلاثي الأبعاد مفتوح المصدر، للمتدرّبين المهنيين من 15 إلى 24 سنة. | SolarMind-XR is an open-source 3D lab for vocational trainees aged 15 to 24. |
| 3 | 0:18–0:30 | 12 s | Age gate: choose "Under 15", show the badge "Explore mode — nothing is recorded". Cut to choosing 20, the class-code screen left empty. | لا نسأل عن الاسم. دون 15: تجوّل بلا تسجيل. ودون 18: لا تسجيل إلا في صف بإشراف مدرّب وبموافقة وليّ الأمر. | We never ask for a name. Under 15: explore only, nothing recorded. Under 18: recorded only in a supervised class with guardian consent. |
| 4 | 0:30–0:45 | 15 s | Tap the hybrid inverter; the spec card opens; Soly's caption appears; tap one row; open "View photos", swipe two photos. | يشرح المرشد «سولي» كل سطر في لوحة مواصفات الجهاز بصوت مسموع ونص مكتوب، مع صور حقيقية من تصوير الفريق أُزيلت منها العلامات التجارية. | The guide, Soly, explains each line of the rating label aloud and in captions, with the team's own photos, brands removed. |
| 5 | 0:45–0:52 | 7 s | "Got it, close the card"; Soly's question; a wrong answer; the correction appears. | ثم يسأل سؤالاً قصيراً عن الجهاز نفسه، ويصحّح الخطأ فوراً. | Then Soly asks a short question about that device and corrects mistakes at once. |
| 6 | 0:52–1:17 | 25 s | Programming station, battery discharge-limit scenario: raise the load, the warning countdown, "✖ Trip" with the code; Soly asks why; restart; set 90 A; run the same load; the inverter stops discharge before the BMS limit. | في محطة البرمجة يضبط المتدرّب إعدادات العاكس، ويرى أثر الإعداد الخاطئ: إنذار ثم فصل مع رمز العطل. ثم يُسأل: لماذا فصل العاكس؟ ويطبّق الإصلاح ويرى النتيجة. | At the programming station the trainee sets the inverter and sees what a wrong setting does: a warning, then a trip with a fault code. Then: why did it trip? Apply the fix, and watch the result. |
| 7 | 1:17–1:29 | 12 s | Soly's chat: type "Can I use a 60 A cable?" (in Arabic; a paraphrase in other words also works); the answer and **its source label** in close-up; then an off-topic question and the polite refusal. | ويفهم برنامج ذكاء اصطناعي صغير على الجهاز السؤال المكتوب، فيجد نصّ الدرس المراجَع المناسب، ولا يؤلّف إجابة، ويعتذر عمّا هو خارج الدرس. | A small on-device AI understands each typed question and finds the reviewed lesson text; it never invents answers, and declines anything off-topic. |
| 8 | 1:29–1:36 | 7 s | The lab on a phone (screen capture of the phone, not the hand holding it), the joystick walking. Optional 3 s of the WebXR view if a headset capture exists. | ويعمل في المتصفح، وعلى هاتف عادي، وبنظارة الواقع الافتراضي. | It runs in a browser, on an ordinary phone, and in a VR headset. |
| 9 | 1:36–1:43 | 7 s | "End session": press once, then confirm with "End session now" (or press and hold for 2 seconds until the bar fills); the lab returns to the start screen. | على الحاسوب المشترك يُنهي المدرّب الجلسة بضغطة وتأكيد، فيبدأ المتدرّب التالي من جديد. | Shared laptops: a trainer presses and confirms to end; the next learner starts fresh. |
| 10 | 1:43–1:55 | 12 s | Plain text cards on the dark background (no logo): "Prototype. Pilot 0: one day, Erbil, by 14/1/2027." / "Code: MIT · Content: CC BY 4.0". | هذا نموذج أولي يعمل. تُجرى تجربته الأولى مع المتدرّبين قبل 14/1/2027، والشيفرة والمحتوى مفتوحان للجميع. | This is a working prototype. Its first pilot with trainees is planned before 14/1/2027. The code and content are open to all. |
| 11 | 1:55–2:00 | 5 s | End card: "SolarMind-XR", the public repository URL (only once it is public), "TAQAT ALIRAQ ALMUTAJADEDA COMPANY (Energco)" in text, music credit line. | — | — |

**Total: 120 seconds (2:00).** If a voice-over line runs longer than its shot, trim the spare picture at the start or end of the next shot (shot 4 down to 13 s, shot 6 down to 23 s) and keep the total at 2:00; never cut shot 10.

### 2.1 Variants that depend on facts not yet true

| Shot | Use only when | Replacement VO (AR) | Replacement subtitle (EN) |
|---|---|---|---|
| 7 | A **new** test report in `docs/deploy/` records a live-model red-team pass (the 14/12/2026 report is a fail, so not now) | ويمكن تشغيل نموذج ذكاء اصطناعي مفتوح المصدر على خادم المشروع، بعد نجاحه في اختبار الفريق الأحمر، ويُوسم كل رد بأنه قد يخطئ. | An optional open-source AI model runs on the project's own server after passing a red-team test, and every reply is labelled as possibly wrong. |
| 10 | The pilot report exists **and** the pre-registered threshold in [10-pilot-protocol.md](../proposal/10-pilot-protocol.md) is met | **[AFTER PILOT]**: state n, the mean pre and post scores and the normalised gain, exactly as in the pilot report. | **[AFTER PILOT]** |
| 10 | The pilot report exists but the threshold is **not** met | **[AFTER PILOT]**: state the results as they are, without the word "promising". | **[AFTER PILOT]** |
| 11 | The repository is public | Show the URL. | — |

### 2.2 Timing check (14/12/2026)

**Method.** Rates for a calm pitch: Arabic VO **2.2 words/s**, English subtitle **2.5 words/s**. Words = space-separated words (Arabic prefixes such as و، ب، ل are not split off). Numbers and the product name are counted as spoken: "SolarMind-XR" = 4 words; in Arabic 15, 18 and 24 = 2 words each and 14/1/2027 = 8; in English 24 = 2 and 14/1/2027 = 5. A line is **flagged** when its spoken time is over **90%** of its slot. Before = text before this check; after = text in the table above.

| # | Slot | AR words before → after | AR time before → after | AR % of slot | EN words before → after | EN time before → after | EN % of slot | Change |
|---|---|---|---|---|---|---|---|---|
| 1 | 8 s | 16 → 15 | 7.3 → 6.8 s | **91%** → 85% | 16 | 6.4 s | 80% | AR shortened ("منظومات" said once) |
| 2 | 10 s | 22 (27 spoken) → 13 (18 spoken) | 12.3 → 8.2 s | **123%** → 82% | 18 (22 spoken) → 13 (17 spoken) | 8.8 → 6.8 s | 88% → 68% | Platforms (browser, phone, VR) moved to shot 8; both languages |
| 3 | 12 s | 29 (31 spoken) → 21 (23 spoken) | 14.1 → 10.5 s | **117%** → 87% | 23 (25 spoken) → 23 | 10.0 → 9.2 s | 83% → 77% | Both shortened; same three rules kept (no name; under 15 nothing recorded; under 18 only in a supervised class with guardian consent) |
| 4 | 15 s | 23 | 10.5 s | 70% (81% if trimmed to 13 s) | 21 | 8.4 s | 56% | None |
| 5 | 7 s | 10 | 4.5 s | 65% | 16 → 14 | 6.4 → 5.6 s | **91%** → 80% | EN shortened |
| 6 | 25 s | 26 | 11.8 s | 47% (51% if trimmed to 23 s) | 37 | 14.8 s | 59% | None: fits; leave the picture to carry the scenario |
| 7 | 12 s | 21 → 22 | 9.5 → 10.0 s | 80% → 83% | 21 → 22 | 8.4 → 8.8 s | 70% → 73% | Rewritten 14/12/2026 for on-device AI semantic search (finds reviewed text, never invents) |
| 8 | 7 s | 7 → 9 | 3.2 → 4.1 s | 45% → 58% | 11 → 14 | 4.4 → 5.6 s | 63% → 80% | Lengthened: now also says "browser" (moved from shot 2) |
| 9 | 7 s | 14 → 13 | 6.4 → 5.9 s | **91%** → 84% | 19 → 14 | 7.6 → 5.6 s | **109%** → 80% | Both shortened ("press and confirm" kept) |
| 10 | 12 s | 15 (21 spoken) → 15 (22 spoken) | 9.5 → 10.0 s | 80% → 83% | 21 (25 spoken) → 22 (26 spoken) | 10.0 → 10.4 s | 83% → 87% | Pilot line updated 22/12/2026 (one-day pilot, by 14/1/2027) |
| 11 | 5 s | — | — | — | — | — | — | End card, no VO |
| **Total** | **120 s** | | **≈ 81 s of VO** | | | **≈ 81 s** | | No line is now over 90% |

When recording: if a take runs over 95% of its slot, read it again more calmly; never speed up the voice in editing and never cut words from the subtitle that the narrator says.

---

## 3. What NOT to show

| Never show | Why / rule |
|---|---|
| **Faces of minors** (anyone under 18), even blurred in the background, without a signed media release from the guardian **and** the minor's assent. No media-release form exists in `docs/` yet, so: **no footage of minors at all**. | UNICEF child-safeguarding rules; [CHILD-SAFEGUARDING.md](../CHILD-SAFEGUARDING.md) |
| Adults' faces without their signed media release. | Consent |
| Voices of trainees. | The lab never records voice; the video should not either. |
| School names, uniforms, badges, classroom signs, street signs, car plates, house numbers or anything that locates a pilot site or a learner. | Privacy, location of minors |
| Real class codes, real seat cards, the run sheet, any name list. | Personal and session data |
| Equipment **brand names or logos** (on real devices, cables, photos or screens). Use only the lab's brand-free models and photos. | Lab rule: generic equipment, no endorsement |
| The company logo (a trademark, not open-licensed). The end card names the company in plain text only; adding the logo there is a decision for the director. | [NOTICE.md](../../NOTICE.md) |
| `.env.local`, any Supabase key, the llama-server key, browser DevTools, a terminal with keys, e-mail, chat apps, desktop notifications. | Secrets |
| The stats page **as if it were real data**. If shown, the "demo numbers" label must be readable. | Honesty |
| Any claim of pilot results or learning gains before the evidence exists (section 2.1); any suggestion that the tutor chats or writes its own answers (it is on-device AI search over reviewed text only). | Honesty, UNICEF criterion C4 |
| A build whose version ends in `-dirty` or `-d`. | Traceability |

---

## 4. Music and other assets

- **Music: CC0 or CC BY only.** No "royalty-free" tracks with unclear terms, no CC BY-NC, no CC BY-ND, no CC BY-SA unless the whole video can be CC BY-SA, no commercial library tracks, no YouTube Audio Library tracks unless the licence shown is CC BY.
- Keep for each track: title, author, source URL, licence and the date downloaded, in a short credits list next to the video file (and in `packages/lab/ASSET-CREDITS.md` style). For CC BY, put the attribution line on the end card and in the description: "Music: <title> by <author>, CC BY 4.0, <URL>".
- Download music only from the licence holder's own page, into its own folder; check the licence on that page, not on a re-upload site.
- Fonts on title cards: the lab's Cairo font (OFL) only.
- Footage: only the team's own screen recordings and the team's own photos already licensed CC BY 4.0 in the lab.
- Licence of the finished video: CC BY 4.0 (matches the educational content), with the trademark note for the company name.

---

## 5. Production steps and owners

| Step | Owner | Done when |
|---|---|---|
| Clean tagged build exists | Project lead | About shows no `-dirty` |
| Screen recordings of shots 1–9 | Project lead | Raw files named `shotNN_take.mp4` |
| Arabic VO recorded (quiet room, one take per shot) | Narrator [TO CONFIRM] | WAV per shot |
| English subtitles checked by an English reader | [TO CONFIRM] | `.srt` matches the VO |
| Music chosen and licence recorded | Editor | Credits list complete |
| Safeguarding check of the final cut against section 3 | Safeguarding focal point | Written OK with date |
| Final export and upload (unlisted until the EOI is submitted) | IT lead | Link pasted into [11-eoi-answers-draft.md](../proposal/11-eoi-answers-draft.md) as [VIDEO LINK] |

Publishing the video publicly is a separate decision for the director.
