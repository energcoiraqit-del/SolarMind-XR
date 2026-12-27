# Contributing to SolarMind-XR

Thank you for helping. SolarMind-XR is a training lab used by young people, including children aged 15–17, so contributions are held to safety, privacy and licensing rules as well as code quality.

By taking part you agree to the [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to help

- Report a bug or a confusing lesson: open an issue with steps to reproduce, the device and browser, and a screenshot of the lab (never a photo of a trainee).
- Review engineering content: corrections to equipment cards, scenarios and explainers are very welcome, especially from qualified electrical engineers and vocational trainers.
- Translate: all lab text lives in `packages/lab/src/content/<lang>/`. English (`en`) is available. The lab has two languages only: Arabic and English.
- Code: fixes and features in `packages/lab` and `packages/impact-backend`. The other packages are earlier stages or legacy (see the [README](README.md)).

## Getting started

```bash
npm install
npm run dev -w @solarmind/lab
```

Before opening a pull request, run from the repo root:

```bash
npx tsc --noEmit -p packages/lab/tsconfig.json
npm run build -w @solarmind/lab
npm test
npm run check:licenses
```

## Rules for every contribution

**Licences**
- Code is MIT. Educational content (`packages/lab/src/content/**`, `packages/lab/public/explainers/**`, `curricula/**`) is CC BY 4.0. By contributing you agree your contribution is released under these licences.
- Dependencies must have OSI-approved licences; `npm run check:licenses` enforces this. Fonts must be OFL. Do not add a dependency without discussing it in an issue first.
- Images, textures and models must be your own work or CC0 / CC BY, recorded in [packages/lab/ASSET-CREDITS.md](packages/lab/ASSET-CREDITS.md) with source and licence. Never add CC BY-NC, CC BY-ND, "free for personal use" or unknown-source assets.

**Brand neutrality**
- No manufacturer brands, model numbers, logos or QR codes anywhere in the lab, its textures or its lessons. Blur or repaint them in photos.
- The developer's name and logo appear only on the "About" screen.

**Privacy and children**
- Do not add any new data collection, analytics, cookies, third-party scripts, fonts from CDNs, or network calls without an issue that updates [docs/PRIVACY.md](docs/PRIVACY.md) and [docs/DPIA.md](docs/DPIA.md) first.
- Never collect names, contact details, free text, photos, voice, location or IP addresses.
- Explore mode must keep working with nothing recorded.
- No user-to-user chat or user-generated content shown to others.

**AI tutor**
- No API keys or secrets in the website, ever.
- Tutor answers must come from reviewed project text; changes to the tutor must keep the refusal behaviour and pass the red-team tests.
- Only Apache-2.0 / MIT (OSI) model weights may be used. Do not add Llama, Gemma, Qwen2.5-3B or Qwen2.5-72B.

**Language and content**
- In-app Arabic is Modern Standard Arabic (فصحى). Dates are written as numbers, for example 31/1/2027.
- Keep all user-facing text in `src/content/<lang>/`, not in components, so it can be translated.
- The lab has an Arabic (`src/content/ar/`) and an English (`src/content/en/`) edition. Every Arabic change must be mirrored in English (and the reverse): same items and rows in the same order, same numbers, same checks and answers, same scenarios, same gallery files, same keys and `{placeholders}`. `packages/lab/test/parity.test.ts` enforces it. Use standard IEC wording in English. Our own drawings with Arabic labels have an English copy in `public/items/en/` (listed in `EN_DRAWINGS`, `src/content/index.ts`).
- Electrical content must be checked by a qualified engineer before it reaches trainees, and must never encourage working on live systems without supervision.

**Accessibility**
- Keep captions for anything spoken, keep keyboard access to every HTML control, and keep right-to-left layout correct. See [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md).

## Pull requests

- One topic per pull request; describe what changed and how you tested it, with a screenshot for visual changes.
- Use clear commit messages (for example `fix(lab): ...`, `docs: ...`).
- A maintainer reviews every pull request (see [GOVERNANCE.md](GOVERNANCE.md)). Changes touching data collection, the tutor or safeguarding need approval from the safeguarding or data lead as well.

## Security

Do not open public issues for vulnerabilities. Follow [SECURITY.md](SECURITY.md).
