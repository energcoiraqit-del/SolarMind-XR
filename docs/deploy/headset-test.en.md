# Headset test before Pilot 0: standalone headset and phone (no VR)

Written 14/12/2026 from the code. **Not run yet: no real headset test has been done.** The Arabic version (`headset-test.ar.md`) is the reference; this is its twin.

**Who runs it:** the project lead with the data lead (two adults). **Testers are adult staff only. No learner and no child wears the headset during this test.**

**When:** before any headset is used with learners: in Pilot 0 (one day, Erbil, [TO CONFIRM: date], no later than 14/1/2027) if a headset is used there, otherwise before the first ambassador demo. Run it again after every new lab build or headset system update.

**Result:** the headset may be used with learners only when every row in the results table (section 8) passes. If a row fails, Pilot 0 runs on tablets and phones only; the headset is for motivation, not assessment ([13-hardware-options.md](../proposal/13-hardware-options.md), section 3, row O2), so the measured outcomes do not depend on it.

## 1. What the code does (checked 14/12/2026)

- **Controller and hand models are self-hosted** in `packages/lab/public/xr-profiles/` (11 profiles, about 15 MB), copied by `scripts/copy-xr-profiles.mjs` (runs on `npm run dev` and `npm run build`). `src/scene/xrStore.ts` sets `baseAssetPath` to that folder. The build also blanks the library's built-in CDN address (`vite.config.ts`, plugin `solarmind:no-xr-emulator`). A controller that is not one of the 11 profiles falls back to the generic model `generic-trigger`.
- **Offline:** the service worker (`sw/sw.template.js`, written by `vite.config.ts`) downloads the lab at the first visit, **but not** `xr-profiles/`: those files are kept **on first use** only. So a headset has its controller and hand models offline **only after it has entered VR once online with controllers and once with hands** (on the same build).
- The service worker is registered **in production builds only** (`src/sw/register.ts`); the dev server never registers it.
- The button **«Enter with a VR headset»** («ادخل بنظارة الواقع الافتراضي») appears only when the browser reports `immersive-vr` support (`src/App.tsx`). WebXR works only in a **secure context** (HTTPS, or `localhost` on the device itself), so on plain HTTP the button does not appear at all.
- The desktop VR emulator is for development only: off in production builds and not shipped. In the dev server it switches on only on `localhost` and only when the browser has no real VR support, so it does not replace a real headset.
- In VR the tutor's latest message is shown on a floating board with its answer buttons (`src/scene/TutorBoard.tsx`); movement in VR is by teleport (`docs/ACCESSIBILITY.md`, row A-21).

## 2. What you need

- [ ] The standalone headset, charged, with a browser that supports WebXR, signed in with the **project account, never a learner account** ([13-hardware-options.md](../proposal/13-hardware-options.md) section 2, item 5). Brand names and logos covered (same section, item 6).
- [ ] A clean hygiene face cover.
- [ ] A phone with no VR (a pilot device, or the same model).
- [ ] The computer with the repo and a **production build** of the frozen version (`npm run build -w packages/lab`); the version on the About screen (`lab-<version>+<commit>`, never `-dirty` or `-d`) recorded ([pilot0-readiness.en.md](../pilot/pilot0-readiness.en.md) row 3.5).
- [ ] A USB data cable for the headset, and a Chromium-based desktop browser on the computer (for remote debugging, section 5).
- [ ] A chair, and a cleared area of floor with nothing breakable near.
- [ ] This page printed, to fill in the results table.

## 3. How to open the lab on the headset (HTTPS is needed)

