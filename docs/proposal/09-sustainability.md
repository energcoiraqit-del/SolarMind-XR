# 09. Sustainability: how a for-profit company keeps a free Digital Public Good alive

**Status:** draft, 12/12/2026; revised 13/12/2026 (round 7: hosting costs from our own guide); revised 14/12/2026 (sustainability set-up in Phase 1, the paid professional track (tier 3) placed outside the grant, ambassadors after the grant); revised 16/12/2026 (internal governance commitments added by our team (advisory group, 30-day notice, continuity pledge, governance charter, buyer and paying-client targets) removed by Dr. Bilal's decision). **No revenue figures are claimed.** All prices and volumes are placeholders until we validate them with real buyers.

## 1. The principle

The open product (code, content, tutor and public data) stays **free, complete and open permanently**. The company earns money from **services around the product**, never from locking features away. This matches how UNICEF Venture Fund investments work: the "equity" UNICEF takes is the open-source release.

## 2. What it costs to keep the DPG running after the grant

| Item | Basis | Annual cost (US$) |
|---|---|---:|
| Static hosting of the lab | GitHub Pages or equivalent | 0 |
| Statistics database | Managed PostgreSQL, small plan (budget line E1 rate) | about 600 |
| Tutor inference server (optional research track; not a learner feature) | CPU server at the former budget line A1 rate (60 a month; A1 was removed from the grant budget on 14/12/2026 and its 660 moved to contingency; our hosting guide estimates 40–50). The learners' tutor (AI semantic search over reviewed text) runs on the device and no generative model is used with learners, so the lab does not need it; the optional Months 6–9 re-test server (line A5, 250 a month) is not part of the floor | about 720 |
| Domain and miscellaneous | Line D3 rate | about 500 |
| Maintenance (security updates, content fixes) | [X]% of a developer | [TO ESTIMATE] |
| **Floor without maintenance staff** | | **about 1,820** |

If there is no funding, the lab still works. Retrieval runs on the device, the lab is static, and the statistics page shows "not connected". The **minimum viable running cost is close to zero**. Only the optional research-track server and the live statistics cost money.

## 3. Revenue sources: paid services, ring-fenced from the open product

| Service | Buyer | What is sold | What stays free and open |
|---|---|---|---|
| **Professional track (tier 3)** | Working engineers and technicians, employers | Paid courses on real equipment and a proctored assessment, run by qualified engineers; indicative price: method in "Indicative tier-3 price range" below, figures [TO CONFIRM by the director] | All lab content and practice; anyone, including professionals, can use the open lab free of charge |
| Installer assessment and certificate | Adult installers (18+), employers | A proctored practical assessment on real equipment, run by qualified engineers, with a certificate | All lab content and practice; the certificate is optional |
| Training delivery for NGOs and ministries | NGOs, TVET directorates, donor programmes | Trainer-of-trainers courses, cohort management, M&E reporting | The lab, the trainer guide and the test bank |
| Content customisation | NGOs, utilities, ministries | New scenarios for their context (for example, solar water pumping for agriculture or school systems) | **Every funded scenario is released under CC BY in the public repo.** The customer pays for the work, not for exclusivity. |
| Hosting and support agreements | Institutions that want an uptime commitment | A hosted instance, support response times, custom dashboards | Anyone can self-host the same code |

**Languages.** The lab is Arabic and English only: the English interface was built from the Arabic content (12/2026), and a parity test keeps both languages in step. No other language version is planned.

**Prices and volumes:** [TO ESTIMATE after talking to potential buyers].

**Indicative tier-3 price range (method; drafted 14/12/2026; every figure is an ESTIMATE [TO CONFIRM by the director]).** The price of one paid professional course with its proctored assessment is set by **cost recovery**: the fee covers the cost of running one cohort, divided among its learners. No margin is assumed here; any margin is a later decision of the director.

> **Price per learner = (trainer time + assessment time + certificates + venue + equipment wear and consumables) ÷ learners per cohort**

| Input | How it is estimated | Value now |
|---|---|---|
| Trainer time | [NUMBER] qualified engineers × [HOURS per course] × [HOURLY RATE] | [blank: no engineer or trainer rate exists in [05-team.md](05-team.md); the grant planning rates in 04-budget.md (internal, not published) section 2 are for grant roles and are not used] |
| Assessment time | [ASSESSOR HOURS per cohort] × [HOURLY RATE] | [blank: TO CONFIRM] |
| Certificates | [LEARNERS] × [UNIT COST of one printed, numbered certificate] | [blank: grant line O7 is one printing lot (800) with no unit cost per certificate, and grant printing is never used for tier 3] |
| Venue | [DAYS] × [DAILY RATE], or the company's own training room valued at the same daily rate | [blank: no venue rate in the repo] |
| Equipment wear and consumables | Company-owned real equipment only (cables, connectors, fuses, meter batteries) | [blank: TO CONFIRM]. Grant-funded items (O1, O2, O5, and any kits bought under Option B2) and the kits pledged as in-kind (04 section 3, K8) are **never** used for tier 3 |
| Learners per cohort | [MINIMUM]–[MAXIMUM] learners | [blank: TO CONFIRM] |

**Indicative range:** US$[LOW]–[HIGH] per learner [TO CONFIRM by the director], where LOW is the cost per learner at the largest cohort and HIGH is the cost per learner at the smallest cohort. The range is checked against what potential buyers say they would pay before any price is published. This range is **a sustainability planning figure, not a revenue claim and not a grant result**; tier-3 costs and income stay on the separate B2B ledger (rule 4 below).

### 3a. The professional track is outside the grant (UNICEF compliance)

The three audience tiers are set out in [03-target-groups.md](03-target-groups.md). Tier 3 (professional) is a **paid service of the company, not a grant activity**:
- It uses **no grant money, no grant-funded staff time and no ambassador time**. Staff who work on both keep time sheets, and B2B time is not charged to the grant (rule 4 below).
- **Ambassadors never mention or sell the paid track** during their grant sessions. Doing so would be a conflict of interest under [CONFLICT-OF-INTEREST.md](../CONFLICT-OF-INTEREST.md) ([07](07-workplan-12-months.md) section B7).
- Trainee data from the grant is **never** used to find customers for the paid track.
- The EOI presents tier 3 only as part of the sustainability model, never as a grant result.

**Young-engineers framing.** Marginalised or unemployed young engineers aged 18–24 are trained **free** inside the grant (tier 2). Engineers above 24 may use the open lab free of charge; only optional paid courses or certificates for them fall under tier 3. The link to children (off-grid solar for schools and clinics) is described, not claimed, in [02-theory-of-change.md](02-theory-of-change.md) Pathway B.

### 3b. Ambassadors after the grant

The ~50 grant-funded ambassadors are paid per session from the grant only during Months 4–9 ([07](07-workplan-12-months.md) section B3). After the grant:
- Partner centres keep running sessions with their own teachers, using the handed-over trainer and ambassador kit (WP 6.3).
- Ambassadors may continue as **volunteers** or be paid by an NGO or ministry programme that buys training delivery (section 3). Any such pay comes from that buyer, not from the open product, and the same vetting and safeguarding rules apply.
- Whether any ambassador continues is [TO CONFIRM]; no post-grant ambassador numbers are claimed.

## 4. Ring-fence rules (written into [`GOVERNANCE.md`](../../GOVERNANCE.md))

1. **No paywalled features.** Nothing in the open repo is ever removed, delayed or reserved for paying customers.
2. **No brands inside the lab.** No manufacturer or Energco brand, model number, logo or QR code appears. The company name and logo appear **only** on the "About" screen, which the user opens themselves.
3. **No data for sale or marketing.** The app collects no personal data. Aggregate data stays public and free. Trainee data is never used to market Energco products or services.
4. **Separate books.** B2B revenue and costs are kept on a separate ledger from the UNICEF grant. Grant staff time spent on B2B work is not charged to the grant.
5. **Neutral pathways.** Placement and apprenticeship lists include many employers, not only Energco.
6. **Same licences for paid work.** Customised content is published under CC BY, and code under MIT.

These commercial-neutrality limits require the director's full acceptance before signing [TO CONFIRM].

## 4a. Sustainability set-up in Phase 1 (Month 1)

The six-phase plan ([07](07-workplan-12-months.md)) puts the sustainability set-up in **Phase 1**, so the ring-fence works from the first day of the grant:

| Step | Owner (role) | Month |
|---|---|---|
| Open a separate B2B ledger and cost centre, apart from the grant ledger | Director | Month 1 |
| Time-sheet rule for staff who work on grant and B2B tasks | Director; Project lead | Month 1 |
| Launch the ring-fenced B2B offer | Director | Month 12 (Phase 6) |

## 5. Open-governance commitment

- **Licences are irrevocable:** code under MIT, content under CC BY 4.0, and any model in the research track is an Apache-2.0 open-weight model. Anyone can fork, host or translate the lab.
- **Public roadmap and issue tracker.** Decisions on the curriculum, the tutor guardrails and the data policy are discussed in public issues before they change.
- **DPG Registry.** We plan to apply by Month 6 at the latest (WP 6.6), and earlier if the registry accepts the application before the grant (the DPG Standard is a UNICEF recommendation).

## 6. Risks to this model (see [08-risk-register.md](08-risk-register.md), R14)

- Buyers in Iraq may have small budgets. In that case we would look to donor-funded NGO programmes and to regional markets, because the lab can be translated.
- B2B work could pull staff away from the open product. Time is tracked separately.
- **Mission drift:** reviewers may read the professional track as company workforce development. The rules in section 3a keep it out of the grant and out of the reach numbers.
