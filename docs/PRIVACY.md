# Data Protection Policy (Privacy Policy) · سياسة حماية البيانات (الخصوصية)

| | |
|---|---|
| Organisation | **TAQAT ALIRAQ ALMUTAJADEDA COMPANY FOR TRADING AND MAINTENANCE OF AIR CONDITIONING AND ELECTRICAL SYSTEMS LTD** (trading as Renewable Energy Power of Iraq) |
| Registered office | Iraq – Baghdad – Al-Mansour – Al-Ruwad Street – Khalid Building – next to Mshmsha Refreshments. Branches: Erbil, Baghdad, Fallujah |
| Covers | The SolarMind-XR training lab (`packages/lab`), its training statistics (`packages/impact-backend`) and the paper records of its pilots |
| Version | 2.0, draft, 16/12/2026 (replaces version 1.x of 14/12/2026) |
| Approved by (director) | Dr. Bilal M. Eid, signature **..........**, date **[ / / ]** |
| Data protection lead | the IT lead [name withheld until written consent] **[TO CONFIRM: written acceptance of the role]** |
| Next review | Every 12 months, before the school phase starts, and whenever recording, hosting or the tutor changes |
| Arabic text | [PRIVACY.ar.md](PRIVACY.ar.md) (this English text is the reference) |

**Why this policy exists.** UNICEF's General Terms and Conditions (clauses 5.6 and 5.7) require a supplier to have a data protection policy that meets recognised standards and the applicable law, and to keep security and privacy measures in place. This is that policy. Rules marked **(UNICEF)** implement a UNICEF condition and are mandatory. The other rules are the **minimum** measures the company uses to meet those conditions. How the lab and its tutor work is described in the project documents ([packages/lab/README.md](../packages/lab/README.md), [ACCESSIBILITY.md](ACCESSIBILITY.md)), not here.

The earlier `webxr-client` package is legacy; its consent screen and data are described in the git history of this file.

---

## 1. Roles

- **Controller:** the company named above. The director is accountable for this policy.
- **Data protection lead:** handles withdrawal and deletion requests, keeps the DPIA log, carries out retention deletion, and is the contact for privacy questions.
- **Processor:** the database hosting provider (section 6). No other processor receives learner data.
- **Partner institution** (the university in the 1/2027 pilot; a school in the later school phase): keeps the signed paper consent forms. The forms never reach the company; the company receives only counts.
- **Everyone who handles project data** (staff, contractors, volunteers) follows this policy. **(UNICEF, for UNICEF-funded activities)** Anyone who collects primary data from participants completes basic research-ethics training (a UNICEF Agora course or equivalent) **[TO CONFIRM: course and link]**; this is recommended before the 1/2027 pilot as well.

## 2. Whose data, and when anything is recorded

**Explore mode is the default.** Everything in the lab works and nothing is recorded or sent. Only the interface language (`solarmind.lang`) and, if the learner chooses to download it, the tutor's model files (program files, not personal data) are kept in the browser.

| Who | Recording allowed |
|---|---|
| **1/2027 pilot (3/1–14/1/2027, Erbil): university students aged 18–24 only** | Only after the student has read the information sheet and signed the adult consent form, which the university keeps **(UNICEF: documented consent of every participant)**. The student then enters the class code and card number given by the staff. Forms: [consent/](consent/). |
| **Other adults (18+)** outside a class | Only if they opt in on the welcome screen. Saying no changes nothing in the training. |
| **Ages 15–17 (school phase, postponed)** | Not in the 1/2027 pilot. In the later school phase, only inside a supervised class and only after: **(UNICEF)** the written decision of an independent ethics committee; school or directorate permission; **(UNICEF)** a guardian's signed paper consent kept by the school **and** the learner's own assent; then a class code from the trainer. The database refuses a 15–17 session without a valid, active class code. |
| **Under 15** | **Never recorded.** Explore mode only: no class code, no consent screen, no gender question. |

The age question is a neutral drop-down list and age is stored as a band. Gender is optional and is asked only of people aged 18 or over who chose to be recorded; it is never asked of anyone under 18.

## 3. Data minimisation: what is recorded (only when allowed)

The lab sends a **closed list of fields**; nothing else leaves the device. Full data dictionary: [packages/lab/src/telemetry/README.md](../packages/lab/src/telemetry/README.md).

| Data | Why |
|---|---|
| Random session id made in the browser | Groups one learner's results without knowing who they are |
| Age band (`15-17`, `18-24`, `25+`) | Reports age groups separately; exact age not stored |
| Gender (optional, 18+ only) | Measures participation of young women |
| Class code and card number 1–60 (class sessions only) | Verifies the class; pairs the same learner's pre-test and post-test |
| Governorate | Taken on the server from the class code, never from the device, GPS or IP address |
| Items understood, scenario results, quiz scores (pre/post) | Measures learning |
| Language, app version, time of each record | Tells which content version was used; orders the records |
| Erase fingerprint (SHA-256 of an on-device token) | Lets only the device that recorded a session delete it |

**Never recorded:** names, contact details, school or student numbers, identity documents, free text of any kind, questions typed or spoken to the tutor, voice, photos, video, location, IP addresses, device fingerprints, cookies or advertising trackers.

Records with a class code and card number are **pseudonymous, not anonymous**, and are handled as personal data.

## 4. Purpose limitation

The data is used only to measure learning and reach of the training and to improve the lab. It is never used for marketing, never sold, and never used to judge an individual learner. Pilot results are reported as they are, even if negative; results from the adult university pilot are always labelled as adult (18–24) results and are never presented as results of school students aged 15–17.

## 5. Public reporting (UNICEF EOI: real-time, measurable public data)

