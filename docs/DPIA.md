# Data Protection Impact Assessment (short form)

**SolarMind-XR training lab and impact statistics**
**Status: v0.4 (revised 16/12/2026), draft for approval**

| | |
|---|---|
| Organisation (controller) | **TAQAT ALIRAQ ALMUTAJADEDA COMPANY FOR TRADING AND MAINTENANCE OF AIR CONDITIONING AND ELECTRICAL SYSTEMS LTD**, Iraq – Baghdad – Al-Mansour – Al-Ruwad Street – Khalid Building – next to Mshmsha Refreshments |
| Owner | Data protection lead **[name withheld until written consent] [TO CONFIRM: written acceptance of the role]** |
| Approver | Director **Dr. Bilal Eid**, signature **..........**, date **[ / / ]** |
| Review | Before the 1/2027 pilot, before the school phase, after each pilot, and whenever recording, hosting or the tutor changes |
| Arabic text | [DPIA.ar.md](DPIA.ar.md) (full translation; this English text is the reference) |

**Why a DPIA.** It is part of the UNICEF contract condition on data protection (General Terms 5.6 and 5.7: a data protection policy and security and privacy measures). It is done because the project processes learner data with new technology (VR and an on-device AI search in the tutor), publishes outcomes, and will later include children aged 15–17. The policy itself is [PRIVACY.md](PRIVACY.md). How the lab and its tutor work is described in [packages/lab/README.md](../packages/lab/README.md); this assessment covers only the processing of personal data.

**Scope of v0.4 (revised 16/12/2026).** (1) **Pilot 0** (one pilot day, Erbil, [TO CONFIRM: date], no later than 14/1/2027): **university students aged 18–24 only**, with an information sheet and a signed adult consent form kept by the university. (2) **School phase (15–17): postponed** until the independent ethics committee's written decision and the official permissions are in place; the date is [TO CONFIRM]. (3) No model that writes text is used with learners; the tutor shows only reviewed lesson passages, chosen on the device by keyword search and an on-device AI semantic search. (4) Statistics are hosted on Supabase (free plan) before the grant and on a managed PostgreSQL (budget line E1) during the grant.

**Rule on AI (UNICEF EOI condition: open-source solution).** No closed or cloud AI model (for example Claude or ChatGPT) is used with learners or with learner data, for testing or otherwise. Staff may use closed models only for development work that contains no learner data. Any use of a model that writes text with learners would need a new DPIA version and the director's written approval **before** use.

## 1. Data map: what, where, who, how long

### 1a. Processing activities

