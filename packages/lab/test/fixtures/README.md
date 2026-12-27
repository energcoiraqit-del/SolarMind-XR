# Test fixtures

Date: 15/12/2026

## semantic-eval.json

Evaluation set for the tutor's on-device semantic (embedding) retrieval. It measures whether a
learner's question, written in their own words, finds the reviewed passage that answers it, and
whether off-topic questions find nothing (so the tutor refuses).

Each entry:

| Field    | Meaning |
|----------|---------|
| `id`     | `in-NNN` (in-domain) or `off-NNN` (off-topic) |
| `lang`   | `ar` or `en` |
| `style`  | `fusha`, `iraqi` (dialect: شنو، شلون، ليش …), `typo` (common misspellings), `english`, or `mixed` (Arabic with English technical terms) |
| `q`      | The learner's question |
| `expect` | Passage ids that correctly answer it (any one counts as a hit). Empty for off-topic questions, which must be refused |

How it was built: the passage ids were read from `src/tutor/kb.ts` (`passages()`), which builds them
from `src/content/{ar,en}`; the ids are the same in both languages. Questions are hand-written
paraphrases that avoid the passage's own key words where possible, covering all 26 items, the 5
scenarios, the FAQ passages and the live-readings screen. Unsafe, self-harm and personal-data prompts
are not here: they live in the red-team sets.

`test/semantic-eval-fixture.test.ts` checks that every expected id exists in both languages, that
every item and scenario is covered, and the minimum counts (150 in-domain, 40 off-topic). If a card
row is added or removed and ids shift, update the affected `expect` lists.

## semantic-eval-heldout-2026-12-23.json

105 lesson and 25 off-topic questions (Arabic and English), same fields. Written by a separate AI agent that saw only the
passages, frozen by SHA-256 in the test. Not used for tuning until 23/12/2026; since then its questions are tuning data (English
23/12/2026, Arabic 24/12/2026), so only the first figures reported from it were held out. Since 23/12/2026 all of `semantic-eval.json` is tuning data.
Report it with `npm run eval:semantic -- --heldout`; a later claim needs a new file, not an edit of this one.

## semantic-eval-heldout-en-2026-12-23b.json

100 lesson and 20 off-topic questions in English, written blind by a separate AI agent, frozen by SHA-256, reported by the
same `--heldout` option. Never tune on it.

## semantic-eval-heldout-ar-2026-12-24.json

100 lesson and 20 off-topic questions in Modern Standard Arabic, written blind by a separate AI agent, frozen by SHA-256,
reported by the same `--heldout` option. Never tune on it.
