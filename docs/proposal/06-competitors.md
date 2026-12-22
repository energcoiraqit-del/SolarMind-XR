# 06. Competitors and alternatives

**Status:** draft, 12/12/2026. Each claim has a source code (listed at the end). **"unverified"** means that we could not check the claim on 12/12/2026, for example because the vendor page did not say or could not be read. Unverified cells must be checked, or left as "unverified", before submission. We compare only what learners in Iraq would actually face. Vendor pages describe their own products, so read them as claims.

## 1. Matrix

| Product | Licence | Cost to learner | Arabic | Browser / low-end phone, no headset | Offline | Hybrid grid + generator + battery fault realism | Guided diagnosis / tutor | Open public data | Target age | Where they win |
|---|---|---|---|---|---|---|---|---|---|---|
| **SolarMind-XR (us, today)** | Open: MIT code, CC BY content [R1] | Free | Yes (فصحى). English interface built (12/2026). | Yes: phone or laptop browser; VR optional [R1] | **Yes, after the first visit** (offline cache; the tutor's search model, about 150 MB, is downloaded once only after the user or trainer chooses, then cached) | Five inverter-settings scenarios: battery discharge limit, PV power limit, bypass (generator/grid) overload, frequency and voltage protection, with trip timers [R1]. Simplified maths, **not** a full power-flow solver in the lab yet. | Guarded tutor that answers only with the lab's reviewed text, on the device and offline, using on-device AI semantic search (a small open model ranks reviewed passages by meaning; it never writes text). No generative model is used with learners: the local open generative model (Qwen2.5-1.5B) was no-go on 14/12/2026; a stronger one is only a gated research track for adults (Months 6–9) [R1] | Backend, lab telemetry and public statistics page built and tested; **not yet connected** to a live database [R1] | 15–24 | — |
| Interplay Learning | Proprietary [C1] | Paid; pricing not public [C1] | unverified | Vendor says "any device"; also VR [C1] | unverified | Lists a "Solar" category; PV/hybrid depth unverified [C1] | unverified | unverified | Workforce and trade education [C1] | Large catalogue of trade simulations; US industry adoption (unverified) |
| Transfr | Proprietary [C2] | Not stated on the home page [C2] | unverified | VR headset-based training (Trek, Train) [C2] | unverified | No solar course listed; "Electrical" sector listed [C2] | unverified | unverified | K-12, post-secondary, workforce [C2] | Polished VR, career exploration for schools |
| Festo Didactic / Lab-Volt | Proprietary (unverified; vendor site blocked) | Institutional purchase (unverified) | unverified | Physical trainers plus software (unverified) | Physical kits work offline (unverified) | Physical renewable-energy trainers (unverified) | Instructor-led (unverified) | No (unverified) | TVET / higher education (unverified) | Real hardware; real hand skills |
| Amatrol | Proprietary (unverified; vendor site could not be read) | Institutional purchase (unverified) | unverified | Physical trainers plus eLearning (unverified) | Physical kits (unverified) | Solar PV trainers (unverified) | Instructor-led plus eLearning (unverified) | No (unverified) | TVET (unverified) | Real hardware; established curricula |
| Labster | Proprietary [C5] | Institutional plans "start at $5,000" a year [C5] | unverified | unverified | unverified | No solar topic named; 300+ science simulations [C5] | Guided lab steps (unverified) | No (unverified) | Higher education / high school (unverified) | Breadth of science labs; LMS integration (unverified) |
| PVsyst | Proprietary (unverified; vendor page could not be read) | Paid licence (unverified) | unverified | Desktop software (unverified) | Desktop (unverified) | PV system design and yield, not fault training (unverified) | No | No | Professional designers | Industry-standard yield reports (unverified) |
| HOMER Pro | Proprietary [C6] | Paid; free trial [C6] | unverified | Not stated [C6] | unverified | Models hybrid microgrids with PV, batteries, diesel generators and grid for a whole year [C6]; economics and design, **not** hands-on fault practice | No | No | Professional designers | Detailed hybrid-system economics |
| NREL SAM | Open: BSD-3-Clause [C7] | Free [C7] | unverified | Desktop app for Windows, Mac, Linux [C7] | Yes (desktop) [C7] | Performance and finance modelling; not a training simulator [C7] | No | No | Professionals and researchers | Peer-reviewed models; open code (we reuse its ideas) |
| PhET | "All simulations are open source"; exact licence unverified [C8] | Free [C8] | Yes [C8] | Yes: HTML5 in the browser [C8] | Yes: downloadable and apps [C8] | General physics and circuits; hybrid solar faults unverified | Teacher-led | No (unverified) | School students [C8] | Strong pedagogy and research base; very wide reach |
| Iraqi TVET physical training kits | Not applicable | Free to enrolled students (unverified) | Yes (Arabic instruction; unverified) | Not applicable | Yes | **data needed** on what kits schools have | Teacher-led | No | 15–18 (vocational preparatory) | Real hands-on practice |
| Manufacturer / vendor courses | Proprietary (unverified) | Often free to installers (unverified) | Some (unverified) | Varies | Varies | Brand-specific settings (unverified) | Instructor-led | No | Installers (adults) | Exact product settings |
| YouTube / informal apprenticeship | Varies | Free / unpaid labour | Yes (unverified) | Yes (video) | No / Yes (on site) | Real systems, but mistakes happen on live equipment | Mentor-dependent | No | Any | Real-site experience; job networks |
| General-purpose AI chat assistants (no brand named; general description, not a vendor claim) | Mostly proprietary | Free tiers (paid plans exist) | Yes, including dialect; quality varies | Yes: browser or app | No: need internet | None: can explain hybrid systems in words, but no simulation and no hands-on lab | Generative chat: answers any question fluently, but its text is **not reviewed against a curriculum** and can give wrong values or unsafe steps with confidence | No | General public; **not designed or reviewed as safe for under-18s** in supervised training | Free, instant answers to any question; many learners already use them |

## 2. Our three defensible differentiators

1. **Free, open and Arabic-first on ordinary phones.** It is MIT/CC BY, so ministries and NGOs can adopt it without licence fees. It runs in a browser on a phone or laptop, and VR is optional. As far as we could verify, none of the proprietary products in the table offers this combination.
2. **Iraq's hybrid systems.** The scenarios cover the grid, a neighbourhood generator and batteries together: bypass overload, battery discharge limits, and frequency and voltage protection. The design tools (HOMER, SAM, PVsyst) model these systems for engineers, but they do not let a 16-year-old practise the mistakes safely.
3. **Safeguarded, public learning data.** Under-18s are recorded only in supervised cohorts, the app collects no personal data, and the aggregate statistics are public. The tutor's on-device semantic search passed a published red-team test (0 safety prompts answered, 14/12/2026); a generative model would be added only for adults and only after its own published red-team test.

## 3. Complementarity

SolarMind-XR runs **before** physical kits, not instead of them. A trainee who has seen in simulation why a wrong charge-current setting trips a generator is safer and faster on a real training board or site visit. Partner schools keep their physical kits, and we budget supervised field visits (line O4). We would welcome links from PhET-style resources and from vendor courses, as long as no brand appears inside the lab.

## 4. Where we are weaker

- No full electrical solver in the lab yet. The scenarios use simplified, test-backed maths. The older `packages/physics-engine` solver is not yet connected to the lab.
- No offline mode yet.
- No generative (chat) tutor for learners. The on-device tutor is AI semantic search plus keyword search over reviewed text, and always answers with a reviewed passage; a generative open model is only a gated research track for adults (no-go on 14/12/2026).
- No evidence of learning gains yet. Pilot 0 is one pilot day in Erbil ([TO CONFIRM: date], no later than 14/1/2027) and will show immediate same-day pre/post gain only.
- A small team compared with funded competitors.

## Sources (accessed 12/12/2026)

- **[R1]** This repository: `packages/lab/src/data/scenarios.ts`, `src/content/ar/*`, `src/tutor.ts`, `packages/impact-backend/`.
- **[C1]** Interplay Learning home page: https://www.interplaylearning.com/
- **[C2]** Transfr home page: https://transfrinc.com/
- **[C3]** Festo Didactic: https://www.festo.com/us/en/e/technical-education-id_3793/ (HTTP 403; not read)
- **[C4]** Amatrol: https://amatrol.com/ (TLS error; not read)
- **[C5]** Labster home page: https://www.labster.com/
- **[C6]** HOMER Pro product page: https://homerenergy.com/products/pro/index.html
- **[C7]** NREL SAM repository: https://github.com/NREL/SAM
- **[C8]** PhET "About": https://phet.colorado.edu/en/about. The licensing page (https://phet.colorado.edu/en/licensing) did not state the licence in the text we could read.
- PVsyst: https://www.pvsyst.com/ (page content not readable by our tool; all PVsyst cells are unverified)
