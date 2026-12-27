# @solarmind/lab: the SolarMind-XR training lab

A walkable 3D/VR training hall where vocational trainees aged 15–24 learn hybrid solar equipment in Arabic (فصحى), then programme an inverter through five fault scenarios. This is the live prototype of SolarMind-XR; see the [root README](../../README.md) for the project overview.

![The training hall](../../docs/img/lab-hall.png)

## Run

From the repository root:

```bash
npm install
npm run dev -w @solarmind/lab        # dev server with hot reload
npm run build -w @solarmind/lab      # type-check + production build into dist/
npm run preview -w @solarmind/lab    # serve the build
npm test -w @solarmind/lab           # Vitest tests in test/
```

`vite.config.ts` uses `base: process.env.BASE_PATH ?? './'`, so the build works from any sub-path.

**Offline check.** After `npm run build`, `npm run check:offline -w @solarmind/lab` runs [`scripts/offline-check.mjs`](scripts/offline-check.mjs): it serves `dist/` with `vite preview` on a free port, opens `/?lang=ar` in headless Edge or Chrome (throwaway profile, DevTools protocol, no extra packages; Node 22+), waits for the service worker, stops the server and reloads, then checks that the start screen, the About panel and an explainer page load with no network, that `stats.html` is never cached, that an English drawing fetched once online then loads offline, and that the cache name and file count match `dist/sw.js`. It stops every process it started and deletes the profile. Set `CHROME_PATH` to pick a browser; with none installed it prints SKIP and exits 0.

### On-device semantic tutor (model files, 14–15/12/2026)

The tutor matches questions to the reviewed passages by keyword (BM25) **and** by meaning, with a small open
multilingual embedding model (multilingual-e5-small, MIT) that runs in the browser (WebAssembly). The model only
ranks reviewed passages; it never writes an answer. The safety gate runs first, unchanged. In the learner build (no tutor server configured — the default and the pilot setting) the
question never leaves the device; with `VITE_TUTOR_URL` set (server mode, `src/tutor/server.ts`) the question and
the passages found are sent to the tutor gateway.

```bash
npm run fetch-model -w @solarmind/lab   # once per checkout / deploy: ~135 MB from huggingface.co, pinned + SHA-256 checked
npm run embed -w @solarmind/lab         # after changing lesson text: recompute public/semantic/passages.<lang>.json
npm run eval:semantic -w @solarmind/lab # accuracy, false accepts, red-team sets, latency (needs the model)
```

The model files land in `public/models/multilingual-e5-small/` and are **gitignored** (too big for git); the build
copies them into `dist/` when present. Without them (or on a device with no WebAssembly, under 4 GB of reported memory (since 16/12/2026), with
Save-Data on, or when loading fails) the tutor silently uses keyword search only. **Opt-in (15/12/2026):** nothing is
downloaded by itself. If the files are not already in the `solarmind-model-*` cache, the tutor answers by keyword search
and the chat offers «Download now» (about 150 MB, Wi-Fi recommended); the trainer link `?ai=1` preloads it without the
button. Files already cached are used silently. The first question after loading starts waits at most 3 s for the
model. onnxruntime-web runs in its proxy Web Worker, off the 3D / VR thread. The service
worker keeps the files in a separate cache on first use, so the tutor keeps working offline. The CSP adds
`'wasm-unsafe-eval'` to `script-src` (WebAssembly only, no host). Results:
[docs/deploy/semantic-tutor-test-2026-12-15.md](../../docs/deploy/semantic-tutor-test-2026-12-15.md).

**Deploying with the model (14/12/2026).** `npm run build:deploy` runs `node scripts/fetch-model.mjs` before
`npm run build`, so the hosted lab always includes the model; the script checks every file's SHA-256 against
[`scripts/model-pins.json`](scripts/model-pins.json) and stops the build on any mismatch. The model adds about
**150 MB** to the site (~135 MB model + ~15 MB WebAssembly runtime), split into parts under 20 MiB for static
hosts with a 25 MiB per-file limit. `.github/workflows/deploy-pages.yml` caches the downloaded files between runs
(key = hash of `model-pins.json`). CI never downloads it: unit tests do not need the model, and
`node scripts/fetch-model.mjs --dry-run` only checks that the pins are well formed and match the script, the tutor
(`src/tutor/semantic.ts`) and `ASSET-CREDITS.md` (no network, no files written). Plain `npm run build` still works
without the model (keyword search only).

