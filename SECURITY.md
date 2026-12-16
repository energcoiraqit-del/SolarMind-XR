# Security Policy

**Company (legal name):** TAQAT ALIRAQ ALMUTAJADEDA COMPANY FOR TRADING AND MAINTENANCE OF AIR CONDITIONING AND ELECTRICAL SYSTEMS LTD, trading as Renewable Energy Power of Iraq ("Energco")
**Registered office:** Iraq – Baghdad – Al-Mansour – Al-Ruwad Street – Khalid Building – next to Mshmsha Refreshments
**Project:** SolarMind-XR

## Supported versions

SolarMind-XR is a prototype. Only the latest commit on `main` is supported. The legacy packages not used by the lab (`packages/webxr-client`, `packages/workshop`, `packages/socratic-tutor`, `packages/physics-engine`, `prototype-mockup/`) receive no security fixes.

## Reporting a vulnerability

**Please do not report security problems in public issues.**

- **Primary channel:** GitHub **private vulnerability reporting**. Open the repository on GitHub, go to the **Security** tab and choose **"Report a vulnerability"**. Only the maintainers can see the report. (This channel works once the repository is public and private vulnerability reporting is turned on in its settings.)
- **Fallback, if you cannot use GitHub:** email **[TO FILL: project security contact email]**.

Include what you found, how to reproduce it, and the impact. Do not access, change or delete data that is not yours, and do not test against a live database with real trainee data; use a local copy of `packages/impact-backend` (its tests run on PGlite).

We aim to acknowledge reports within **3 working days** and to give a fix plan within **14 days**. We will credit you if you wish.

**If the issue could expose data about a child** (a trainee under 18), say so in the first line. The current pilot is for adults aged 18–24 only; the school phase (15–17) is postponed until ethics approvals are complete, but this rule applies to any data about a child. Such reports are also handled under [docs/CHILD-SAFEGUARDING.md](docs/CHILD-SAFEGUARDING.md), and any confirmed exposure is reported to UNICEF within 24 hours.

## Security design in brief

- **No secrets in the website.** The lab may contain only the public Supabase URL and the anon (publishable) key, from build-time variables. The service key and any model-gateway secrets stay on servers.
- **Database:** row-level security on every table with no policies, no table privileges for public roles, and access only through `SECURITY DEFINER` functions that validate input and rate-limit writes. The public reads aggregates only, with k=5 suppression.
- **Minimal data:** no names, free text, IP addresses or location are stored (see [docs/PRIVACY.md](docs/PRIVACY.md)), which limits the impact of any breach.
- **Tutor:** retrieval runs on the device. The planned self-hosted model gateway must not log questions, must rate-limit, and must accept only on-topic requests.
- **Dependencies:** OSI licences checked by `npm run check:licenses`. Automated dependency-vulnerability alerts are **Planned** once the repository is public.

## Known limitations

- The repository is public since 16/12/2026 (https://github.com/energcoiraqit-del/SolarMind-XR), but no public advisory process is set up yet. [TO CONFIRM: private vulnerability reporting switched on in the repository settings.]
- No external security review has been done yet (**Planned**, budgeted in the proposal).