| Way | How | VR works? | Offline test? | Use for |
|---|---|---|---|---|
| **A. Deployed URL (recommended)** | Open `https://<site>/` in the headset browser (after [03-go-live-checklist.en.md](03-go-live-checklist.en.md)) | Yes (HTTPS) | Yes | The real test: it is what learners will open |
| **B. Local build over USB** | On the computer: `npm run build -w packages/lab`, then `npm run preview -w packages/lab` (serves `http://localhost:4173`). Connect the headset by USB and forward the port: `adb reverse tcp:4173 tcp:4173`. In the headset browser open `http://localhost:4173` | Yes (`localhost` counts as secure) | Yes (stop the preview server) | Testing before the site is deployed. Needs the headset's developer mode and USB debugging (see note) |
| **C. Dev server over Wi-Fi** | `npm run dev -w packages/lab -- --host`, then open `http://<computer-IP>:5173` | **No** (plain HTTP: no VR button) | **No** (no service worker in dev) | The phone layout check only (T11) |

Notes:

- **No HTTPS option in the Vite config.** Checked 14/12/2026: `packages/lab/vite.config.ts` sets no `server.https` and the lab has no certificate plugin, so way C cannot give HTTPS. Adding a local certificate would be a code change (a new dev dependency and a self-signed certificate warning on the headset), and the team has not decided it. Use way A or B.
- `npm run dev -- --host` (written inside the lab folder) passes `--host` to Vite so other devices on the same network can reach the dev server. It does not make VR work over the network.
- Way B uses `adb` (Android Debug Bridge, from the Android platform tools) if the headset's developer guide says its system supports USB debugging. Developer mode is a headset setting: the project lead turns it on with the project account, and **turns it off again after the test** (write this in the results table).
- The same version must be on every device (readiness row 3.5): compare the About screen on the headset with the one recorded.

## 4. Test steps on the headset (the tester is seated)

**T1. Start screen.** Open the lab (way A or B). The start screen shows in Arabic. Choose age **«25 or older», no class code, do not agree to statistics** (so nothing is recorded; same dry run as [college-test-runbook.en.md](../pilot/college-test-runbook.en.md) section 4). Open About and write the version.

**T2. VR button.** In the lab the top bar shows **«Enter with a VR headset»**. If it is missing: the page is not secure (way C, or a typo in the address), or the browser does not support WebXR. Do not go on until it shows.

**T3. Enter VR.** Press the button. If the headset browser asks for permission to use VR, the adult tester answers for the test. The lab appears around you at seated height. Write how many seconds it took to enter.

**T4. Controllers.** Both controllers appear in the hands, with the **right model** (the shape of your controllers). A plain generic shape means the headset's profile is not among the 11 copied ones: note the profile folder requested (section 5) and tell the technical team (`PROFILES` in `scripts/copy-xr-profiles.mjs`).

**T5. Hands.** Put the controllers down. If the headset supports hand tracking (turned on in its settings by the project lead), both hands appear as hand models. Point and pinch to teleport.

**T6. Use in VR.** Teleport with a controller and with a hand. The tutor board shows in front of you; press one of its answer buttons and see the board change. Open one equipment card if reachable. Leave VR with the headset's own button or menu; the lab returns to normal view without errors.