- Only aggregates are public (totals, percentages, averages) through `get_public_stats_v2`. Nobody can read an individual record through the website or the public API.
- Any figure or group with **fewer than 5** contributors is hidden.
- The headline figure is **verified trainees** (sessions with a valid class code); sessions without a code are not counted as reach.
- CO₂ avoided is always 0 for training exercises.
- Until the database is connected, the public page shows clearly marked **fake demo numbers** under a red banner.

## 6. Security

**Mandatory minimum:**

- **Secrets:** the database service key and any other secret are never placed in the website, the repository or a field laptop.
- **Locked tables:** row-level security is on, with no table access for public roles; writes go only through database functions that check every value.

**Measures in place (built):** rate limits on every write and on class-code guesses; neutral class labels (never a school, teacher or student name); deletion by session id alone is closed to visitors; access to raw rows only for named database administrators **[NAMES: TO CONFIRM]**; manual backups encrypted on the database owner's computer, never in the repository, deleted with the records; security headers on the website. Security problems are reported as described in [SECURITY.md](../SECURITY.md).

**Hosting:** PostgreSQL on Supabase, EU region (Frankfurt) before the grant **[TO CONFIRM: region and the provider's data processing agreement]**; during the grant a managed PostgreSQL (budget line E1) **[TO CONFIRM: provider and region]**. The data travels from Iraq to the EU; it is minimal and contains no names. The provider may keep IP addresses in short-lived technical logs; these are never copied into the statistics.

**On the device (only when recording):** the session id is kept in the tab's session storage; results waiting to be sent (at most 300, pseudonymous) and yes/no pre-/post-test flags are kept in the browser's local storage until sent. Nothing else.

## 7. Retention, deletion and withdrawal

**Retention:**

- Individual records are deleted **no later than 12 months after the end of the pilot evaluation**; only aggregates without personal data remain. A shorter period may be set for a given pilot in its information sheet. Until an automatic job exists, the data lead deletes them and records it in the DPIA log.
- Temporary security logs (failed class-code and erase attempts) are kept **1 hour**.
- Backups are deleted together with the records they contain.
- **(UNICEF, to clarify)** UNICEF's General Terms (clause 5.5) make data collected under a UNICEF contract UNICEF's property. Before signing, the company will ask how this affects the deletion and publication promises above **[TO CONFIRM at the RFP stage]**. If the agreement requires otherwise, the agreement applies and participants are told before their data is collected.

**Withdrawal and deletion (any time, without giving a reason):**

- **Stop recording:** from the badge in the top bar at any moment; the lab carries on in explore mode.
- **Delete my data:** a button available during the session and for **2 minutes** after it ends, on the same page. It deletes the session and all its results. Deletion by session id alone is not possible.
- **Later withdrawal (class sessions):** the participant gives only the **class code and card number** (never a name) to the staff or the trainer, who passes them to the data lead. The data lead runs `withdraw_learner`, which deletes every record of that card in that class, confirms to the staff, and records the date and class (no card number, no name) in the DPIA log.
  - **Adult pilot:** the participant keeps a withdrawal slip with the class code and card number. Nobody keeps a list linking names to card numbers, so a lost slip means the record cannot be found.
  - **School phase (postponed):** the list linking card numbers to names stays at the school in a sealed envelope, never reaches the company, and is destroyed when the withdrawal period ends **[TO CONFIRM: proposed 3 months after the course]**.
- Totals already published before a request cannot be changed; later totals are recalculated without the withdrawn records.
- Sessions recorded without a class code carry no card number; they can be deleted only with the "Delete my data" button on the page that recorded them, or by the retention deletion.

## 8. Artificial intelligence and learner data (UNICEF EOI: open-source solution)

- **No closed or cloud AI** (for example Claude or ChatGPT) is used with learners or with learner data, even for testing. Staff may use such tools only for development work that contains no learner data. The website contains no AI API keys.
- **Questions stay on the device.** Questions typed to the tutor are processed on the device to find a reviewed lesson passage; they are never sent, stored or logged.
- Any new AI processing of learner data needs a new version of this policy and of the DPIA first (section 10).

## 9. Data breaches

Anyone who suspects a breach or loss of project data tells the data lead at once. The data lead contains it, records it in the DPIA log, and informs the director. **(UNICEF)** A confirmed breach involving participants' data is reported to UNICEF as the agreement requires **[TO CONFIRM: period in the UNICEF agreement]**, and to the partner institution. If the breach concerns a child, the safeguarding focal point is also informed ([CHILD-SAFEGUARDING.md](CHILD-SAFEGUARDING.md)).

## 10. Legal basis, standards and changes

- To our knowledge Iraq has no general data-protection law in force **[TO CONFIRM with a legal adviser]**. We apply the GDPR's principles as a benchmark, the UN Convention on the Rights of the Child, UNICEF's Policy Guidance on AI for Children, UNICEF's Policy on Ethics in Evidence Activities (POLICY/OSE/2026/001), and any university or Ministry of Education rules that apply to the partner institution **[TO CONFIRM]**.
- **(UNICEF)** The DPIA ([DPIA.md](DPIA.md)) is approved by the director and reviewed whenever recording, hosting or the tutor changes. **No new data connection, field or storage is added without first updating this policy and the DPIA.**

## 11. Contact

- Privacy questions and withdrawal: the data protection lead, **the IT lead [name withheld until written consent] [TO CONFIRM]**, through **[CONTACT CHANNEL: TO FILL]**. Do not post personal data in the public issue tracker.
- Safeguarding concerns: the channels in [CHILD-SAFEGUARDING.md](CHILD-SAFEGUARDING.md).
