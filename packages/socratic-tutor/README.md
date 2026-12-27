# @solarmind/socratic-tutor

> **Status: legacy / archived, not used by the lab.** `packages/lab` (the main app) does not import this package and does not list it as a dependency (checked 14/12/2026). It is kept for history and reference only: no new features and no security fixes (see [SECURITY.md](../../SECURITY.md)). The lab's tutor is the on-device tutor in `packages/lab` (AI semantic search over reviewed text, hybrid with keyword search; no generative model); CI still type-checks and tests this package.

Deterministic, offline Socratic tutor. It reads the physics engine's telemetry snapshot and guides the trainee through an expert-authored dialogue tree: observe, explain the cause, calculate, then fix it in the simulator. No network and no paid AI service are needed, so it works in classrooms with weak or no internet and has zero running cost.

## How it teaches

| Node type | What happens |
|---|---|
| `question` | A causal question with several answers. A wrong answer keeps the trainee on the question with feedback that points them where to look, without revealing the answer. |
| `task` | The trainee must change something in the lab. Completion is checked from live telemetry (for example, "generator connected and under its limit for 60 simulated seconds"). Unscored tasks are "observe" steps. |
| `summary` | Root cause, fix and the IEC rules involved. |

**Mastery score (0–100):** each scored step earns 1 point on the first try, 0.5 after one wrong try and 0 after more; asking for a hint reduces the step by 30%.

## Content

Dialogue trees live in [`curricula/tutor/`](../../curricula/tutor/) as JSON (CC BY 4.0), in Arabic and English. Prompts can include live values, such as `{{generator.currentA}}` or `{{battery.weakestCellIndex|plus1}}`. Task conditions compare telemetry paths:

```json
{ "path": "generator.currentA", "op": "lte", "valuePath": "generator.breakerLimitA" }
```

Operators: `eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `includes`, `excludes`. The virtual path `faultCodes` lists active fault codes.

Every tree is validated when it loads (`validateTree`), and the test suite runs each scenario end to end against the real physics engine: a simulated trainee answers the questions and applies the fix, and the tutor must detect completion from telemetry alone.

## Usage

```ts
import { getTutorTree, startTutor, answer, evaluateTask, renderText } from '@solarmind/socratic-tutor';

const tree = getTutorTree('generator-overload');
let state = startTutor(tree);
state = evaluateTask(tree, state, telemetrySnapshot, 1); // call every simulation step
state = answer(tree, state, 'a');                         // trainee picks an option
```
