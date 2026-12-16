# Lab training statistics (telemetry)

The lab publishes anonymous, aggregate training numbers so that anyone can check the project's impact in real time (UNICEF Venture Fund criterion 5). The public page is `stats.html`, which is served next to the lab (for example `https://<site>/stats.html`).

- **Code:** `src/telemetry.ts` is the public API. `src/telemetry/*` contains the offline queue, the transports, the class-code rules and the core logic.
- **Database:** `packages/impact-backend/supabase/migrations/`: **ten migrations**, applied in date order (listed in the set-up steps below).
- **Policy:** what may be recorded, and for how long, is set by [docs/PRIVACY.md](../../../../docs/PRIVACY.md) and [docs/DPIA.md](../../../../docs/DPIA.md). No new field leaves the device without updating both first.

## When something is recorded

Nothing is recorded unless **both** of these are true:

1. **Configured.** The build has `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (mode `supabase`), or `VITE_TELEMETRY=mock` (mode `mock`: kept in memory and logged to the console in development, never sent). Without them the mode is `off` and every function does nothing.
2. **Allowed.** This is decided only from what the app passes to `startSession({ cohort, ageBand, gender, consented, learnerNo })`:

| Age band | Recorded only if |
|---|---|
| `15-17` | A valid class code **and** `consented`. The class runs under a trainer; the school keeps signed paper guardian consent; the trainee gives assent. The server also refuses an under-18 session without a real, active class code. **School phase only: postponed; no 15–17 class codes are created for the 1/2027 pilot.** |
| `18-24`, `25+` | `consented` (the trainee opts in), with or without a class code. The 1/2027 pilot (Erbil, university students aged 18–24, signed adult consent) uses class codes with the `ERB` prefix. |

Without a code, a trainee under 18 uses explore mode: the lab works fully and nothing is recorded or sent.

## Class (cohort) codes

The format is `AAA-XXXX`, for example `ERB-24A7`.

- **`AAA`:** 3 Latin letters for the governorate.
- **`XXXX`:** 4 letters or digits chosen by the programme team for one class.

`validCohortCode()` checks the format only; the database decides whether a code is a real, active class (table `public.cohorts`). The governorate is taken from an accepted code **on the server**, never from the device or its network address.

Governorate prefixes used by the public page:

| Code | Governorate | Code | Governorate | Code | Governorate |
|---|---|---|---|---|---|
| BGD | بغداد | BSR | البصرة | ERB | أربيل |
| SUL | السليمانية | DHK | دهوك | | |
| KRK | كركوك | ANB | الأنبار | DIY | ديالى |
| SAL | صلاح الدين | BBL | بابل | KRB | كربلاء |
| NJF | النجف | QAD | القادسية | MTH | المثنى |
| DQR | ذي قار | MSN | ميسان | WST | واسط |
| HLB | حلبجة | | | | |

The company's branches are Erbil, Baghdad and Fallujah; pilot classes are planned only in these governorates (prefixes `ERB`, `BGD`, `ANB`). The class label (`name`) must be a neutral code-like label such as `ERB-A1`, never a school, teacher or student name. (The public page's own prefix list in `public/stats/stats.js` is code, not covered by this note.)

## Learner number (seat 1–60)

In a class session the gate also asks for the learner's number in the class (1–60), which the trainer prints on the learner's card.

- It is **pseudonymous**: not personal data on its own, but in the school phase the school's card list can link it to a name. That paper list stays with the school and never enters the system. In the adult pilot no such list exists; the participant keeps a withdrawal slip.
- It is sent only with a valid class code. `validLearnerNo(n)` checks it is a whole number 1–60; anything else, or a number without a class code, becomes `null`. The server applies the same rule.
- It lets the **pre-test and post-test of the same learner be paired** across sessions (for example the pre-test on day 1 and the post-test on day 3), by `(class code, learner number)`.
- It is **never published**. The public output contains no learner number and no class code.
- Two learners who type the same number in the same class will be mixed up. The system cannot detect this; the trainer must check the cards.

Create a class in the Supabase SQL editor:

```sql
insert into public.cohorts (code, name) values ('ERB-24A7', 'ERB-A1');
```

## Data dictionary

These are all the fields that leave the device. There is nothing else: no names, no free text (tutor questions are never sent here), no IP-derived data (location comes only from the class code), and no device fingerprint (no user agent, screen size or hardware data).

| Field | Function | Values | Why it is collected |
|---|---|---|---|
| `p_id` / `p_session_id` | all | Random UUID made in the browser for this training session; kept in the tab's `sessionStorage`; every new entry (consent/start) makes a new one, and the trainer's "Next learner" button clears it | Links one session's events together. It cannot be linked to a person. It is also the key for the right to erasure: "Delete my data" calls `erase_session` with this id and a one-time token kept in memory; only its SHA-256 (`p_erase_hash`) is sent at registration. |
| `p_age_band` | `register_lab_session` | `15-17`, `18-24`, `25+` | Shows that the project reaches youth (15–24). It also enforces the under-18 rule on the server. |
| `p_gender` | `register_lab_session` | `female`, `male` or null (optional, not answered) | Shows gender reach (UNICEF priority). Published only as a percentage once 5 or more people have answered. |
| `p_cohort_code` | `register_lab_session` | `AAA-XXXX` or null | Marks verified pilot participants in a supervised class. The governorate (its first 3 letters) is derived from it on the server. |
| `p_learner_no` | `register_lab_session` | 1–60 or null; only with an accepted class code | Pairs the same learner's pre-test and post-test across sessions. Never published. |
| `p_app_version` | `register_lab_session` | for example `lab-0.1.0` | Tells which version produced the data, so numbers from different versions can be told apart. |
| `p_locale` | `register_lab_session` | `ar` | The interface language. |
| `p_erase_hash` | `register_lab_session_v2` (since 14/12/2026) | 64 lowercase hex characters (SHA-256) or null | Hash of a random erase token (32 bytes from `crypto.getRandomValues`, base64url) made on the device for this session. Only the hash is queued and sent; the token stays in the page's memory (never `localStorage`/`sessionStorage`) and is sent only by **Delete my data** (`erase_session(p_session, p_secret)`, which returns the number of rows deleted). The server stores the hash only within 1 hour of the session row being created. Null for sessions queued by older versions or without Web Crypto: those use the manual route (docs/PRIVACY.md section 7). If the database lacks the migration (`PGRST202`), the lab falls back to `register_lab_session` without the hash. |
| `p_scenario_id` | `record_scenario` | `s1`–`s5` | Shows which inverter-settings exercise was solved. |
| `p_solved_first_try` | `record_scenario` | true / false | Gives the first-try success rate, a measure of understanding. |
| `p_hints` | `record_scenario` | 0–50 | The number of hints used. The server derives a mastery score from it. |
| `p_duration_s` | `record_scenario` | 0–86400 seconds | Time on task. |
| `p_phase`, `p_score`, `p_total` | `record_quiz` | `pre` / `post`, integer 0 ≤ score ≤ total ≤ 100; one of each per session | Gives the learning gain (post minus pre) of the fixed form: the criterion-3 evidence. |
| `p_item_id` | `record_item` | the item key, for example `hybrid` | Counts which equipment items the trainee confirmed understanding. |
| `p_check_correct` | `record_item` (optional) | true / false: the FIRST answer to the item's check question | A secondary measure of understanding per item. Only the first answer counts. |

The server adds `created_at`, which is needed for the rate limits and the "last updated" time.

**CO₂:** a training exercise does not avoid emissions, so lab scenarios always store `co2_avoided_kg = 0`. The database enforces this with a check constraint, and the public page shows no CO₂ figure.

**Public output (`get_public_stats_v2`):**

- **headline = `verifiedTrainees`** (`'headline': 'verifiedTrainees'`): sessions registered with a valid, active, non-test class code. This is the only number to report as reach;
- `unverifiedTrainees`: self-registered sessions without a class code, shown on the public page only as an uncounted side note. `trainees` (= verified + unverified) is kept for compatibility and is never reported as reach;
- `verified.{trainees, byAgeBand, scenariosSolved, itemsUnderstood}`: the same figures for verified class sessions only. The public page (`public/stats/stats.js`) shows these; against an older backend without them it falls back to the old totals and marks them "unverified";
- `verified.{genderReported, femalePct, firstTryPct, quiz, itemChecks}` (migration `20261217000000_verified_rates.sql`): the rates for verified class sessions only, same shapes and same k = 5 rule as the top-level keys. `verified.femalePct` keeps the same rule as `femalePct`: under-18s are never asked their gender (the server stores null for 15-17), so they are outside its denominator. The quiz gain was already class-only (numbered learners), so `verified.quiz.gainPct` equals `quiz.gainPct`. The public page shows these rates; against a backend without them (16/12/2026 or older) it shows the top-level rates with an "unverified" scope line under each;
- female % (top level: all sessions, kept for compatibility);
- breakdowns by age band and by governorate;
- scenarios solved and first-try %;
- average pre and post quiz scores, and the gain **paired per (class, learner number)**: only learners with both a pre-test and a later post-test count;
- items understood, and the first-try rate of the item check questions.

Every percentage and average needs at least 5 contributors. Every breakdown group of 1–4 people is shown as "hidden" (`null`). Small governorates are merged into "other governorates" only when together they reach 5.

## Integrity rules

On the device (`core.ts`) and again on the server:

- one pre-test and one post-test per session; a second one is ignored on the device and refused by the server;
- 0 ≤ score ≤ total ≤ 100;
- in a class session, a post-test needs a pre-test first: in the same session, or in an earlier session of the same class and learner number;
- one check answer per item and session (the first);
- rate limits in separate buckets: per class (120 new sessions per 10 minutes, 10 per learner number per hour) and, for sessions without a class, 300 per minute in total. A flood without a class code cannot block a class, and a flood in one class cannot block another.

What a public key cannot prevent is listed in `packages/impact-backend/README.md` ("Limits of a public key").

## Offline behaviour

Events wait in a queue in `localStorage` (`solarmind.lab.telemetryQueue.v1`, at most 300 items). They are sent in order and in batches:

- 3 seconds after an event;
- when the connection returns;
- when the tab is hidden;
- every 30 seconds while items are waiting.

The queue is **not anonymous**: it holds no names, but it is pseudonymous. Each waiting item keeps the learner's session id, age band, class code and seat number, and stays on this device until it is sent. After the trainer's "next learner" button, unsent items of the previous learner stay in the queue (detached from the new session, so nothing is added to them) until they are sent.

A failure that can succeed later (offline, server busy) keeps the item. An item the server refuses as invalid (for example, a minor without a real class code, or a rate limit) is dropped so it cannot block the queue.

## Set up a free Supabase project (one time)

No account was created for you. Do these steps yourself:

1. Sign up at supabase.com, create a **new project** on the free plan and choose a region near Iraq (for example Frankfurt, `eu-central-1`).
2. In **SQL Editor**, run the migrations in order, pasting each whole file and running it:
   1. `packages/impact-backend/supabase/migrations/20261128000000_impact_stats.sql`
   2. `packages/impact-backend/supabase/migrations/20261212000000_lab_training_stats.sql`
   3. `packages/impact-backend/supabase/migrations/20261213000000_hardening.sql`
   4. `packages/impact-backend/supabase/migrations/20261214000000_withdrawal_and_lockout.sql`
   5. `packages/impact-backend/supabase/migrations/20261215000000_cohort_name_guard.sql`
   6. `packages/impact-backend/supabase/migrations/20261216000000_stats_integrity.sql`
   7. `packages/impact-backend/supabase/migrations/20261217000000_verified_rates.sql`
   8. `packages/impact-backend/supabase/migrations/20261218000000_erase_session.sql`
   9. `packages/impact-backend/supabase/migrations/20261219000000_register_session_erase_hash.sql`
   10. `packages/impact-backend/supabase/migrations/20261219000100_close_delete_session.sql`

   Or, with the Supabase CLI: `supabase link --project-ref <ref>`, then `supabase db push`.
3. Add your classes (`insert into public.cohorts ...`, as shown above).
4. In **Project Settings → API**, copy the **Project URL** and the **anon / publishable** key.
   - The anon key is public by design. It can only call the secured functions; it cannot read or write any table.
   - **Never** use the `service_role` key in the website or in `config.js`.
5. Put the values in these places:

| Where | What |
|---|---|
| Local development | `packages/lab/.env.local` (git-ignored by Vite's convention). Add `VITE_SUPABASE_URL=https://<ref>.supabase.co` and `VITE_SUPABASE_ANON_KEY=<anon key>`. Restart the dev server. |
| Local demo without a backend | `packages/lab/.env.local`: `VITE_TELEMETRY=mock`. In development only, you can also run `localStorage.setItem('solarmind.telemetry.mode','mock')` in the browser console and reload. |
| GitHub Pages / CI build | Repository variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, passed to `npm run build -w packages/lab`. |
| Vercel | The same two environment variables in the project settings. |
| Public page | `packages/lab/public/stats/config.js`: set `supabaseUrl` and `anonKey`. While it is empty, the page shows "not connected yet" and fake round demo numbers under a red banner «بيانات تجريبية وهمية للعرض فقط» and a watermark. |

Free Supabase projects pause after a period of inactivity, so keep the project active during the pilot. Supabase is open source and the migrations run on any PostgreSQL 15+ with PostgREST, so self-hosting is possible.

## Checks

- `npm test -w packages/impact-backend` runs the migrations on a real PostgreSQL engine (PGlite) as the anonymous role. It checks permissions, the minor rule, the learner number, quiz caps and order, pairing, per-class rate limits, the zero-CO₂ rule, k=5 suppression and erasure.
- `npm test -w packages/lab` includes `src/telemetry/core.test.ts`: the device-side rules (learner number, quiz caps, item checks).
- `stats.html` without `config.js` values shows FAKE round demo numbers with a red banner «بيانات تجريبية وهمية للعرض فقط» and a watermark on the whole page.
- In development, `window.__telemetry` shows the mode and the queue (`queued()`, `flush()`, `sent()`, `setOffline(true|false)` in mock mode).
