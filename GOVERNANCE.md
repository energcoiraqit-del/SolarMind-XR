# Governance

> Arabic translation for staff and partners: [GOVERNANCE.ar.md](GOVERNANCE.ar.md) (the English text remains the reference).

## Ownership

SolarMind-XR is developed and copyrighted by **TAQAT ALIRAQ ALMUTAJADEDA COMPANY FOR TRADING AND MAINTENANCE OF AIR CONDITIONING AND ELECTRICAL SYSTEMS LTD**, trading as Renewable Energy Power of Iraq (طاقة العراق المتجددة, "Energco"), a private company registered in Iraq (registered office: Iraq – Baghdad – Al-Mansour – Al-Ruwad Street – Khalid Building – next to Mshmsha Refreshments). The code is released under the MIT licence and the educational content under CC BY 4.0, so anyone may use, adapt and redistribute them. The company name and logo are trademarks and are not covered by these licences.

## Roles

| Role | Who | Responsibilities |
|---|---|---|
| Director and principal supervisor | **Dr. Bilal M. Eid** | Approves scientific and technical content; signs the policies, the contract, the reports to UNICEF and the financial documents |
| Project lead (project and technical lead) | **the project lead [name withheld until written consent]** | Roadmap, releases, day-to-day decisions, UNICEF reporting (drafts for the director's signature) |
| Maintainers | **[NAMES: TO FILL]** | Review and merge pull requests, triage issues, keep CI green |
| Content reviewer (qualified electrical engineer) | **[NAME: TO FILL]** | Approves engineering content in lessons, scenarios and explainers |
| Safeguarding and PSEA focal point | **[name withheld until written consent]** [TO CONFIRM: written consent and background check] | See [docs/CHILD-SAFEGUARDING.md](docs/CHILD-SAFEGUARDING.md); must approve changes affecting minors, consent or the tutor. **No deputy at this stage (decision of 14/12/2026):** a concern about the focal point herself goes directly to UNICEF ([UNICEF Iraq reporting contact: TO CONFIRM], see CHILD-SAFEGUARDING section 6) |
| Integrity focal point (anti-fraud) | **the IT lead [name withheld until written consent]** | Receives fraud and conflict-of-interest reports under [docs/ANTI-FRAUD.md](docs/ANTI-FRAUD.md) |
| Data protection lead | **the IT lead [name withheld until written consent]** [TO CONFIRM] | Owns [docs/PRIVACY.md](docs/PRIVACY.md) and [docs/DPIA.md](docs/DPIA.md); must approve any change to data collection |
| Contributors | anyone | See [CONTRIBUTING.md](CONTRIBUTING.md) |

Two signatures are recommended for large payments.

## How decisions are made

- **Everyday changes:** one maintainer's approval on a pull request.
- **Changes to data collection, consent, safeguarding or the AI tutor:** a maintainer plus the data protection lead or the safeguarding focal point.
- **Licence, dependency-policy or governance changes:** the project lead, after an issue is open for at least 7 days for comments.
- Disagreements are discussed in the issue; the project lead decides if consensus is not reached, and records the reason.
- Major decisions are recorded with their date in the relevant issue or document.

## Fixed rules

These cannot be overridden by a single decision:
1. Everything shipped is open source (OSI licences for code, CC BY / CC0 for content and assets, OFL for fonts): a UNICEF Venture Fund condition.
2. No third-party proprietary or cloud AI services: a UNICEF Venture Fund condition. No secrets in the website.
3. Explore mode records nothing; children under 15 may use explore mode only and are never recorded; nothing about anyone under 18 is recorded before the independent ethics approval (see [docs/CHILD-SAFEGUARDING.md](docs/CHILD-SAFEGUARDING.md) section 11).
4. Commercial neutrality (next section).

## Conflict of interest

The company sells solar products and services. To keep the lab a neutral public good (commercial neutrality; this rule requires the director's full acceptance before signing):
- no manufacturer brand in the lab, and the company's name only on the About screen;
- trainee data is never used for marketing;
- staff and maintainers declare conflicts under the company's [conflict-of-interest policy](docs/CONFLICT-OF-INTEREST.md) (draft, to be signed by the director).

## Fraud and misuse of funds

Fraud, corruption, misuse of grant funds and falsified results (including invented or altered training statistics) are handled under the company's [anti-fraud policy](docs/ANTI-FRAUD.md) (draft, to be signed by the director). Concerns can be reported without giving a name.

## Continuity

The open licences let anyone continue the project.
