# Content Policy: inappropriate and illegal content

**SolarMind-XR**, TAQAT ALIRAQ ALMUTAJADEDA COMPANY FOR TRADING AND MAINTENANCE OF AIR CONDITIONING AND ELECTRICAL SYSTEMS LTD (trading as Renewable Energy Power of Iraq), Iraq – Baghdad – Al-Mansour – Al-Ruwad Street – Khalid Building – next to Mshmsha Refreshments

| | |
|---|---|
| Version | 0.2 (draft, not yet approved) |
| Drafted | 14/12/2026; revised 16/12/2026 |
| Status of the rules | A **UNICEF recommendation**, not a UNICEF condition: the rules below are what the company proposes to adopt. This policy was written after the papers were sent to Dr. Bilal M. Eid, so it needs his explicit review before approval. |
| Approved by (director) | **[ ]**, signature **[ ]**, date **[ / / ]** |
| Owner | Safeguarding and PSEA focal point, with the content reviewer (see section 8) |
| Next review | 12 months after approval, or after any incident (section 8) |
| Arabic translation | [CONTENT-POLICY.ar.md](CONTENT-POLICY.ar.md) (this English text is the reference) |

This policy answers indicator 9B of the Digital Public Goods Standard (see [DPG-STANDARD.md](DPG-STANDARD.md)). It works together with the [Child Safeguarding and PSEA Policy](CHILD-SAFEGUARDING.md), the [Privacy Policy](PRIVACY.md) and the [DPIA](DPIA.md). If this policy and the safeguarding policy differ on how a concern about a child is handled, the safeguarding policy applies.

## 1. Scope

This policy covers all content in the SolarMind-XR training lab (`packages/lab`) and its optional tutor gateway (`packages/tutor-gateway`): lesson text, item cards, scenarios, explainers, wall signs, images, textures, 3D models, audio, the tutor's replies, and the public statistics page.

## 2. Definitions

**Inappropriate content** is any content that is not suitable for learners aged 15–24 (and visitors under 15 in explore mode) in a technical training lab, including:
- sexual or sexualised content of any kind;
- violent, cruel or frightening content beyond what is needed to teach electrical safety;
- hate speech, harassment, or content that demeans anyone because of sex, ethnicity, religion, disability or any other status;
- encouragement of self-harm, suicide, or dangerous behaviour;
- unsafe electrical instructions: steps that would lead a learner to touch, open, bypass or adjust a real live system without a qualified supervisor;
- personal data about any person (names, phone numbers, addresses, photos of identifiable people without written consent);
- advertising, brand promotion, political or religious campaigning;
- content that is false or misleading about technical facts or safety.

**Illegal content** is any content whose creation, possession or distribution is against the law in Iraq or in the country where the content is hosted or used, including:
- **child sexual abuse material (CSAM)**: any image, video, audio, text, drawing or computer-generated material that depicts or describes a child (anyone under 18) in sexual activity or in a sexualised way. It is illegal in every case, whatever its source, and is never acceptable in any form;
- material that incites violence or terrorism;
- material that infringes copyright or licence terms;
- personal data processed without a lawful basis.

## 3. What the lab does not have

- **No user-generated public content.** Learners cannot upload, post or publish anything. There is no user-to-user chat, no profiles, no comments and no shared spaces. No learner can see anything another learner wrote.
- **No stored typed questions.** A question typed to the tutor is screened and answered on the device and is **never stored or logged**, neither in the lab nor in the optional gateway. The pseudonymous statistics record events (for example "item opened"), never free text. See [PRIVACY.md](PRIVACY.md).
- **Answers only from reviewed text.** The tutor shows only passages that the project wrote and reviewed; no model-written answer reaches a learner. How the tutor finds the passages is described in [packages/lab/README.md](../packages/lab/README.md). Any change to this needs a review of this policy first (section 8).

So the content that could cause harm is content **the project itself** publishes. Sections 4 and 5 describe how it is checked; section 6 describes what happens if something harmful is found anyway.

## 4. Review before release

Nothing enters the lab without review. Before each release:

1. **Lesson text** (Arabic and English, in `packages/lab/src/content/`) is written by the team and checked by the content reviewer named in [GOVERNANCE.md](../GOVERNANCE.md) **[NAME: TO FILL]** (recommended: a qualified electrical engineer), for technical accuracy, safety wording, age-appropriate language, and the absence of personal data, brand names and model numbers. Numbers are checked against their cited sources.
2. **Images, textures, 3D models and audio** are checked for the points in section 2. Brand names, logos and model numbers are removed. Photos of identifiable people are used only with their written consent; no photo of an identifiable child is used.
3. **Licences** are checked for every third-party file: only open licences (CC0, CC BY, or an OSI-approved software licence) are accepted; each file's source and licence is recorded in [packages/lab/ASSET-CREDITS.md](../packages/lab/ASSET-CREDITS.md) and [NOTICE.md](../NOTICE.md); `npm run check:licenses` checks software dependencies in CI.
4. **The tutor's knowledge base** is built only from the reviewed lesson passages above; it can be exported as JSON with `npm run kb -- <file>` (`packages/tutor-gateway`) for inspection.