**T7. Network: nothing from other hosts.** Do this during T3–T6 with remote debugging (section 5). Expected:
- every request goes to the lab's own address (`https://<site>/...` or `http://localhost:4173/...`), including `xr-profiles/profilesList.json`, `xr-profiles/<profile>/profile.json`, `left.glb`, `right.glb`, and `xr-profiles/generic-hand/...`;
- **no request to `cdn.jsdelivr.net`** and to no other host (fonts, analytics, CDNs);
- with no class code and no consent (T1) there is **no request to `*.supabase.co`** either. (In a real session with consent the only other host allowed is the project's `https://<project-ref>.supabase.co`; the pilot builds have no tutor URL, readiness row 3.7.)
- In the Console: no red errors; write down any `[Report Only]` CSP line (`public/_headers` is report-only).

**T8. Offline and back into VR.** Only after T3–T6 were done online on this build (the models are kept on first use, section 1).
1. In remote debugging: Application > Service workers shows `sw.js` activated; Application > Cache storage > `solarmind-lab-...` lists `xr-profiles/profilesList.json`, the profile folder of your controllers, and `xr-profiles/generic-hand/`.
2. Go offline: way A, turn off the headset's Wi-Fi; way B, stop the preview server (Ctrl+C).
3. Reload the lab. The start screen opens. Choose the same options as T1 and enter VR again.
4. Controllers **and** hands appear. In the Network view these files come from the service worker, and no request fails.
5. Go back online.

**T9. Performance and comfort.**
- **Target:** a steady frame rate equal to the headset's display refresh rate, with no visible stutter when you turn your head or teleport. The rate itself depends on the headset: **[TO VERIFY with the headset's developer guide]**. Measure with remote debugging: record 10–20 seconds in VR in the Performance panel and write the average frames per second and whether frames are dropped; or use the headset's own performance overlay if its developer settings offer one.
- Also write: time to load the lab, time to enter VR, whether the headset gets hot, and battery used in 20 minutes.
- **Comfort:** two or three adult staff, about 10 minutes each, seated. After, ask about dizziness, eye strain, nausea, and headache. Stop at once on any discomfort (see T12). Note that only smooth turning exists in VR today; snap turn and a comfort vignette are not built ([ACCESSIBILITY.md](../ACCESSIBILITY.md) row A-21, "the VR headset comfort pass needs the headset").

**T10. Accessibility basics in VR.**
- Arabic on the tutor board reads right to left with joined letters; the text is large enough to read without leaning in; good contrast.
- Every button is reachable **seated**, with no need to stand, reach to the floor or turn fully round.
- Works with one hand, and with hands only (no controller grip needed).
- The voice guide is heard in the headset, and the mute choice still works.
- A tester with glasses can wear the headset (glasses spacer if the headset has one).
- Leaving VR is easy and obvious.
Write any problem as a new row in [ACCESSIBILITY.md](../ACCESSIBILITY.md) (A-21 follow-up).

## 5. Remote debugging: how to see the headset's network requests

1. Headset: developer mode and USB debugging on (project lead, project account). Connect it to the computer by USB and accept the debugging prompt in the headset.
2. Computer: in the Chromium-based browser open `chrome://inspect/#devices`. The headset and its open lab tab appear. Press **inspect**.
3. In the DevTools window that opens, use **Network** (tick *Preserve log*, clear it, then enter VR), **Console**, **Application** (Service workers, Cache storage), and **Performance**.
4. To list hosts quickly: in the Network filter box type `-domain:<lab host>` (for example `-domain:localhost`). The list must be empty.
5. After the test: unplug, and the project lead turns developer mode off.

## 6. Phone with no VR (T11)

- Open the lab the same way as the pilot (way A, or `npm run preview` as in the runbook). With way C it opens over Wi-Fi for a quick layout look only.
- **VR button:** on a phone without VR it should not show. Some phone browsers report VR support anyway; if the button shows, **do not use it with learners** (no phone holder is planned) and write it down.
- The lab works by touch: walk, open a card, a scenario, the pre-test screen.
- Offline as in readiness row 3.8: load once online, disconnect, reload, walk through cards, a scenario and the pre-test screen.

## 7. Safety rules to check before any learner uses the headset (T12)

What the repo already says:

