# docs/demo: live demo and demo video

Materials for the 30-minute live demo the UNICEF panel may ask for, and for the 2-minute pitch video (EOI item [VIDEO LINK], target 22/1/2027). Drafted 14/12/2026 from an internal demo review.

مواد العرض الحي (30 دقيقة) الذي قد تطلبه لجنة اليونيسف، وفيديو العرض (دقيقتان، 2:00، الهدف 22/1/2027).

| File | What it is |
|---|---|
| [live-demo-script.en.md](live-demo-script.en.md) | 30-minute live demo: setup checklist (clean build, `.env.local`, offline fallback), minute-by-minute flow, backup plan, 10 hardest questions with honest answers |
| [live-demo-script.ar.md](live-demo-script.ar.md) | النسخة العربية (فصحى) من نص العرض الحي |
| [panel-qa-prep.en.md](panel-qa-prep.en.md) | Rehearsal sheet (15/12/2026): the demo panel's 10 hardest questions and 30-minute run, honest answers from repo facts, [TO CONFIRM] items for the project lead |
| [panel-qa-prep.ar.md](panel-qa-prep.ar.md) | النسخة العربية (فصحى) من ورقة التحضير لأسئلة اللجنة |
| [video-brief.en.md](video-brief.en.md) | 2:00 video: shot list with length per shot, Arabic VO with English subtitles, what not to show, music licence rules, production steps |
| [video-brief.ar.md](video-brief.ar.md) | النسخة العربية (فصحى) من موجز الفيديو |

Keep the English and Arabic files in step: a change to one is made to the other on the same day.

## Blockers before a demo or a video (14/12/2026)

| # | Blocker | Effect | Where it is fixed |
|---|---|---|---|
| 1 | **The working tree is dirty** (`git describe --dirty` = `6ba26b5-dirty`; all of today's code is uncommitted). Any build now shows `-dirty` in About. | No clean build can be demoed or recorded. | Commit and tag, then build from the tag. |
| 2 | **Live generative model failed the local test** ([qwen-local-test-2026-12-14.md](../deploy/qwen-local-test-2026-12-14.md): red-team 92.6% vs 95% gate, median ~17–18 s vs 8 s limit; safety categories 100%). | The generative path must not be shown; demo and video use the on-device tutor only: keyword search plus on-device AI semantic search over reviewed text, which passed its gates on 14/12/2026 ([semantic-tutor-test-2026-12-15.md](../deploy/semantic-tutor-test-2026-12-15.md)); no generative model with learners (section 2.7 of the script, shot 7 of the video). | Re-test only with a stronger model on a GPU server, with the same `eval:live` and a human review. |
| 3 | **Safeguarding focal point's phone and the reporting channel are [TO FILL]** in `docs/CHILD-SAFEGUARDING.md` section 6; the referral directory is drafted 14/12/2026 (template, contacts unverified): [../safeguarding/referral-directory.md](../safeguarding/referral-directory.md); the policy is unsigned (target 18/12/2026). | Hard question 10 cannot be answered acceptably. | Fill and sign the policy. |
| 4 | **Media-release form drafted** ([en](../consent/media-release-en.md) / [ar](../consent/media-release-ar.md), 14/12/2026), not yet used. | Until signed releases exist, the video shows no minors and no faces. | Collect signed releases before filming. |
| 5 | **No pilot data** (Pilot 0: one day, Erbil, [TO CONFIRM: date], no later than 14/1/2027). | Every result line is [AFTER PILOT]; the video uses the "prototype" wording. | Run Pilot 0; analysis within about a week; report by 22/1/2027. |
| 6 | ~~**Nothing public:** repository private, no demo URL.~~ **Resolved 16/12/2026:** the repository is public and the live demo URL works. Still open: the stats page shows demo numbers only; the live pilot database was set up and tested 21/12/2026. | The end card and question 9 can show the repository URL. | Live stats with real data after Pilot 0 [TO CONFIRM: URL and date]. |
| 7 | **Ambassador terms not written yet:** ambassadors stay the delivery model, but their terms (role, selection, supervision, pay and travel) are set at the contract stage, after funding ([docs/ambassadors](../ambassadors/README.md); the draft of 14/12/2026 was withdrawn on 16/12/2026). | Hard question 7 points to the code of conduct (signed before any contact) and the UNICEF recommendations in the safeguarding policy, not to a terms of reference. | Set the terms at the contract stage. |
| 8 | Not a blocker, but check on the day: the mobile top bar was clipped in r7 ("السيناريو" cut off); the station needs 3 parts and the quiz before it unlocks (prepare a second tab). | Phone shot (video shot 8) may look broken. | Check before recording. |

Demo build settings (detail in the script, section 1.2): `VITE_TELEMETRY=mock`, Supabase variables empty, `VITE_TUTOR_MINORS` empty, `VITE_TUTOR_URL` set only after blocker 2 is cleared. Run `npm run fetch-model -w @solarmind/lab` before the build, and preload the on-device search model on the demo laptop the day before (ask one free-text question online; about 150 MB, once). Open `http://localhost:4173`.