Changes go through pull requests and are approved by a maintainer ([CONTRIBUTING.md](../CONTRIBUTING.md), [GOVERNANCE.md](../GOVERNANCE.md)). A change to safety wording or to the tutor's guard needs the content reviewer's approval as well.

## 5. How the tutor screens questions and replies

- **Input screening (on the device).** Every typed question is checked before any search by the guard in [packages/lab/src/tutor/guard.ts](../packages/lab/src/tutor/guard.ts), using patterns in both languages (`packages/lab/src/content/<lang>/tutor.ts`). It detects emergencies, self-harm, disclosures of abuse, requests for unsafe electrical work, personal data, attempts to change the tutor's rules, and off-topic questions. Instead of an answer, the learner sees a fixed message: for example, an emergency or self-harm message points to a trusted adult and to the reporting channel in [CHILD-SAFEGUARDING.md, section 7](CHILD-SAFEGUARDING.md#7-reporting). The tutor does not counsel.
- **Answers only from reviewed text.** The tutor (keyword and on-device semantic search) returns only passages from the reviewed knowledge base and refuses when no passage matches clearly. The semantic step runs only after the input screening; a question with a danger or distress word keeps the keyword result, so the model cannot turn a refused or safety question into a lesson answer.
- **Testing.** The tutor's screening is tested with a fixed red-team set of prompts (`packages/tutor-gateway/redteam/`). The optional model gateway (`packages/tutor-gateway`) is not used with learners; if it is ever enabled, this policy is reviewed first (section 8).

## 6. Reports: receiving, escalating and removing

**Who can report:** anyone (learners, guardians, trainers, school staff, partners, members of the public, reviewers).

**How to report content:** to the contact in section 9, to the trainer, or through any reporting channel in [CHILD-SAFEGUARDING.md, section 7](CHILD-SAFEGUARDING.md#7-reporting), including the anonymous channel. Security issues follow [SECURITY.md](../SECURITY.md).

**Steps:**

| Step | Who | Deadline |
|---|---|---|
| Acknowledge the report (if a contact was given) | Owner (section 8) | within 2 working days |
| Assess against section 2 | Owner, with the content reviewer for technical content | within 5 working days |
| **Concern about a child** (abuse disclosure, harm, or any sign that a child is at risk) | Handled **only** under [CHILD-SAFEGUARDING.md, section 7](CHILD-SAFEGUARDING.md#7-reporting): focal point, safety plan, report to UNICEF | immediately, within 24 hours |
| Remove or correct confirmed inappropriate content | Maintainer, on the owner's decision | next release, and within 7 days for safety content |
| Record the case and the fix in the content log (no personal data) | Owner | when closed |

**Child sexual abuse material: special rule.** If anyone suspects that CSAM is present in or linked from the project's repository, website or any project channel:
- do **not** open it again, copy, download, screenshot, store, forward or share it, not even to report it or as evidence;
- tell the safeguarding focal point immediately; the focal point reports it **at once** to the competent national authority in Iraq **[TO CONFIRM: authority and contact]** and through the UNICEF reporting route **[TO CONFIRM: UNICEF Iraq focal route]**, giving only the location (for example the address or file path), and follows the authority's instructions;
- the material is removed from the project's systems only in the way the authority directs, so that evidence is preserved for them and not by the project;
- the case is also handled as a safeguarding concern under [CHILD-SAFEGUARDING.md](CHILD-SAFEGUARDING.md).

**Removal.** Confirmed content is removed from the lab and the repository in the next release (or at once for illegal content, as directed). Because the lab is open source, the change is visible in the repository history; where the law requires, the owner asks the hosting provider to purge the content from history and caches.

## 7. Detection

- Review before release (section 4) is the main control, because all content is published by the project.
- The tutor's input and output screening (section 5) catches harmful questions and blocks harmful replies.
- CI is set to run the licence check and the tutor and gateway tests (including the guard tests) on every change ([.github/workflows/ci.yml](../.github/workflows/ci.yml)).
- Reports from users and partners (section 6).

## 8. Owner and review cycle

- **Owner:** the safeguarding and PSEA focal point named in [CHILD-SAFEGUARDING.md, section 6](CHILD-SAFEGUARDING.md#6-focal-points), working with the content reviewer for technical content. The director is accountable and approves the policy.
- **Review:** every 12 months, after any incident, before any generative AI model (or any change of the on-device search model) is enabled for learners, and before any feature that lets users create or share content. Such a feature is not allowed until this policy is updated with moderation steps for it.

## 9. Contact

Content reports: **[EMAIL / PHONE: TO FILL]**. Child-safeguarding concerns: the channels in [CHILD-SAFEGUARDING.md, section 7](CHILD-SAFEGUARDING.md#7-reporting).
