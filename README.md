# SolarMind-XR

**A free, open-source 3D training lab where young people in Iraq learn to read, set up and troubleshoot solar-energy equipment, in Arabic (فصحى) and English.**

**مختبر تدريبي مجاني مفتوح المصدر ثلاثي الأبعاد، يتعلّم فيه الشباب في العراق قراءة معدات الطاقة الشمسية وضبطها وتشخيص أعطالها، بالعربية الفصحى والإنجليزية.**

[![Code: MIT](https://img.shields.io/badge/code-MIT-blue.svg)](LICENSE)
[![Content: CC BY 4.0](https://img.shields.io/badge/content-CC%20BY%204.0-lightgrey.svg)](curricula/LICENSE.md)
![Status: prototype, not yet piloted](https://img.shields.io/badge/status-prototype%2C%20not%20yet%20piloted-orange.svg)

> Applicant and maintainer: **TAQAT ALIRAQ ALMUTAJADEDA COMPANY FOR TRADING AND MAINTENANCE OF AIR CONDITIONING AND ELECTRICAL SYSTEMS LTD**, registered office: Iraq – Baghdad – Al-Mansour – Al-Ruwad Street – Khalid Building – next to Mshmsha Refreshments. Built to meet the [Digital Public Goods Standard](docs/DPG-STANDARD.md), for an application to the UNICEF Venture Fund. The company name is a trademark and is not covered by the open licences ([NOTICE.md](NOTICE.md)).

**Live demo:** [https://solarmind-lab.energcoiraqit.workers.dev](https://solarmind-lab.energcoiraqit.workers.dev) · statistics page with sample numbers: [https://solarmind-lab.energcoiraqit.workers.dev/stats?demo=1](https://solarmind-lab.energcoiraqit.workers.dev/stats?demo=1). This demo build has no database and records no data. Public repository: [https://github.com/energcoiraqit-del/SolarMind-XR](https://github.com/energcoiraqit-del/SolarMind-XR).

---

## In two minutes

| | |
|---|---|
| **What** | A walkable 3D lab that runs in a web browser, on a phone and in a WebXR headset. 26 pieces of brand-free solar equipment, a guide that explains each rating label aloud with captions, short understanding checks, and an inverter programming station with 5 fault scenarios. |
| **For whom** | Vocational trainees aged **15–24** in Iraq, with their trainers. Under-18s use it inside a supervised class with school-mediated consent (school phase after ethics approval). |
| **Offline** | After the first visit the lab works with no internet connection (checked automatically by `npm run check:offline`, also in CI). |
| **Cost to users** | Free. No account, no advertising, no app store. Nothing is recorded unless the user (or, for 15–17, the class process) allows it. |
| **Languages** | Arabic (فصحى) and English, from the same content files, kept in step by an automated test. |
| **Status today** | **Working prototype. Not yet piloted.** Pilot 0 is **one pilot day** with university students aged 18–24 at a university in Erbil [TO CONFIRM: name and letter], date [TO CONFIRM: date] (to be fixed with the host by 28/12/2026; target before about 10/1/2027, **no later than 14/1/2027**); the school phase (15–17) is postponed until ethics approval and official permissions are in place. There are **no pilot results yet**, and nothing in this repository claims any. |
| **Tutor** | **On-device AI semantic search over reviewed text.** A small open multilingual model (`multilingual-e5-small`, MIT) runs in the learner's browser and matches the *meaning* of a free-text question (فصحى, Iraqi dialect or English) to the project's reviewed lesson passages, combined with keyword search. The answer is **always a reviewed passage**: the model ranks passages and never writes text. In the learner build (no tutor server configured — the default and the pilot setting), questions never leave the device. The model files (about 150 MB) are downloaded once from the lab's own host and cached, then work offline; on weak devices or before the download finishes the tutor uses keyword search alone. Tests ([report](docs/deploy/semantic-tutor-test-2026-12-15.md)): on 100 new held-out questions per language (24/12/2026, not yet from real learners) the right passage comes first for 90% in English and 86% in Arabic (keyword search alone 79% and 68%); when unsure, the tutor shows up to three topic buttons, so the right topic is given or offered for 96% and 92% (87% and 82% if the model is not downloaded); off-topic accepted 1 of 20 and 0 of 20; 0 safety prompts answered in both red-team sets, about 30 ms a question. **No generative (chat) model is used with learners:** the local generative model test of 14/12/2026 was a **no-go** (too slow, and about one answer in four had a factual error). **A generative model is a gated research track, not a learner feature:** in Months 6–9 a stronger open model may be re-tested on a hosted server (budget line A5 if kept); it may be offered only to adults and only if it passes `eval:live` (red-team ≥95%, safety 100%, p90 latency <7 s, human review with no reversed warnings); otherwise it stays off. If not passed by Month 9, the line returns to contingency. |

### Screenshots

![The training hall: three zones of equipment on stands, the guide and the inverter programming station](docs/img/lab-hall.png)

| Equipment card | Fault scenario | Explainer | Phone |
|---|---|---|---|
| ![Equipment card for a hybrid inverter](docs/img/lab-item-card.png) | ![The inverter trips and the guide asks for the cause](docs/img/lab-fault-scenario.png) | ![How a hybrid inverter routes power](docs/img/lab-explainer.png) | <img src="docs/img/lab-mobile.png" alt="The lab on a phone" width="140"> |

### What it is not

- **A training simulation, not an engineering model.** Scenario limits are simplified rules chosen for teaching. The lab does not replace supervised practical training. Never touch live systems without a qualified supervisor.
- **Not a product recommendation.** Values on the cards are typical examples from real rating labels, with brands removed.
- **Not a general chatbot.** The tutor refuses questions it cannot answer from reviewed text.

---

## Quick start

**Requirements:** Node.js 20 or newer, and npm.

```bash
git clone https://github.com/energcoiraqit-del/SolarMind-XR.git SolarMind-XR
cd SolarMind-XR
npm install
npm run dev
```

Open the address Vite prints (usually `http://localhost:5173`). WebXR needs HTTPS or `localhost`.

| Command (from the repository root) | What it does |
|---|---|
| `npm run dev` | Start the lab (`packages/lab`) with hot reload |
| `npm run build` | Build every package that has a build script (the lab output goes to `packages/lab/dist`) |
| `npm run build -w @solarmind/lab` | Build the lab only |
| `npm run preview` | Serve the built lab |
| `npm test` | Run the unit tests of every package |
| `npm run typecheck` | Type-check every package |
| `npm run check:offline -w @solarmind/lab` | After a build: check that the lab still opens and works with the server stopped (needs Edge or Chrome) |
| `npm run check:licenses` | Fail if any installed dependency has a non-approved licence |
| `npm run mock -w @solarmind/tutor-gateway` | Run the optional tutor gateway with a mock model (no model needed) |

**Controls:** W/S or arrow keys to walk, Q/E or drag to turn, A/D to step sideways, click a piece to open its card. Phones: on-screen joystick. Headsets: **Enter VR**, then teleport.

**Recording is off by default.** Without `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` at build time, the lab records and sends nothing. Never put a service key in the website. Server and hosting guides: [docs/deploy](docs/deploy/).

---

## Repository map

| Path | What it is | Used by the lab? | Status |
|---|---|---|---|
| [`packages/lab`](packages/lab/) | **The main app.** React, Vite, TypeScript, three.js / React Three Fiber, WebXR. 3D hall, equipment cards, tour, quiz, 5 inverter scenarios, voice and captions, on-device tutor (AI semantic search over reviewed text, hybrid with keyword search; no generative model), consent flow, consent-gated anonymous telemetry with an offline queue, offline cache after first load, public stats page (`public/stats.html`, Arabic by default, English with `?lang=en`) reporting trainees verified in supervised classes. Content in `src/content/ar` and `src/content/en`. | — (is the lab) | **Active** prototype |
| [`packages/tutor-gateway`](packages/tutor-gateway/) | Optional Node gateway to a self-hosted open-weight model (via llama.cpp). Retrieval-gated, answers must cite passages, numbers checked against them, no question logging, rate limits, red-team test set. | No (separate optional server, not imported) | **Active (research track only).** Built and tested; not hosted; not used with learners |
| [`packages/impact-backend`](packages/impact-backend/) | PostgreSQL schema and secured functions for anonymous, aggregate-only statistics, with small-number suppression (k = 5). Tested in-process. | No (separate server, not imported) | **Active.** Not deployed to a live database |
| [`packages/physics-engine`](packages/physics-engine/) | Earlier stage: TypeScript electrical/thermal solver for hybrid solar microgrids, with unit tests. | **No** | **Legacy / archived**, not used by the lab (kept as reference) |
| [`packages/socratic-tutor`](packages/socratic-tutor/) | Earlier stage: deterministic offline Socratic dialogue engine. | **No** | **Legacy / archived**, not used by the lab |
| [`packages/webxr-client`](packages/webxr-client/) | Earlier 3D lab with telemetry. | **No** | **Legacy / archived**, not used by the lab; superseded by `packages/lab` |
| [`packages/workshop`](packages/workshop/) | Earlier rooftop-installation preview. | **No** | **Legacy / archived**, not used by the lab; superseded by `packages/lab` |
| [`prototype-mockup/`](prototype-mockup/) | Flat HTML mockup, kept for history. | No | **Legacy**, not maintained |
| [`curricula/`](curricula/) | [Syllabus](curricula/syllabus/README.md) per audience tier with worksheets, trainer guide, field-visit checklist and accessibility adaptations (CC BY 4.0); Socratic dialogue trees for the earlier tutor. | No (teaching material) | **Active** (syllabus); trees are reference |
| [`catalog-cms/`](catalog-cms/) | Generic (brand-free) component data files from an earlier stage. | No | Reference |
| [`docs/`](docs/) | Proposal, policies, consent, pilot, ethics and deployment documents (below). | — | Drafts |
| [`scripts/`](scripts/) | `check-licenses.mjs` (dependency licence check). | — | Active |

Everything in the lab runs in the browser. The only optional network calls are anonymous statistics (only when recording is allowed) and the optional tutor gateway (only if an address is set at build time; none is hosted).

---

## Documentation map

| Folder / file | What it holds |
|---|---|
| [docs/proposal/](docs/proposal/) | Need statement, theory of change, target groups, budget, team, competitors, 12-month workplan, risk register, sustainability, pilot protocol, EOI answer drafts |
| [docs/PRIVACY.md](docs/PRIVACY.md), [docs/DPIA.md](docs/DPIA.md) | Privacy policy and data protection impact assessment |
| [docs/CHILD-SAFEGUARDING.md](docs/CHILD-SAFEGUARDING.md), [docs/safeguarding/](docs/safeguarding/) | Child safeguarding and PSEA policy; referral directory |
| [docs/ANTI-FRAUD.md](docs/ANTI-FRAUD.md), [docs/CONFLICT-OF-INTEREST.md](docs/CONFLICT-OF-INTEREST.md) | Integrity policies |
| [docs/consent/](docs/consent/) | Guardian consent, assent scripts, adult consent, school and college permission letters, media release, trainer checklist (Arabic and English) |
| [docs/pilot/](docs/pilot/README.md) | Pilot 0 readiness and host summary, run sheet, college usability-test runbook, feedback form and scoring |
| [docs/ethics/](docs/ethics/) | Request for an independent ethics review of the pilot |
| [docs/ambassadors/](docs/ambassadors/) | Ambassadors (delivery model): terms set at the contract stage, after funding |
| [docs/deploy/](docs/deploy/) | Tutor server, database and hosting guides; local model test of 14/12/2026 (no-go) |
| [docs/CONTENT-POLICY.md](docs/CONTENT-POLICY.md) | What content is not allowed in the lab, tutor and community spaces, and how reports are handled |
| [docs/demo/](docs/demo/) | Live-demo script and demo-video brief |
| [curricula/syllabus/](curricula/syllabus/README.md) | Lesson plans per tier, worksheets and answers, trainer guide, field-visit checklist, accessibility adaptations (Arabic and English) |
| [docs/DPG-STANDARD.md](docs/DPG-STANDARD.md) | Evidence for each of the 9 DPG Standard indicators |
| [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md), [docs/IEC-COMPLIANCE.md](docs/IEC-COMPLIANCE.md), [docs/GLOSSARY.md](docs/GLOSSARY.md) | Accessibility statement with the status of each finding (most fixed 14/12/2026; some still open), standards reference, glossary |

Policies have Arabic versions next to the English ones (`*.ar.md`): privacy, DPIA, safeguarding, anti-fraud, conflict of interest, content policy, and the root governance, contributing, security and code-of-conduct files. All documents are drafts unless they say otherwise.

---

## Privacy and safeguarding in short

- **Explore mode (default):** the whole lab works and nothing is recorded or sent.
- **Under 15:** explore mode only; no free-text questions, no class code, no gender question.
- **15–17:** recorded only inside a supervised class, with a class code, signed paper guardian consent kept by the school, and verbal assent. No free-text tutor outside a supervised class.
- **18–24:** may opt in to anonymous statistics or join with a class code.
- **Never recorded:** names, contact details, photos, voice, free text, location, IP addresses, tutor questions.
- **Published:** aggregates only, hidden when fewer than 5 people contribute.
- **Delete my data:** a self-service request that erases an anonymous session's records. Built (lab + backend), 14/12/2026: the button is in the recording badge during a session and stays on the start screen for 2 minutes after the session ends.

Full details: [docs/PRIVACY.md](docs/PRIVACY.md), [docs/DPIA.md](docs/DPIA.md), [docs/CHILD-SAFEGUARDING.md](docs/CHILD-SAFEGUARDING.md), [docs/consent/](docs/consent/).

---

## Licences

| What | Licence |
|---|---|
| Source code (all packages) | [MIT](LICENSE) |
| Educational content: `packages/lab/src/content/**`, `packages/lab/public/explainers/**`, `curricula/**` | [CC BY 4.0](curricula/LICENSE.md) |
| Team photos and textures in `packages/lab/public/items/` and `packages/lab/public/textures/` | CC BY 4.0, see [ASSET-CREDITS.md](packages/lab/ASSET-CREDITS.md) |
| Company name and logo (`packages/lab/public/brand/`) | Trademark, **not** open-licensed; forks must remove it |
| Third-party code and fonts | Open licences (MIT, SIL OFL and others), listed in [NOTICE.md](NOTICE.md) and checked by `npm run check:licenses` |

Open-weight models used with the optional gateway are not part of this repository and keep their own licences (only Apache-2.0 models are tested).

---

## Digital Public Good

The project is designed against the [DPG Standard](https://digitalpublicgoods.net/standard/). Indicator-by-indicator evidence: [docs/DPG-STANDARD.md](docs/DPG-STANDARD.md). The repository is public at https://github.com/energcoiraqit-del/SolarMind-XR (since 16/12/2026); the project is not yet registered as a DPG.

---

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md). Security issues: [SECURITY.md](SECURITY.md). Decision-making and roles: [GOVERNANCE.md](GOVERNANCE.md). Arabic: [CONTRIBUTING.ar.md](CONTRIBUTING.ar.md), [CODE_OF_CONDUCT.ar.md](CODE_OF_CONDUCT.ar.md), [SECURITY.ar.md](SECURITY.ar.md), [GOVERNANCE.ar.md](GOVERNANCE.ar.md).

- Engineering content must be reviewed by a qualified electrical engineer.
- All in-app Arabic is Modern Standard Arabic (فصحى); every Arabic string needs its English counterpart.
- Changes that affect minors, consent or the tutor need approval from the safeguarding focal point.
- No brand names on equipment, no personal data, no new dependency without an approved licence.

---

## Contact

| Purpose | Contact |
|---|---|
| General enquiries | [TO FILL: project email] |
| Security reports | [TO FILL: security email] (see [SECURITY.md](SECURITY.md)) |
| Safeguarding concerns | [TO FILL: safeguarding focal point contact] (see [docs/CHILD-SAFEGUARDING.md](docs/CHILD-SAFEGUARDING.md)) |
| Website | [TO FILL: project website] |

---

## نبذة بالعربية

**SolarMind-XR** مختبر تدريبي مجاني مفتوح المصدر ثلاثي الأبعاد، يعمل في المتصفح وعلى الهاتف وبنظارة الواقع الافتراضي، لمتدربي التعليم المهني في العراق من عمر 15 إلى 24 سنة. يتجوّل فيه المتدرب بين 26 قطعة من معدات الطاقة الشمسية بلا علامات تجارية، ويستمع إلى شرح بطاقة كل قطعة مع نص مكتوب، ثم يجيب عن سؤال قصير، ثم يبرمج عاكساً في خمسة سيناريوهات أعطال.

- **الحالة:** نموذج أولي يعمل، ولم يُجرَّب بعد مع المتدربين. التجربة الأولى مخطط لها يومًا تجريبيًا واحدًا مع طلبة جامعيين بعمر 18–24 في جامعة في أربيل [للتأكيد: الاسم والرسالة]، بتاريخ [للتأكيد: التاريخ] (في موعد أقصاه 14/1/2027)، ولا توجد نتائج تجربة حتى الآن.
- **المرشد:** يجيب دائماً بنصٍّ من دروسنا المراجَعة، على الجهاز نفسه ودون إنترنت. يستعمل بحثاً دلالياً بالذكاء الاصطناعي على الجهاز: نموذج صغير مفتوح المصدر يفهم معنى السؤال (بالفصحى أو اللهجة العراقية أو الإنجليزية) فيجد النص المناسب، ولا يكتب نصّاً جديداً، ولا يغادر السؤالُ الجهاز. ملفاته (نحو 150 ميغابايت) تُنزَّل مرة واحدة من خادم المختبر نفسه وتُحفظ في الجهاز. لا يُستعمل أي نموذج توليدي (محادثة) مع المتدربين، لأن اختبار النموذج التوليدي المحلي في 14/12/2026 لم ينجح.
- **دون إنترنت:** يعمل المختبر بلا اتصال بعد الزيارة الأولى.
- **الخصوصية:** وضع الاستكشاف لا يسجّل شيئاً. لا يُسجَّل من هم بين 15 و17 سنة إلا داخل صف بإشراف مدرّب وبموافقة وليّ الأمر.
- **الرخص:** الشيفرة برخصة MIT، والمحتوى التعليمي برخصة CC BY 4.0.
- **المستودع العام والعرض الحي:** المستودع عام منذ 16/12/2026 على https://github.com/energcoiraqit-del/SolarMind-XR. والعرض الحي على https://solarmind-lab.energcoiraqit.workers.dev (وصفحة الإحصاءات بأرقام تجريبية على https://solarmind-lab.energcoiraqit.workers.dev/stats?demo=1)؛ ونسخة العرض هذه بلا قاعدة بيانات ولا تسجّل أي بيانات.
