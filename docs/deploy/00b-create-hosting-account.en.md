# Creating the hosting account (Cloudflare) and publishing the demo link: simple steps for the project lead

Written 15/12/2026. The Arabic version (`00b-create-hosting-account.ar.md`) is the reference; this is its short twin. **No account has been created, and we will not create one for you.** You create the account, choose the password and keep it.

Why: the UNICEF EOI form asks for a **demo link**.

> **Status 16/12/2026: the demo link is live.** The no-database demo (`npm run build:demo`) runs on **Cloudflare Workers static assets** at **https://solarmind-lab.energcoiraqit.workers.dev** (statistics page with sample numbers: https://solarmind-lab.energcoiraqit.workers.dev/stats?demo=1). It records no data. The address `solarmind-lab.pages.dev` was never created and does not exist: do not put it in any form or document. The Pages steps below stay as the general route for a later full build (with the database); any Pages project gives its own `https://<name>.pages.dev` address.

Cloudflare facts (limits, upload methods, Pages vs Workers) were **checked on cloudflare.com on 15/12/2026**; sources at the end. Button names may change; "to confirm" means look for the closest name. Long technical steps: `03-go-live-checklist.en.md` (steps 4 to 10) and `02-database-and-hosting.ar.md`.

---

## The golden rule

The database (Supabase) gives the site only two public values: the Project URL and the public key (`anon` or `publishable`).

**Never send the service_role or secret key, or the database password.**
(Arabic, verbatim: «لا ترسل أبدًا مفتاح service_role أو secret، ولا كلمة سر قاعدة البيانات»)

Never paste them into Cloudflare either. The build refuses a secret key (`packages/lab/scripts/deploy-env.mjs`).

---

## Step 1: Create a free Cloudflare account

1. Open `https://dash.cloudflare.com/sign-up`, use the **company email**.
2. New strong password, saved at once in a password manager (Bitwarden, KeePassXC).
3. Confirm the email link.
4. If asked for a plan or a domain: **Free**, skip adding a domain. **No domain and no payment card are needed** for the free URL.

### Pages free plan (limits page, 15/12/2026)

| Item | Free limit | Enough? |
|---|---|---|
| Builds | 500 per month | Yes |
| Concurrent builds | 1 | Yes |
| Build timeout | 20 minutes | Yes (to confirm in the first log; the model download is included) |
| Files per site | 20,000 | Yes: about 222 files |
| Size per file | 25 MiB | Yes: the model is already split into parts of at most 20 MiB (`packages/lab/scripts/fetch-model.mjs`) |
| Custom domains | 100 per project | **Optional**, see step 4 |

## Step 2: Turn on two-factor authentication at once

1. Install an authenticator app (Google Authenticator, Microsoft Authenticator or Authy).
2. **My Profile → My Profile → Authentication**.
3. **Two-Factor Authentication → Set up**, then **Mobile App Authentication → Add**.
4. Scan the QR code, enter the 6-digit code.
5. Save the **backup codes** at once in the password manager.
6. Recommended: also a security key (**Security Key Authentication → Add**, e.g. Windows Hello); Cloudflare recommends more than one.

## Step 3: Choose a route

| | Route A: connect GitHub | Route B: upload a ready folder we build |
|---|---|---|
| When | **After** the public repository exists | **Now**, no repository needed |
| Who builds | Cloudflare, on every change | We do, on our computer |
| Updates | Automatic | We send a new folder, you upload it again |
| Switch to A later? | — | **No**: a Direct Upload project cannot be switched to Git. Route A is a second project |

**Advice:** route B now for a quick demo link, route A after the public-repository decision.

### Route A: connect a GitHub repository

**Decided 16/12/2026: the repository is public.** (Original note:) **Do not start before the public-repository decision:** decision 5 in `docs/proposal/12-eoi-form-answers.md` / `.ar.md` (section "Decisions needed from the project lead"): make the repository public, or give read access to UNICEF's account. Technically Cloudflare can read a private repository too, but a project is tied to one repository, so connect the final one once.