- **Seated or in a cleared area, with an adult watching** ([13-hardware-options.md](../proposal/13-hardware-options.md) section 2, item 5).
- **Under-18 learners (15–17):** the rules for sessions with minors (two adults, supervised headset use, guardian consent and the learner's own assent) are postponed with the school pilot (15–17) because the current pilot is for adults aged 18–24 only; they are put in force before any session with anyone under 18 ([CHILD-SAFEGUARDING.md](../CHILD-SAFEGUARDING.md) section 11). No under-18 session before the ethics committee's written decision. Pilot 0 (1/2027) is for university students aged 18–24 only.
- **Time per learner:** planning limit about **15–20 minutes per learner, [TO CONFIRM] with the reviewer** (13-hardware-options.md section 2, item 5). Not yet a fixed rule.
- **Minimum age set by the headset maker:** follow it (13-hardware-options.md section 2, item 5). The repo does not hold a verified figure: **[TO VERIFY with the headset's official safety guide]**, and write the figure and the page of the guide here: ______. The remark in 13-hardware-options.md on typical maker age limits is not from the official guide and must not be used as the source.
- **Hygiene:** face cover cleaned between users (13-hardware-options.md section 2, item 5).
- **No learner data on the headset:** project account only; the lab runs in the browser (same item). Use a fresh browser profile and the End session button between learners (readiness row G8).
- **No photos, video, screenshots or casting of learners** with the headset's own features (project rule for headset tests).
- **If a learner feels dizzy or unwell:** stop, take the headset off, sit down; host staff give first aid by the host's procedure ([pilot0-day-pack.ar.md](../pilot/pilot0-day-pack.ar.md) section 6.5, step 6).

## 8. Results table (fill in)

Date: ____/____/______  Lab version (About screen): ______________________  Way used: A / B
Headset: standalone headset, system version ________, browser version ________  Controller profile loaded (from T7): ________________
Phone: model code (no brand) ________, browser version ________
Testers (staff initials only): ________ and ________

| ID | Check | Device | Pass / Fail | Notes (numbers, what was seen) | Initials |
|---|---|---|---|---|---|
| T1 | Start screen in Arabic; version on About matches the frozen version | Headset | | | |
| T2 | «Enter with a VR headset» button shows | Headset | | | |
| T3 | VR starts; seconds to enter: ___ | Headset | | | |
| T4 | Both controllers appear with the right model | Headset | | | |
| T5 | Both hands appear (hand tracking) | Headset | | | |
| T6 | Teleport, tutor board buttons, exit VR all work | Headset | | | |
| T7 | Only the lab's own host in Network; no `cdn.jsdelivr.net`; no `supabase.co` without consent; Console clean | Headset | | | |
| T8 | Offline: start screen loads; back in VR; controllers and hands appear from cache | Headset | | | |
| T9a | Frame rate: average ___ fps, target ___ Hz; dropped frames: yes / no | Headset | | | |
| T9b | Load ___ s; heat: ok / hot; battery used in 20 min: ___ % | Headset | | | |
| T9c | Comfort: ___ testers × ___ min; any dizziness, eye strain, nausea? | Headset | | | |
| T10 | Arabic readable and joined; buttons reachable seated; one hand / hands only; voice; glasses | Headset | | | |
| T11a | No VR button (or noted if it shows) | Phone | | | |
| T11b | Lab works by touch; offline as readiness row 3.8 | Phone | | | |
| T12 | Safety: chair and cleared area; two adults; time limit written; maker's minimum age verified (page of guide: ___); hygiene covers; project account; capture and casting off | Headset | | | |
| T13 | Developer mode turned off after the test | Headset | | | |
| T14 | AI model on ARM (15/12/2026): open with `?ai=1` on Wi-Fi, wait for «Smart understanding is ready», then ask 5 typed questions. The model file is the int8 **AVX-512 VNNI** variant (`model_qint8_avx512_vnni.onnx`); 16/12/2026: the name is only the quantisation recipe, the file uses standard ONNX operators run by the same WebAssembly on every CPU, so it is expected to load on ARM (needs WebAssembly SIMD). Does it load (yes / no)? If the offer never appears, note `navigator.deviceMemory` (under 4 GB = keyword only, a pass). Seconds from download end to «ready» ___; seconds per answer ___; any VR stutter while it loads (yes / no)? If it fails, the tutor must still answer by keyword search | Headset and phone | | | |

Decision: headset **may / may not** be used with learners. Signed (project lead): ____________  Date: ____/____/______