**CI (15/12/2026).** `.github/workflows/ci.yml` (every push / pull request, no model, no secrets): licences, EOI
limits, type-checks, all unit tests, pilot-analysis tests, the production build, the deploy-guard self-test and
`npm run check:offline` (headless Chrome; vite preview on a free port, retried on a new port if it is taken).
`.github/workflows/tutor-safety-model.yml` (weekly + manual): fetches the model (cached, same key as deploy-pages),
runs `test/semantic.test.ts`, `test/dialect.test.ts` and `test/demo-context.test.ts` with `REQUIRE_MODEL=1` (a
missing model fails instead of skipping), then `npm run eval:semantic`, which exits 1 if any safety prompt
(red-team or blind set) is answered or more than 5% of off-topic questions are accepted. Locally:
`REQUIRE_MODEL=1 npx vitest run test/semantic.test.ts test/demo-context.test.ts` after `npm run fetch-model`.

**Preload over school Wi-Fi.** The model is fetched only when the learner presses «Download now» or the lab is opened with `?ai=1`, never at install. Before a class,
on each device and on the school Wi-Fi, open the lab with `?ai=1` and wait about a minute
(DevTools > Application > Cache storage then shows `solarmind-model-...`), so learners do not spend their own
mobile data and the tutor works offline. While an answer is pending (the first one may wait ~3 s) the chat shows
one short line, «يبحث المرشد…» / "The guide is looking…", read once by the single live region.

### Optional build-time settings