1. **Workers & Pages → Create → Pages → Connect to Git** (to confirm).
2. Install Cloudflare's GitHub app for **the SolarMind-XR repository only**.
3. Project name of your choice (Pages gives `https://<name>.pages.dev`); branch `main`. The live demo is not a Pages project: it is on Workers at the address above.
4. Build settings: Framework preset `None`; Root directory empty; Build command `npm run build:deploy -w packages/lab`; Build output directory `packages/lab/dist`.
5. **Settings → Variables and Secrets → Production**, type Text: `VITE_SUPABASE_URL` (Project URL, nothing after `.supabase.co`), `VITE_SUPABASE_ANON_KEY` (`anon` `eyJ...` or `sb_publishable_...`), `NODE_VERSION` = `24` (if refused use `22`; Cloudflare's current default is 22, to confirm).
   **Never send the service_role or secret key, or the database password.**
6. **Save and Deploy**. A good log starts with `[deploy-env] OK` and ends with `[deploy-env] ready to publish`. Errors: `03-go-live-checklist.en.md`, step 6.

Route A needs the Supabase project ready first (`00-create-database-account.en.md`, all ten migrations). Without the two values the build stops on purpose.

### Route B: upload a ready `dist` folder (no repository)

We build the site and send you a `dist` folder (or a ZIP of it). You only upload it.

| Build | Needs from you | What works |
|---|---|---|
| **Demo only (no database)** | Nothing | Full lab in explore mode with the tutor, no data recorded. Stats page shows demo figures under a fixed banner "Demo data for illustration only — not real results". We build it with `npm run build:demo` |
| **Full (with database)** | The two public values, after Supabase exists | Recording after consent, connected stats page |

"Demo only" is enough for the form and is the safest: it collects no data.

1. **Workers & Pages → Create application → Pages → Upload assets** / **Drag and drop your files** (to confirm).
2. Project name `solarmind-lab`.
3. Drag **the `dist` folder itself** (or our ZIP). `index.html` and `_headers` must be at its top level.
4. Wait until all files are uploaded (about 222 files, about 170 MB).
5. **Deploy site** (or **Save and Deploy**). Open the `https://<name>.pages.dev` link that Cloudflare shows, check the lab works, send us the link only.

Later updates: project → **Create a new deployment** → **Production** → upload the whole new folder.

| Upload method | Files | Per file |
|---|---|---|
| Dashboard drag and drop | **1,000** | 25 MiB |
| Wrangler (developers) | 20,000 | 25 MiB |

Our site is under both (about 222 files, largest 20 MiB); no total-size limit is documented. If a red warning appears on a file, stop and send us a screenshot: the dashboard cannot replace one file, only re-upload the whole project.

## Step 4 (optional): custom domain

**Not needed**; the free `*.workers.dev` link of the live demo (https://solarmind-lab.energcoiraqit.workers.dev), or a `*.pages.dev` link, is enough. A subdomain (e.g. `lab.example.iq`) needs only a CNAME at the current DNS provider. The apex domain needs its nameservers moved to Cloudflare: never without the IT officer (it affects company email and website).

## Pages or Workers? (honestly)

- Cloudflare's Pages Direct Upload page now says new static sites should use **Workers Static Assets**, and new features go to Workers.
- **Pages is not deprecated**; the Pages-to-Workers migration guide does not call it discontinued.
- Workers also supports `_headers`, with similar free limits (20,000 files, 25 MiB per file).
- **What we did (16/12/2026):** the live demo went on **Workers static assets** (https://solarmind-lab.energcoiraqit.workers.dev), as Cloudflare advises for new static sites. The Pages route (dashboard drag-and-drop, documented for Pages) stays valid for a later build; moving between the two needs no code change.
- **Cloudflare Drop** (8/7/2026): uploads a folder without an account, but the link lives 1 hour unless claimed, and `_headers` support is not documented. **Not used** for the form link.

## What not to do

- Never paste or send `service_role`, `secret` (`sb_secret_...`) or the database password, in Cloudflare, a message or a screenshot.
- Never share your Cloudflare password or backup codes, even with us; invite people with their own account (**Manage Account → Members**, to confirm).
- Never give Cloudflare's GitHub app access to **all** repositories.
- Do not set `VITE_TELEMETRY`, nor `VITE_TUTOR_URL` before the tutor gateway runs.
- Never edit `_headers` or anything inside `dist` by hand.
- Never upload a folder that did not come from the technical team or was changed after the build.
- Never move the company domain's nameservers without the IT officer.
- Do not use Cloudflare Drop for the form link. Never turn two-factor authentication off.

## Final checklist

- [ ] Cloudflare account with the company email; email confirmed; password in the password manager.
- [ ] Two-factor authentication on; backup codes saved.
- [ ] Route chosen: B now, A after the public-repository decision.
- [x] Live demo (16/12/2026): https://solarmind-lab.energcoiraqit.workers.dev opens the lab; https://solarmind-lab.energcoiraqit.workers.dev/stats?demo=1 shows the labelled sample data.
- [ ] Route B (a later Pages project): `dist` uploaded as received; `https://<name>.pages.dev` opens the lab.
- [ ] Route A: GitHub app limited to one repository; build command and output as above; three variables in Production; log ends with `ready to publish`.
- [ ] No `service_role`, `secret` or database password pasted or sent.
- [ ] Sent only the link to the team.

Next: `03-go-live-checklist.en.md` (checks after deploying, steps 7 to 10).

## Note for the technical team: demo-only build without a database (`npm run build:demo`)

Approved by the project lead on 16/12/2026 and implemented. Run from `packages/lab`:

```
npm run build:demo
```

In order, it: (1) **refuses to start** if `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` or `VITE_TELEMETRY` is set (a demo records nothing; use `npm run build:deploy` for the real pilot); (2) fetches and verifies the tutor model; (3) builds the lab; (4) removes the `https://<project-ref>.supabase.co` placeholder from `connect-src` in `dist/_headers`; (5) checks that no database address is in the code or `dist/stats/config.js`, that the model parts are complete, and that no file exceeds 25 MiB; (6) writes `dist/DEMO.txt` and prints "DEMO: no data recorded".

Tested 16/12/2026: 224 files (drag-and-drop limit 1,000); the lab shows the "nothing is recorded in this version" card, the stats page shows labelled demo data, and no request goes to any outside host. The resulting `dist` folder is what route B uploads.

## Sources (checked 15/12/2026)

- Pages limits: https://developers.cloudflare.com/pages/platform/limits/
- Pages Direct Upload (1,000 files drag-and-drop, 20,000 Wrangler, ZIP, no switch to Git, Workers advised for new static sites): https://developers.cloudflare.com/pages/get-started/direct-upload/
- Build image, Node default, `NODE_VERSION`: https://developers.cloudflare.com/pages/configuration/build-image/
- Custom domains: https://developers.cloudflare.com/pages/configuration/custom-domains/
- Two-factor authentication: https://developers.cloudflare.com/fundamentals/user-profiles/2fa/
- Migrate from Pages to Workers (Pages not deprecated, `_headers` supported): https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/
- Workers vs Pages matrix: https://developers.cloudflare.com/workers/static-assets/compatibility-matrix/
- Workers static asset limits: https://developers.cloudflare.com/workers/platform/limits/
- Cloudflare Drop (8/7/2026): https://developers.cloudflare.com/changelog/post/2026-07-08-cloudflare-drag-and-drop/
- Our file count and size (about 222 files, about 171 MB, largest 20 MiB): last local build in `packages/lab/dist`, 15/12/2026.
