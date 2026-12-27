# @solarmind/impact-backend

Anonymous, aggregate-only public impact statistics for SolarMind-XR. It meets the UNICEF Venture Fund requirement to publish measurable real-time data, while following DPG Standard indicators 7 (privacy) and 9A (data protection). See the [privacy policy](../../docs/PRIVACY.md).

The schema is ten SQL migrations, applied in order:

1. [20261128000000_impact_stats.sql](supabase/migrations/20261128000000_impact_stats.sql): sessions, scenario results, cohorts and `get_public_stats` (first web client).
2. [20261212000000_lab_training_stats.sql](supabase/migrations/20261212000000_lab_training_stats.sql): the training lab (`packages/lab`). It adds:
   - lab scenarios `s1`–`s5`, with CO₂ forced to 0 because a training exercise does not avoid emissions;
   - an age band, an app column and a governorate taken from the class code;
   - a learner number (seat 1–60 from the trainer's card), kept only with an accepted class code and never published;
   - `register_lab_session` (refuses under-18 trainees without an active class code), `record_scenario`, `record_quiz` (pre/post form, one of each per session) and `record_item` (with the optional first answer to the item's check question);
   - `get_public_stats_v2`: lab-only totals with k=5 suppression on every breakdown. The learning gain is paired per (class, learner number) across sessions.

3. [20261213000000_hardening.sql](supabase/migrations/20261213000000_hardening.sql): fixes before launch:
   - `record_quiz` accepts only the fixed 8-question form (`total = 8`);
   - `get_public_stats_v2` uses each learner's **first** pre-test and **first** post-test, so retakes cannot inflate the gain;
   - `assert_lab_session` and the new `cohort_lookup` are revoked from `anon` and `authenticated` too (Supabase grants new functions to them by default);
   - `register_session` and `record_result` (older web client, no longer deployed) are closed to visitors; `record_result` also refuses lab sessions and `s1`–`s5`;
   - an attempt limit on unknown class codes (30 per governorate prefix per 10 minutes, shared by `check_cohort` and `register_lab_session`), stored as the prefix and time only;
   - `register_lab_session` refuses an unknown or closed class code for every age (returns `false`, stores nothing) instead of saving an adult as "not verified".

4. [20261214000000_withdrawal_and_lockout.sql](supabase/migrations/20261214000000_withdrawal_and_lockout.sql) (13/12/2026):
   - `withdraw_learner(p_cohort, p_learner_no)`: admin-only withdrawal. It deletes every lab session of that (class code, card number) and all its results, returns the number of rows deleted and writes a `withdrawal_log` row (class code, count, time; no learner number). Revoked from `anon` and `authenticated`; granted to `service_role` where that role exists. Route: learner or guardian → trainer → data lead (class code and card number only) → this function;
   - `cohort_lookup` now always accepts a valid, active class code. Only unknown codes count toward the limit, and only unknown codes are refused while it is in force, so a flood of wrong codes cannot block real classes.

   The data dictionary and the setup steps for the lab are in [packages/lab/src/telemetry/README.md](../lab/src/telemetry/README.md).

5. [20261215000000_cohort_name_guard.sql](supabase/migrations/20261215000000_cohort_name_guard.sql) (14/12/2026): class names must be code-like labels (at most 40 characters); `is_test` classes are left out of public statistics.
6. [20261216000000_stats_integrity.sql](supabase/migrations/20261216000000_stats_integrity.sql) (14/12/2026): verified trainees (sessions with a valid class code) become the headline figure; `unverifiedTrainees` and a `verified` block are added; a global cap on unknown class-code lookups; attempt rows kept 1 hour.
7. [20261217000000_verified_rates.sql](supabase/migrations/20261217000000_verified_rates.sql) (14/12/2026): verified-only rates (female %, first-try %, quiz, item checks) inside `verified`.
8. [20261218000000_erase_session.sql](supabase/migrations/20261218000000_erase_session.sql) (14/12/2026): self-service erasure (see below).
9. [20261219000000_register_session_erase_hash.sql](supabase/migrations/20261219000000_register_session_erase_hash.sql) (14/12/2026): `register_session_v2` for the older `webxr-client` (see below).
10. [20261219000100_close_delete_session.sql](supabase/migrations/20261219000100_close_delete_session.sql) (14/12/2026): `delete_session(uuid)` closed to visitors (see below).

## Self-service "delete my data" (migration 20261218000000_erase_session.sql)

[20261218000000_erase_session.sql](supabase/migrations/20261218000000_erase_session.sql) lets a trainee delete their own session without anyone's help (DPG indicator 7):

- For each session the lab makes a random **erase token** (at least 128 bits) on the device and sends only its **SHA-256** (64 hex characters) at registration, through `register_lab_session_v2` (same 7 arguments as `register_lab_session`, plus `p_erase_hash`). The token itself is never stored on the server. A hash is stored only on a session that has none, and only within 1 hour of its creation, so it can never be added to or replaced on an older session.
- `erase_session(p_session uuid, p_secret text)` deletes that session and all its results (quiz, scenarios, items) when `p_secret` is the token, and returns **only the number of rows deleted**. An unknown id, a wrong token, a session without a token or malformed input all return `0`, so the function never tells anyone without the token whether an id exists.
- Failed attempts are limited to 300 per 10 minutes in total (then `54000`); the right token is checked first and always succeeds, so a flood cannot block a real erasure. The failure log (`erase_attempts`) holds the time only and is kept 1 hour. Each successful erasure writes `erasure_log` (number of rows and time only) for the DPIA log.
- Sessions registered before this migration, or by a client that sends no hash, have no token: they are erased only by `withdraw_learner` (class sessions, through the trainer and the data lead) or by the retention deletion.
- **Older `webxr-client` (migration 9).** `register_session_v2` (the same 5 arguments as `register_session`, plus `p_erase_hash`) registers like `register_session` and stores the hash with the same rules, on `webxr-client` rows only (never on a lab row). The client (`packages/webxr-client/src/telemetry`) uses the same token approach as the lab: 32 random bytes from Web Crypto, no `Math.random` fallback, token in page memory only, only the hash in the queue. Like `register_session`, `register_session_v2` is **not** open to visitors (granted to `service_role` only, where that role exists): the older client is not deployed. To bring it back, grant `register_session_v2` and `record_result` to `anon` in a new migration after a review of the age rule; never grant `register_session` again.
- **`delete_session(uuid)` closed (migration 10).** It takes the session id alone (an id sent with every write) and reveals whether it existed. Since `20261219000100_close_delete_session.sql`, `anon` and `authenticated` get `permission denied` (`42501`); it is **not** dropped and stays callable by `service_role` (server side only) for the manual erasure route.

## Security model

| Layer | What it does |
|---|---|
| Tables | Row level security on, no policies, all privileges revoked from the public roles. Visitors cannot read or write any row directly. |
| `register_session` | Older web client only. **Closed to visitors since the third migration.** |
| `record_result` | Older web client only. **Closed to visitors since the third migration**, and refuses lab sessions and `s1`–`s5`. |
| `check_cohort` | Tells whether a cohort code is valid, without revealing the list of cohorts. Attempt limit on unknown codes (third migration); valid codes always pass (fourth migration). |
| `register_session_v2` | Older web client with an erase hash (ninth migration). **Not open to visitors** (`service_role` only). |
| `erase_session` | Self-service right to erasure: deletes a session and its results only with the erase token whose SHA-256 was stored at registration; answers with the row count only (0 for every failure); failed attempts limited. |
| `delete_session` | Erasure by session id alone. **Closed to visitors since the tenth migration** (`permission denied`); kept for `service_role` (manual route). |
| `withdraw_learner` | **Admin only** (owner / `service_role`; revoked from `anon` and `authenticated`). Withdrawal by class code and card number; logged in `withdrawal_log` without the card number. |
| `get_public_stats` | Aggregates only. Female percentage and average mastery are hidden below 5 contributors (k-anonymity). |

The lab functions add:

| Function | Integrity rules |
|---|---|
| `register_lab_session` | Under-18 needs an active class. An unknown or closed code returns `false` and stores nothing (any age). Learner number 1–60, kept only with an accepted class. Rate limits in separate buckets: per class 120 new sessions per 10 minutes and 10 per (class, learner number) per hour; without a class 300 per minute in total. |
| `record_quiz` | One pre-test and one post-test per session. `total` must be 8 (the fixed form); 0 ≤ score ≤ 8. In a class session, a post-test is refused unless a pre-test came first in this session or in an earlier session of the same (class, learner number). |
| `record_item` | One row per (session, item); at most 60 per session per hour. The first check answer is stored and never changed. |
| `get_public_stats_v2` | Aggregates only, k=5 on every percentage, average and breakdown. No learner number and no class code in the output. |

### Limits of a public key (what cannot be prevented)

The website must hold the anon key, so anyone can call these functions directly. The rules above stop malformed data, replays inside one session and a single flood from blocking everyone, but they **cannot** stop the following:

- **Invented adult sessions.** Sessions without a class code (18+) can be created by a script, up to the rate limit, and they raise the trainee count and the averages. Report the **verified** (class) numbers as the main evidence; treat the unverified totals as indicative.
- **Misuse of a real class code.** Whoever learns a class code can add sessions to that class, up to its limit, and can submit fake pre/post scores for any learner number in it. Keep class codes inside the classroom, set `active = false` when the class ends, and compare the counts with the trainer's attendance sheet.
- **Score honesty.** The score is computed on the device. A modified client can send any score between 0 and 8.
- **Duplicate learner numbers.** If two learners in one class type the same number, their tests are mixed. The trainer must check the cards.
- **Several sessions per learner.** A learner can open new sessions; pairing uses the first pre-test and the first post-test of each (class, learner number); retakes are ignored.

For a stronger guarantee, the pilot evaluation should export the raw rows per class and check them against the trainer's records (see the pilot protocol).

**Do not delete a cohort row** that has sessions: a learner number or an under-18 session needs a class, so the database refuses. Deactivate it instead (`active = false`).

The test suite runs the migrations on a real PostgreSQL engine (PGlite), with Supabase's default grants to `anon` and `authenticated` (and, in the last two test files, `service_role`) switched on, and checks all of this as those roles:

```bash
npm test -w @solarmind/impact-backend
```

## Connect a Supabase project

1. Create a free account at [supabase.com](https://supabase.com) and a new project. A region close to Iraq (for example Frankfurt, `eu-central-1`) keeps latency low.
2. In the project, open **SQL Editor**, paste each migration file in order (all ten) and run it. (Or, with the Supabase CLI: `supabase link` then `supabase db push`.)
3. Add your pilot cohorts in the SQL Editor:
   ```sql
   insert into public.cohorts (code, name) values ('PILOT-BAGHDAD-01', 'BGD pilot cohort 1');
   ```
4. In **Project Settings → API**, copy the **Project URL** and the **anon / publishable** key. This key is designed to be public; never use the `service_role` key in the website.
5. Configure the website build:
   - Local: create `packages/lab/.env.local` from [.env.example](../lab/.env.example).
   - Cloudflare Pages (recommended): see [docs/deploy/02-database-and-hosting.ar.md](../../docs/deploy/02-database-and-hosting.ar.md). The build also writes `stats/config.js` for the public statistics page from the same two values.
   - GitHub Pages: add repository **variables** `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Settings → Secrets and variables → Actions → Variables). The deploy workflow passes them to the build.
   - Vercel: add the same two environment variables in the project settings.

Without these variables the website still works fully; the impact tab simply says statistics are not connected.

**Note:** projects on Supabase's free plan are paused after a period of inactivity. Keep the project active during a pilot, or use a paid plan or self-hosting for production.

## Self-hosting

Supabase is open source, and the migration also runs on any PostgreSQL 15+ that has roles named `anon` and `authenticated` with an API layer such as PostgREST in front of it. This keeps the solution free of proprietary dependencies, as UNICEF Venture Fund rules require.

## Managing data

Use the Supabase table editor or SQL editor with an administrator account to:

- Add or deactivate cohorts (`update public.cohorts set active = false where code = '...'`).
- Export raw, anonymous data for evaluation (`scenario_results` joined with `trainee_sessions`).
- Delete data at the end of the retention period.