| # | Activity | Data | Where | Who can see it | How long | Basis |
|---|---|---|---|---|---|---|
| A | **Explore mode** (default, everyone; only mode for under-15s) | progress in page memory; the chosen language (`solarmind.lang`) | the browser | the learner at the screen | until the page closes; language until the browser is reset | not personal data |
| A2 | **On-device semantic search** in the tutor | the typed question, turned in page memory into a "meaning vector" and compared with the reviewed passages; the model files (not personal data) | the browser on the device only. In the learner build (no tutor server configured, the default and the pilot setting) no question, vector or score leaves the device | nobody | question and vector: page memory for the request only | not stored or shared. Fetching the model files from the lab host is like loading any lab page (the host may see the IP in its normal web logs, see H) |
| B | **Generative tutor gateway** (`packages/tutor-gateway`) and its log line (former activity C) | — | — | — | — | **not in use.** Any use needs a new DPIA version first |
| D | **Training statistics** (only when the learner opted in, or joined a class with a code) | see 1b | browser queue → HTTPS → Supabase (PostgreSQL) via secured functions | database administrators only; public: aggregates with k=5 | individual rows: at most 12 months after the end of the pilot evaluation (a shorter period may be set in a pilot's information sheet [TO CONFIRM for the 1/2027 pilot]) | adults: signed consent (pilot) or own opt-in; 15–17 (school phase): ethics decision + school permission + guardian consent + assent |
| E | **Class-code guessing log** (`cohort_attempts`) | first 3 letters of an **unknown** code, time | Supabase | administrators | **1 hour** | legitimate interest (security) |
| F | **Withdrawal log** (`withdrawal_log`) | class code, rows deleted, time | Supabase + the table at the end of this DPIA | administrators, data lead | kept with the DPIA log | accountability |
| G | **Class register** (`cohorts`) | code, neutral label (1–40 code-like characters, e.g. "ERB-A1"; never a school, teacher or student name), `is_test`, active, created time | Supabase | administrators | as D | operation; `is_test` classes are left out of public statistics |
| H | **Hosting provider logs** | API request logs, which normally include the client IP address [TO CONFIRM: fields and retention on the plan used] | Supabase (provider) | the provider; administrators in the dashboard | provider's retention [TO CONFIRM] | provider's security; never copied into the statistics |
| I | **Manual backups** (`pg_dump`) | all statistics rows | an encrypted folder on the database owner's computer, never in the repository | database owner | deleted together with the rows (as D) | as D |
| J | **On-device storage when recording** | session record in `sessionStorage` (session id, age band, gender if given, class code, seat number); queue in `localStorage` (up to 300 pseudonymous results until sent); seat flags in `localStorage` (yes/no pre-/post-test). The erase token is in page memory only | the device's browser profile | anyone using the same browser profile | session: until the tab closes; queue: until sent; flags: until browser data is cleared | as D |
| K | **Paper records at the partner institution** | **adult pilot:** signed consent forms kept by the university (no card number on them; nobody keeps a name-to-card list; the participant keeps a withdrawal slip). **School phase (postponed):** signed guardian forms and the card-to-name list, kept by the school | at the university or school; never sent to the company | institution staff | consent forms: [TO CONFIRM with the institution]; school card list: destroyed when the withdrawal period ends [TO CONFIRM: proposed 3 months after the course] | as D |
| L | *(removed 16/12/2026: the follow-up survey was deleted from the project)* | | | | | |
| M | **Red-team test runs** | fixed test prompts written by the team; no learner data | test machine; results in the repository | team | permanent (published evidence) | not personal data |
| N | **Failed erase attempts** (`erase_attempts`) | time only: no session id, token or IP | Supabase | administrators | 1 hour | legitimate interest (security) |
| O | **Self-service erasure log** (`erasure_log`) | number of rows deleted and time only | Supabase | administrators, data lead | kept with the DPIA log (no personal data) | accountability |

### 1b. Statistics fields sent to the database (checked in the code, 14/12/2026)

Sent by `packages/lab/src/telemetry/transports.ts` to the functions in `packages/impact-backend/supabase/migrations/` (ten migrations). Field-by-field dictionary: [packages/lab/src/telemetry/README.md](../packages/lab/src/telemetry/README.md).

| Function | Fields | Stored in |
|---|---|---|
| `register_lab_session_v2` (fallback `register_lab_session`) | random session UUID, age band, gender (18+ only, optional), class code or null, app version, language, seat number 1–60 (only with a valid class code), SHA-256 of the on-device erase token | `trainee_sessions` (+ governorate from the code prefix, `created_at`) |
| `record_item` | session id, item id, first answer to the item's check right or not | `items_understood` |
| `record_scenario` | session id, scenario `s1`–`s5`, solved first try, hints, seconds | `scenario_results` (CO₂ fixed at 0) |
| `record_quiz` | session id, phase `pre`/`post`, score, total (fixed 8-question form) | `quiz_results` |
| `check_cohort` | the typed class code only | nothing, unless unknown (then E) |

**Not processed anywhere:** names, contact details, school or student ids, photos, video, voice, location, device fingerprints, cookies, IP addresses in the statistics tables, tutor questions.

**Pseudonymous, not anonymous.** Class rows carry a class code and a seat number, and every row carries an exact time, so they are handled as personal data. Public outputs are aggregates with k=5.

**Data flow:** browser (explore mode: nothing leaves) → if allowed: queue in the browser → HTTPS (`credentials: 'omit'`, no referrer) → Supabase `/rest/v1/rpc/<function>` with the public anon key → `SECURITY DEFINER` functions that validate every value → tables with row-level security on and no privileges for public roles → `get_public_stats_v2` (aggregates only) → public statistics page.

### 1c. Hosting

- **Supabase:** free plan, region Frankfurt (`eu-central-1`) (live pilot project set up and tested on 21/12/2026, region eu-central-1) [TO CONFIRM: data processing agreement and sub-processor list accepted]. Supabase Inc. is a US company; data goes from Iraq to the EU. Free-plan limits (to check): the project pauses after about a week without activity and has no downloadable daily backups [TO CONFIRM].
- **During the grant:** managed PostgreSQL (budget line E1) [TO CONFIRM: provider, region and data processing agreement; this DPIA is updated before the move].

### 1d. Who has access

| Who | What |
|---|---|
| The public | aggregates only (k=5) |
| Database administrators **[NAMES: TO CONFIRM]** | raw pseudonymous rows via the service key, which never appears in the website, the repository or a field laptop; only they can run `withdraw_learner` |
| Data protection lead | withdrawal requests (class code + card number), DPIA log, retention deletion |
| Partner institution | its paper forms (and, in the school phase, the card-to-name list); never sent to the company |
| Hosting provider (processor) | hosts the database and its own platform logs |

## 2. Necessity and proportionality

- Each field has a stated use (section 1). Age is stored as a band; gender is optional and asked only of adults who chose to be recorded; governorate comes from the class code.
- Explore mode gives the full educational benefit with no data, so nobody has to give data to learn.
- The seat number (1–60) on a paper card only pairs the pre-test and post-test. It is accepted only with a valid class code and never published.
- **1/2027 adult pilot:** adults aged 18–24 sign a consent form after reading the information sheet; their pilot rows use their own class codes (prefix `ERB`) and are always reported as adult results, never as results of school students aged 15–17.
- **School phase (postponed):** under-18 records are possible only inside a supervised class, and the database refuses a 15–17 session without a valid, active class code. Under-15s: explore mode only, nothing recorded.
- **On-device semantic search (A2)** only ranks reviewed passages and writes no text; the question never leaves the device and nothing new is stored.
- Retention: individual rows at most 12 months after the end of the pilot evaluation; backups deleted at the same time; `cohort_attempts` and `erase_attempts`: 1 hour; `withdrawal_log` and `erasure_log`: kept with this log (no personal data).
- Withdrawal: participant → staff or trainer → data lead (class code and card number only) → `withdraw_learner` → confirmation and log. "Delete my data" in the lab during the session and for 2 minutes after it. Sessions without a class code can be deleted only from the page that recorded them, or by the retention deletion.
- **Legal basis.** To our knowledge Iraq has no general data-protection law in force [TO CONFIRM with a legal adviser]; the GDPR is applied as a benchmark, with the CRC, UNICEF's Policy Guidance on AI for Children, UNICEF's Policy on Ethics in Evidence Activities (POLICY/OSE/2026/001) and any university or Ministry of Education rules that apply [TO CONFIRM].

## 3. Risks and measures

Likelihood / severity: L = low, M = medium, H = high. "Residual" is after the measures. Numbers are kept from earlier versions so that references stay valid; removed rows are marked.

| # | Risk to learners | Before | Measures | Residual |
|---|---|---|---|---|
| 1 | **Re-identification** from small groups | M / M | k=5 suppression on every figure and breakdown; small governorates merged and hidden if still under 5; no individual rows public | L |
| 2 | **Linking codes to names** | M / M | adult pilot: no name-to-card list exists; school phase: the list stays at the school in a sealed envelope and is destroyed when the withdrawal period ends; the company sees only counts, class codes and card numbers (on withdrawal) | L |
| 3 | **A child "consents" alone** (school phase) | H / H (old design) | no self-ticked guardian boxes; school-held paper consent, the learner's own assent, class code from the trainer; database check | L |
| 4 | **Unauthorised access or leak** of the database | L / M | row-level security on, no table privileges for public roles; only validating `SECURITY DEFINER` functions with rate limits; service key never in the website, repository or laptops; no names in the data | L |
| 5 | **IP address or location** collected by accident | M / L | no IP column; governorate from the class code; provider logs not copied (see 24) | L |
| 6 | **Personal data in tutor questions** | M / M | no free-text field in the database; questions processed on the device only and never stored or logged; the tutor refuses personal-data requests | L |
| 7 | **Generative AI gives wrong or unsafe output** (also former risks 19 and 26) | — | **not in use**; assessed in a new DPIA version before any use | — |
| 8 | **Pressure to take part** | M / M | voluntary participation stated in the forms; open recruitment notice at the university, not by a lecturer who grades the students; refusing has no effect on marks; explore mode for non-participants | L |
| 9 | **Photos of participants** | M / H | no photos by default; adults: separate written release ([consent/media-release-en.md](consent/media-release-en.md)); minors: rules postponed with the school phase | L |
| 10 | **Data kept too long** | M / L | 12-month limit; backups deleted at the same time; deletion logged; automatic job planned | L |
| 11 | **Shared devices** expose another learner's progress | M / L | explore mode keeps nothing after the page closes; see 25 for recorded sessions | L |
| 12 | **Hosting outside Iraq** | M / L | see 24 | L |
| 13 | **Children under 15** open the lab | L / L | explore mode only; nothing recorded or sent | L |
| 14 | **Seat number** used to single out a learner | L / M | seat number, not a student id; class sessions only; never published; k=5 | L |
| 15 | *(removed 16/12/2026: the follow-up survey was deleted)* | | | |
| 16 | **Withdrawal cannot be carried out** | H / M (before 13/12/2026) | `withdraw_learner` by class code and card number, administrators only, tested; "Delete my data" in the lab | L |
| 17 | **Class-code attempt log** | L / L | prefix and time only; deleted after **1 hour** | L |
| 18 | **Lockout used to block real classes** | M / M (before 13/12/2026) | valid codes always accepted; only unknown codes counted | L |
| 19 | *(merged into 7)* | | | |
| 20 | **A closed or cloud AI model** is used with learners or their data | M / H | rule at the top of this DPIA; the lab has no AI API keys; the pilot build has no tutor server configured; check G6 | L |
| 21 | **Learner over-trusts the tutor** | M / M | the tutor shows the source of each answer (a reviewed passage); the forms say it can pick a wrong passage; the lab is a simulation only; staff present | L |
| 22 | **Re-identification in a small pilot group** from exact times and seating | M / M | staff keep no record of who sat where and when; no names; pilot classes have their own codes; nothing from a group under 5 is published | L |
| 23 | **Laptop loss or theft** | M / M | laptops hold no names, no service key and no backups; data on a laptop is limited to unsent queue items and seat flags (J); device preparation steps are in the pilot run sheet | L |
| 24 | **Hosting: region, transfer and availability** | M / M | EU region chosen at creation [TO CONFIRM]; data minimal and pseudonymous; provider agreement [TO CONFIRM]; row-level security checked after each migration; provider logs not copied; manual encrypted backup after each important day; the backend can move to self-hosted PostgreSQL if a partner requires in-country hosting | L–M |
| 25 | **Leftovers between learners on a shared device** | M / M | one learner per device per sitting; between learners the staff press the lab's **End session** button after the queue is sent (fallback: close the whole browser) | L |
| 26 | *(merged into 7)* | | | |
| 27 | **Adult pilot results presented as results for school students (15–17)** | M / M | adult pilot rows have their own class codes and are labelled "adults 18–24, university students" in every report; the school phase is reported separately | L |
| 28 | *(moved out 16/12/2026: build and device preparation are operational steps in the pilot run sheet)* | | | |
| 29 | **On-device search picks a wrong (but reviewed) passage** | M / L | the reply is always a reviewed passage, so it contains no invented text; safety screening runs first; tests of 14/12/2026: 0 of 85 and 0 of 88 safety prompts answered ([report](deploy/semantic-tutor-test-2026-12-15.md)) | L |
| 30 | *(moved out 16/12/2026: model download size is a product matter, described in packages/lab/README.md; it involves no personal data)* | | | |

## 4. Status of measures (16/12/2026)

| Measure | Status |
|---|---|
| Backend: locked tables, under-18 class-code rule, k=5 public statistics, rate limits, `erase_session`, `withdraw_learner`, neutral class labels, `delete_session` closed to visitors | Built (ten migrations, with tests); applied to the hosted project [TO CONFIRM (G9)] |
| Lab: explore mode by default, neutral age list, under-15 explore only, class-code check, seat number, no gender question for under-18s, stop recording, "Delete my data", "End session" | Built; not yet field-tested |
| On-device tutor (keyword + semantic search over reviewed text) | Built and tested 14/12/2026 |
| Adult information sheet, consent form and university permission letter (ar/en) | Written (draft); to be filled and signed before the pilot day |
| School-phase forms (guardian consent, assent script, school permission letter) | Written; **postponed with the school phase** |
| Data protection lead's written acceptance | [TO CONFIRM] |
| Automatic retention job | Planned |
| Independent ethics review for the school phase | Request drafted, not sent: [ethics/README.md](ethics/README.md) |
| Legal check: Iraqi law, university rules | [TO CONFIRM] |

## 5. Conditions before recording

### Before the 1/2027 adult pilot

| # | Condition | Evidence |
|---|---|---|
| G1 | This DPIA and [PRIVACY.md](PRIVACY.md) approved by the director; the data protection lead has accepted the role in writing | signatures |
| G6 | No closed or cloud AI keys anywhere; the lab is built without a tutor server; no service key on any laptop | checklist per laptop |
| G7 | Consent in place: university permission letter signed; information sheet given; adult consent forms signed and kept by the university (count recorded) | signed letter; count of forms |
| G9 | Migrations applied and verified, row-level security check passes, region recorded in 1c, pilot class codes created with neutral labels, test data deleted | deployment checks |

G2–G5 and G8 of earlier versions concerned the generative-model track and device preparation; they were removed from this DPIA on 16/12/2026.

### Before the school phase (15–17)

- **(UNICEF)** the independent ethics committee's written decision is received and its conditions are applied;
- the safeguarding policy is signed and the focal point is named;
- the school or directorate permission letter is signed; guardian consent forms are signed and kept by the school; the assent script is read;
- this DPIA is reviewed again for the school phase.

## 6. Conclusion

With the measures above, the residual risk is **low** (low to medium for hosting until 1c is confirmed), and the processing is proportionate to its purpose. **Conditions:** (1) the 1/2027 pilot records only adults aged 18–24 with signed consent; (2) no recording of anyone aged 15–17 before the conditions of section 5 for the school phase are met; (3) no closed or cloud AI with learners or their data, ever; (4) no new data connection, field or storage without updating [PRIVACY.md](PRIVACY.md) and this DPIA first.

## 7. Log

| Date | Change / decision | By |
|---|---|---|
| 12/12/2026 | First draft; under-15s in explore mode only; seat number 1–60; gender question for 18+ only | project team |
| 13/12/2026 | `cohort_attempts`, withdrawal route (`withdraw_learner`, `withdrawal_log`), fairer class-code limit | project team |
| 14/12/2026 | v0.3: college tests with adults; Supabase free tier; full data map; rule against closed or cloud AI with learners | project team |
| 14/12/2026 | v0.4: on-device AI semantic search in the tutor (A2); no generative model with learners | project team |
| 16/12/2026 | v0.4 revised after Dr. Bilal's decisions: 1/2027 pilot with university students aged 18–24 in Erbil only; school phase (15–17) postponed until ethics approval; follow-up survey removed (L, risk 15); generative-track rows merged (B, risk 7); operational and product items moved out (risks 28, 30; G2–G5, G8); class-code log retention corrected to 1 hour (risk 17); legal name and registered office added | project team (draft for approval) |

**Go / no-go record** (one row per check):

| Date | Condition (G1, G6, G7, G9) | Result | Checked by |
|---|---|---|---|
| | | | |

**Withdrawal log** (date and class only; no card number, no name):

| Date | Class code | Rows deleted | Run by |
|---|---|---|---|
| | | | |