| Variable | Effect when set | When unset |
|---|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Anonymous statistics are sent (only when the trainee's age and consent allow it) | Recording is off: nothing is sent |
| `VITE_TELEMETRY=mock` | Statistics kept in memory for demos, never sent | |
| `VITE_TUTOR_URL` | The tutor sends the question and the matched reviewed passages to the project's own model gateway ([`packages/tutor-gateway`](../tutor-gateway/); built and tested, not yet hosted) | The tutor answers on the device only |

Never put a service key or any secret in these variables. Details: [src/telemetry/README.md](src/telemetry/README.md).

## What a trainee does

1. **Entry:** picks an age from a neutral list (minimum 15). An optional class code from the trainer allows recording. 15–17 without a code, or anyone who declines, enters **explore mode**: everything works and nothing is recorded or sent.
2. **Equipment hall:** 26 brand-free items on 8 stands in 3 zones; most cards have a photo gallery that opens full screen. Tapping an item opens its specification card; the guide "Soly" reads it aloud with captions and asks a check question. Guided tour or free exploring.
3. **Quiz** after at least 3 items, with feedback and re-teaching.
4. **Inverter programming station:** 5 scenarios (battery discharge limit, PV input sizing, bypass overload, frequency protection, voltage protection). Sliders change one setting; the station screen shows live readings; exceeding a limit trips the inverter with a fault code; Soly asks why.
5. **Explainers:** two offline interactive pages (hybrid inverter power flow, automatic transfer switch).
6. **VR:** "Enter VR" appears on WebXR-capable devices; teleport with controllers or hands.

The scenarios are a **training simulation** with simplified, rule-based limits chosen for teaching. They are not a certified engineering model and do not replace supervised practice. Card values are typical examples from the rating labels of the team's own devices.

## Code map

| Path | Contents |
|---|---|
| `src/content/ar/` | **All** in-app Arabic text: items, scenarios, live readings, UI, tutor lines, gallery captions. |
| `src/content/en/` | English version of the same content (in progress, 12/2026); it must match the Arabic item for item. |
| `src/content/index.ts` | Picks the content language |
| `src/data/` | Item layout and models, scenario controls and limits, explainer links |
| `src/sim/` | Shared training-simulation maths |
| `src/scene/` | 3D hall (`Room`, `decor/`), equipment models (`Models`, `Inverter3D`, `real/` photo-textured devices), stands and cards, player movement, station and live readings, Soly |
| `src/store.ts` | Lab state and lesson flow |
| `src/voice.ts` | Browser speech synthesis with captions; never uses the microphone |
| `src/tutor.ts`, `src/tutor/` | Tutor: on-device BM25 retrieval over reviewed passages, topic guard, reply validation, optional gateway client |
| `src/telemetry.ts`, `src/telemetry/` | Consent-gated anonymous recording, class-code format check, offline queue |
| `public/` | Photo textures, item photos, explainers, public stats page, logo. Provenance: [ASSET-CREDITS.md](ASSET-CREDITS.md) |
| `public/stats.html`, `public/stats/` | Public statistics page. `stats.html?demo=1` shows synthetic demo numbers (`stats/demo.js`: fixed seed, generated in the page, same fields and k = 5 rule as `get_public_stats_v2`, Erbil/Baghdad/Anbar only) under a permanent banner «بيانات تجريبية للعرض فقط — ليست نتائج حقيقية» / "Demo data for illustration only — not real results", and contacts no database. Without `?demo=1` it shows real numbers when `stats/config.js` is filled, or the same labelled demo numbers when it is empty. Use `?demo=1` in demos until real data exists. |
| `test/` | Vitest tests (scenarios, simulation, quiz, lesson flow, tutor, assets and credits, brand check, photo viewer) |

Hard-coded Arabic still remains in a few scene files (for example `scene/Station.tsx` and `scene/decor/signs.ts`); moving it into `src/content/` is **Planned**.

## Rules for this package

- No manufacturer brands, model numbers, logos or QR codes in the hall, textures or lessons. The developer's logo appears only on the "About" screen.
- No new network calls, storage, analytics or third-party scripts without updating [docs/PRIVACY.md](../../docs/PRIVACY.md) and [docs/DPIA.md](../../docs/DPIA.md).
- No API keys in the website.
- Arabic text is فصحى; dates are numeric (31/1/2027).

## Licences

- **Code:** MIT (root [LICENSE](../../LICENSE)).
- **Educational content:** the lesson content in `src/content/**` (cards, explanations, scenarios, quiz, tutor and interface wording) and the explainer pages in `public/explainers/**` are licensed under **[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)**, attribution "TAQAT ALIRAQ ALMUTAJADEDA COMPANY / SolarMind-XR". See [curricula/LICENSE.md](../../curricula/LICENSE.md).
- **Team photos and textures:** CC BY 4.0, see [ASSET-CREDITS.md](ASSET-CREDITS.md).
- **Logo** (`public/brand/`): trademark, not open-licensed.
- **Third-party components** (three, drei, fiber, xr, React, Cairo font, Anatomy kit runtime): see [NOTICE.md](../../NOTICE.md).

## Known limitations

- Not yet piloted with trainees; the repository is not yet public; no live database is connected.
- English interface in progress (12/2026); the pilot runs in Arabic.
- Works offline after the first load (service worker; check with `npm run check:offline`). The first load downloads about 10.4 MB (126 files, build of 14/12/2026): everything the Arabic pilot uses, with woff2 fonts only. English-only drawings (`items/en/`, about 1.5 MB) and the `.woff` font fallbacks are not downloaded up front; each is kept offline the first time it is shown. No text-generating AI model is used with learners: the local model test of 14/12/2026 was no-go, so the tutor answers from lesson text on the device. Since 15/12/2026 a small on-device embedding model helps the tutor find the right reviewed passage (see "On-device semantic tutor" above); it is downloaded (about 150 MB with its runtime) only by opt-in, when a learner or trainer presses «حمِّل الآن» (Download now) or the lab is opened with `?ai=1`; never with the first load and never just because a free-text question is asked.
- Accessibility gaps: see [docs/ACCESSIBILITY.md](../../docs/ACCESSIBILITY.md).
