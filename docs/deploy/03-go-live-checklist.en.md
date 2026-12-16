# Go-live checklist: public statistics page and lab site

Written 14/12/2026 from the code and from local builds run with fake values only. **No account was created and no real key is in any file.** The Arabic version (`03-go-live-checklist.ar.md`) is the reference; this is a short twin. Long details live in `02-database-and-hosting.ar.md` (cited as "02").

**Start here:** simple steps for creating the database account yourself: `00-create-database-account.en.md`.

**Hosting account and demo link:** creating the Cloudflare account yourself and publishing (connect the repo or upload a ready folder): `00b-create-hosting-account.en.md`.

> **Status 16/12/2026:** the live no-database demo (`npm run build:demo`, records no data) runs on **Cloudflare Workers static assets** at https://solarmind-lab.energcoiraqit.workers.dev; statistics page with sample numbers: https://solarmind-lab.energcoiraqit.workers.dev/stats?demo=1. The address `solarmind-lab.pages.dev` was never created and does not exist. This checklist stays the general route for the later full build (with the database); do not run step 7 against the demo, whose stats page shows labelled sample data on purpose. Public repository since 16/12/2026: https://github.com/energcoiraqit-del/SolarMind-XR.

## Rules

1. The lead creates every account, accepts terms and grants permissions himself.
2. Only two **public** values enter the project: the Supabase Project URL and the anon/publishable key. The service_role/secret key and the database password never leave the lead's password manager. The build refuses a secret key (`packages/lab/scripts/deploy-env.mjs`).
3. Order: Supabase project, then all migrations, then the two values, then deploy.

## Accounts and recommendation

- **Supabase** (Free tier; region **Frankfurt eu-central-1**, see 02 section 2; free projects pause after about a week idle, to confirm).
- **Cloudflare Pages (recommended)**: free with a private repo, and it applies `_headers` (CSP, HSTS, framing). **GitHub Pages** needs a public repo on the free plan and ignores `_headers` entirely. The DPG Standard requires public code, so GitHub Pages becomes free once the repo is public, but it still sends no security headers. `.github/workflows/deploy-pages.yml` stays ready and uses the same guard.
- Open source: hosting choice does not affect openness; the code stays MIT in the repo and `npm run build:deploy` reproduces the deployment for anyone with their own two values.
- Data location: the static host stores no learner data (it does see visitor IPs in its technical logs; record in the DPIA). Pseudonymous aggregates live only in Supabase (Frankfurt). PostgreSQL 15+ in Iraq is possible if a partner requires it.

## Steps

1. Create the Supabase project (02 section 2).
2. Apply the migrations in `packages/impact-backend/supabase/migrations/` in filename order, none skipped (all ten, `20261128...` to `20261219000100...`, running each check in 02 section 3b).
3. Copy the Project URL (`https://<20 chars>.supabase.co`, nothing after it) and the **anon** key (Legacy API keys, `eyJ...`; publishable `sb_publishable_...` also accepted, verify rows arrive).
4. Cloudflare: Workers & Pages > Create > Pages > Connect to Git; grant access to this repo only. Root directory empty; build command `npm run build:deploy -w packages/lab`; output `packages/lab/dist`.
5. Settings > Variables and Secrets > **Production**, type Text: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `NODE_VERSION=24`. Preview builds without these values fail on purpose (the live site is unaffected). GitHub Pages alternative: repository **Variables** tab (not Secrets) with the same two names, Pages source = GitHub Actions, run the workflow manually.
6. Deploy. The log shows `[deploy-env] OK` first and `[deploy-env] ready to publish` last. Any `[deploy-env] STOP:` line names the problem (missing value, secret key, URL with a path, malformed key) in English and Arabic. A failed build leaves the last good deployment live.
   - **Tutor model (added 14/12/2026).** Between the two lines, `build:deploy` runs `node scripts/fetch-model.mjs`: it downloads the tutor's on-device model (multilingual-e5-small, MIT, ~135 MB) from huggingface.co, pinned to one commit in `packages/lab/scripts/model-pins.json`, checks every file's SHA-256 and splits the model into parts under 20 MiB (Cloudflare's per-file limit is 25 MiB). Log: `model ready: ...` (or `model OK: ...` when already there). A failed download or a wrong checksum stops the build; the last good deployment stays live. With the WebAssembly runtime (~15 MB) the hosted lab carries about **150 MB** more. The GitHub Pages workflow caches the model between runs (key = hash of `model-pins.json`); a Cloudflare build may download it again each time.
7. Stats page: `https://<site>/stats/config.js` shows the URL; `https://<site>/stats.html` shows "connected, auto-refresh every minute" and no red demo banner. Most figures stay hidden until 5 people (k=5).
8. Lab: `https://<site>/` (Arabic default, `?lang=en` English). Run the end-to-end test in 02 section 8 and delete the test data afterwards.
9. Offline: load once, DevTools > Application > Service workers shows `sw.js` activated; Network > Offline, reload, the start screen opens. The stats page always needs the network. CI runs the automated check (`npm run check:offline -w packages/lab`).
   - **Preload the tutor model over school Wi-Fi.** The model (~150 MB with its runtime) is not part of the install download and is **never downloaded by itself** (15/12/2026): when it is not cached, the tutor answers by keyword search and the chat offers «Download now» for the learner to choose. Before a class, on each tablet or PC, on the school Wi-Fi: open the lab with the trainer link `…/?ai=1` (starts the download without the button), enter as 18+ in explore mode, open the chat and wait until it says "Smart understanding is ready" (about a minute). DevTools > Application > Cache storage shows a `solarmind-model-...` cache; after that the tutor works offline too. Devices with Save-Data on, under 4 GB of reported memory (since 16/12/2026; was 2 GB) or without WebAssembly skip the model and use keyword search only.
10. CSP: the build fills `<project-ref>` in `dist/_headers` (never edit by hand) and adds the `VITE_TUTOR_URL` origin when set. It stays **report-only**. Check the console for `[Report Only]` violations; when clean, set build variable `CSP_ENFORCE=1` and redeploy to enforce. Delete it to revert.
   - **Enforced-policy test (15/12/2026).** The lab was built and served locally with the same policy **enforced** (`Content-Security-Policy`, a dummy Supabase host in place of `<project-ref>`). Covered: start screens AR/EN, 3D room, section menu, item cards and photo gallery, both explainer iframes, keyword chat, settings popover, opt-in model download (and the `?ai=1` trainer link) up to "Smart understanding is ready" and an answer, service worker registration and offline reload, credits page, stats page. **Result: zero violations**; the policy needed no change. WebAssembly runs thanks to `'wasm-unsafe-eval'`; the model's Web Workers run under `worker-src 'self'`. Not covered locally: the real Supabase connection (recording, connected stats page) and the tutor gateway (the local build has no values).
   - **Recommendation:** `CSP_ENFORCE=1` can be used for the pilot. First check once on the deployed site while still report-only: one recorded session after consent and the stats page showing "connected", with no `[Report Only]` messages. Then enforce.

## Rollback

- Broken release: Cloudflare Deployments > pick the last good one > Rollback.
- Stop recording now: the `revoke` statement in 02 section 9 (instant, no rebuild).
- Demo-only site: switch the build command to `npm run build -w packages/lab` and remove the two values. Removing the values alone with `build:deploy` makes the build fail and keeps the previous connected deployment live.
- Leaked secret key: rotate in Supabase immediately (02 section 9).
- GitHub Pages: re-run the workflow on an older good commit.
