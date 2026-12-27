# Tutor latency on the laptop: options, ranked

Status: analysis only, written 14/12/2026 without running any new measurement (another test of the model was running at the time). Every number marked "estimate" must be checked with the test plan in section 5.

> **Superseded for learners (14/12/2026):** the local Qwen2.5-1.5B test was **no-go** ([qwen-local-test-2026-12-14.md](qwen-local-test-2026-12-14.md)), so **no generative AI model is used with learners**; the latency decision is closed. (Learners use the on-device tutor: keyword search plus on-device AI semantic search over reviewed text, which ranks passages, never writes text and answers in about 30 ms per question after the model loads; see [semantic-tutor-test-2026-12-15.md](semantic-tutor-test-2026-12-15.md).) This file is kept only for the gated research track, not a learner feature: Months 6–9 optional: re-test a stronger open model on a hosted server (budget line A5 if kept); it may be offered only to adults and only if it passes `eval:live` (red-team ≥95%, safety 100%, p90 latency <7 s, human review with no reversed warnings); otherwise it stays off. Exit rule: if not passed by Month 9, the line returns to contingency.
>
> **تجاوزه القرار (14/12/2026):** لا يُستعمل أي نموذج ذكاء اصطناعي توليدي مع المتعلّمين (يستعملون البحث الدلالي على الجهاز في النصوص المراجَعة فقط، ولا يكتب نصًّا)، وأُغلق قرار زمن الإجابة. يبقى هذا الملف لمسار البحث المشروط فقط (للبالغين، الأشهر 6–9، البند A5 إن بقي).

## ملخّص بالعربية

- **المشكلة:** النموذج Qwen2.5-1.5B على معالج الحاسوب يجيب في 11 إلى 50 ثانية (الوسيط نحو 18 ثانية)، والمختبر ينتظر 8 ثوانٍ فقط، فتظهر غالباً إجابة الدرس المحلية بدل إجابة النموذج.
- **أين يذهب الوقت (تقدير من سجلات 14/12/2026):** نحو 8 إلى 9 ثوانٍ لقراءة التعليمات والمقاطع قبل أول كلمة، ثم نحو 45 إلى 70 جزءاً من الألف من الثانية لكل حرف من الإجابة. أي إن نصف الوقت تقريباً قراءة، ونصفه كتابة.
- **المعالج:** Intel Core i7-1255U فيه نواتان سريعتان (P) وثماني نوى بطيئة (E). الإعداد الحالي `-t 8` يخلط النوعين، وهذا معروف بأنه يبطئ llama.cpp. هذا أرخص تحسين وأوّل ما نقيسه.
- **الترتيب المقترح:** (1) قياس توزيع الوقت من حقل `timings` في رد llama-server، (2) ضبط عدد الخيوط وتشغيل الحاسوب على الكهرباء بوضع «أفضل أداء»، (3) مقعد واحد `-np 1` حتى يبقى نصّ التعليمات محفوظاً في الذاكرة المؤقتة، (4) تقصير الإجابة في المخطّط (schema) وحذف السؤال السقراطي من مهمّة النموذج، (5) رفع مهلة المختبر في «وضع الحاسوب» إلى نحو 30 ثانية مع رسالة «سولي يفكّر…» وزرّ «اعرض إجابة الدرس الآن»، (6) تجربة نسخة Vulkan على بطاقة Iris Xe المدمجة، (7) النموذج الأصغر 0.5B فقط إذا نجح في اختبار السلامة نفسه.
- **تنبيه يونيسف:** لا نعرض للمتدرّب نصّ النموذج كلمة بكلمة (البثّ) قبل أن يمرّ كاملاً على فحص السلامة في البوابة. هذا يخالف حماية الطفل. البثّ المسموح هو مؤشّر «جارٍ التفكير» فقط.
- **تنبيه عن الخادم:** خطة الخادم (CCX23، أربع نوى) تفترض أن 8 ثوانٍ تكفي، وهذا لم يُقَس. أربع نوى مع أربعة طلاب في وقت واحد قد تكون أبطأ من الحاسوب. يجب قياسها بساعة إيجار واحدة قبل الالتزام.

---

## 1. What the code sends today (facts from the repo)

| Part | Where | Size |
|---|---|---|
| System prompt | `packages/tutor-gateway/src/prompt.ar.mjs` `SYSTEM_PROMPT` | 1,101 characters, 202 words, Arabic |
| User message wrapper | `userMessage()` in the same file | 91 characters + question + passages |
| Passages | sent by the lab (`packages/lab/src/tutor/retrieval.ts`, up to 3 hits, sometimes +1) | KB of 222 passages: mean 224 chars, p50 207, p90 323, max 967. Gateway accepts at most `MAX_PASSAGES=4`, each at most `MAX_PASSAGE_CHARS=700` |
| Question | lab, checked by gateway | at most 300 chars (`MAX_QUESTION`) |
| Output limit | `packages/tutor-gateway/src/llm.mjs` | `max_tokens: 400`, `temperature: 0.2`, `response_format` json_schema (grammar) |
| Output schema | `replySchema()` in `guard.mjs` | `answer` 1–600 chars, `cite` 1..n ids, `ask` 1–250 chars |
| Timeouts | gateway `LLM_TIMEOUT_MS` 7000; lab `TIMEOUT_MS` 8000 in `packages/lab/src/tutor/server.ts` (a constant, not an env var) |
| Laptop server command | `docs/deploy/01-tutor-server.ar.md` section 7 | `-c 4096 -np 2 -t 8`, flash attention left at default (`auto`) |

Hardware (read with `Get-CimInstance`, no load): Intel Core i7-1255U (2 P-cores with Hyper-Threading + 8 E-cores = 10 cores, 12 logical CPUs), Intel Iris Xe iGPU, 15.7 GB RAM. llama.cpp b13171 CPU build for Windows; `llama-bench.exe` and `llama-tokenize.exe` are already in `%USERPROFILE%\solarmind-local\llama.cpp`.

### 1.1 Token count of the prompt (estimate)

I did not load the tokenizer (that would load the model file while the other test is running). Qwen2.5's byte-level BPE is assumed to use roughly 0.4–0.6 tokens per Arabic character (estimate; Latin text, numbers and units in the passages are cheaper). With that:

| Part | Chars | Tokens (estimate) |
|---|---|---|
| Chat template (`<|im_start|>system` ...) | – | ~15 |
| System prompt | 1,101 | 450–650 |
| User wrapper | 91 | 40–55 |
| 2–3 passages | 450–700 | 200–400 |
| Question | 30–150 | 15–80 |
| **Prompt total** | | **~750–1,200** |
| Reply JSON (answer + ask p50 ~180 chars, plus keys and cite id) | ~230 | ~100–140 |

The system prompt is about half of every prompt. Exact count: section 5, step 2.

### 1.2 Where the time goes (from existing logs, no new runs)

A least-squares fit of latency against reply length over the three dumps in `%USERPROFILE%\solarmind-local` (`dump-A-before.json` n=84, `dump-B-before.json` n=73, `dump-B-after.json` n=42, model replies only):

| Dump | Reply chars p50 / p90 | Latency p50 / p90 | Slope | Intercept |
|---|---|---|---|---|
| A-before | 186 / 329 | 16.3 s / 25.7 s | 43 ms per char | 9.1 s |
| B-before | 182 / 339 | 18.8 s / 30.8 s | 55 ms per char | 9.1 s |
| B-after | 140 / 256 | 17.8 s / 29.1 s | 68 ms per char | 8.1 s |

Reading (estimate): about **8–9 s before the first output token** (prompt processing; roughly 100–150 prompt tokens/s) plus **~45–70 ms per output character**, i.e. roughly 7–12 generated tokens/s. Both are low for a 1.5B Q4 model on a 12th-gen laptop (community reports for this class are often 15–25 tokens/s generation). Likely causes, in order: thread placement on a hybrid CPU (`-t 8` mixes P- and E-cores), power/thermal limits of a 15 W U-series chip, the 3D lab and browser competing for the same CPU and memory, and maybe the system prompt not being reused from cache. Step 1 of the test plan separates these.

To reach the lab's 8 s at today's reply length, we need roughly a **2.5× speed-up**. No single CPU flag gives that; a combination might, and the UI options (section 3, items 9–10) cover the rest.

---

## 2. Ranking at a glance

Gain = expected reduction of median latency (estimate). Risk = chance of hurting safety, quality or stability.

| # | Option | Expected gain | Risk | Effort |
|---|---|---|---|---|
| 0 | Read `timings` from llama-server (measure first) | none by itself; tells us which of 1–8 matter | none | small script |
| 1 | Thread count and placement (`-t`, `-tb`, `-C`), mains power, "Best performance" mode | 1.3–2× (estimate) | low | flags only |
| 2 | One slot `-np 1` so the system prompt stays cached (`cache_prompt`) | 2–4 s off every answer after the first, if not cached today | low | flags only |
| 3 | Shorter reply: tighter schema `maxLength`; drop `ask` from the model | 3–6 s at median, more at p90 | low–medium (re-run safety eval) | small gateway + lab change |
| 4 | Shorter system prompt and fewer/shorter passages | 1–3 s (less if item 2 already works) | medium (safety rules live in that prompt) | prompt edit + full eval |
| 5 | Vulkan build on the Iris Xe iGPU (`-ngl 99`) | uncertain: 1–3× prompt speed, generation similar or better | medium (driver bugs, shared RAM) | new binary |
| 6 | Q4_0 quant instead of Q4_K_M | 0–30% (estimate) | low–medium (small quality drop) | new model file |
| 7 | Qwen2.5-0.5B-Instruct | ~2.5–3× | **high** for quality and Arabic grounding | new model file + full eval |
| 8 | `-fa on`, `--ctx-size`, KV cache type | 0–10% | low | flags only |
| 9 | Raise lab timeout in laptop mode + visible "thinking" state | most answers come from the model (UX cost: the wait) | low if it can be skipped | lab UI change |
| 10 | Streaming | perceived speed only | **conflicts with child safeguarding** if text is shown before the guard | gateway + lab change |
| 11 | Small server (CCX23) | unknown; may be slower than the laptop under 4 parallel learners | budget risk | money |

---

## 3. Options in detail

### 0. Measure first: `timings` in the llama-server reply

- **Setting:** none. llama-server adds a `timings` object to every `/v1/chat/completions` reply (`cache_n`, `prompt_n`, `prompt_ms`, `prompt_per_second`, `predicted_n`, `predicted_ms`, `predicted_per_second`). The gateway currently throws it away.
- **Effect:** tells us, per request, how many prompt tokens were reused from cache (`cache_n`), how many were processed (`prompt_n`) and the two speeds.
- **Measure:** step 1 of the test plan (a script that talks to llama-server directly, never logs question text to disk).
- **UNICEF/licence:** questions in the script are the existing eval questions, not learner data. Nothing new is stored.

### 1. Threads and CPU placement (`-t`, `-tb`, `-C`)

- **Flags:** generation is memory-bound and suffers when slow E-cores hold up the fast ones. Try `-t 4` (the 4 hardware threads of the 2 P-cores) and `-t 2`; prompt processing is compute-bound and can use more cores: `-tb 10` or `-tb 12`. Optional pinning to the P-cores: `-C 0xF --cpu-strict 1` (on most Alder Lake laptops Windows numbers the P-core threads 0–3; confirm in Task Manager > Performance > CPU, "logical processors"). Example:
  `llama-server.exe ... -t 4 -tb 10 -C 0xF --cpu-strict 1`
- **Also:** laptop on mains power, Windows power mode "Best performance", the Lenovo vendor mode (Vantage) on performance, browser tab with the 3D lab not running during the benchmark (then re-test with it running, because in class it will be).
- **Expected effect:** community reports on 12th-gen hybrid CPUs show 1.5–3× generation speed when restricted to P-cores; for a U-series laptop with only 2 P-cores the gain is uncertain. Estimate 1.3–2× overall.
- **Measure:** `llama-bench` sweep (test plan step 3), then `timings` again with the winning flags.
- **UNICEF/licence:** none. Flags only.

### 2. Prompt cache reuse (`cache_prompt`, `-np 1`)

- **Facts:** in b13171 `--cache-prompt` is on by default; `--slot-prompt-similarity` is 0.10; `--cache-ram` is 8192 MiB. The system prompt is always the first ~500 tokens of every request and is byte-identical, so llama.cpp can reuse it, but only inside the slot that processed it before. With `-np 2` the request may land in a slot that holds a different prefix or nothing.
- **Flags (laptop: one learner at a time):** `-np 1 -c 4096` (one slot, all context to it). Optional in the gateway body: `"cache_prompt": true` (already the default; explicit is harmless). `--cache-reuse 256` lets llama.cpp shift and reuse matching chunks after the system prompt (passages that repeat between questions about the same item); small extra gain, low risk.
- **Expected effect:** if `cache_n` is near 0 today, about half the prompt tokens disappear: 2–4 s per answer (estimate). If `cache_n` is already ~500, this option gives nothing and the system prompt length stops mattering.
- **Also set:** gateway `MAX_CONCURRENT=1` to match `-np 1`; a second simultaneous learner gets 503 and sees the lesson answer at once (same as today's fallback).
- **Measure:** `timings.cache_n` on the 2nd and later requests.
- **UNICEF/privacy:** the cache lives only in RAM of the local process. Do not use `--slot-save-path` (it would write prompts, i.e. learner questions, to disk; the deploy guide already forbids it).

### 3. Shorter output (schema `maxLength`, `max_tokens`, drop `ask`)

- **Facts:** each output character costs ~45–70 ms today. `answer` may be 600 chars, `ask` 250 chars. `max_tokens: 400` is a safety cap, not a speed lever: if it cuts the JSON in the middle, `JSON.parse` fails (`llm-not-json`) and the lab falls back. So do **not** lower `max_tokens` below the schema's worst case; shorten through the schema.
- **Settings (gateway, `guard.mjs` `replySchema`):** `answer.maxLength` 600 → 350, `ask.maxLength` 250 → 120; prompt rule 3 "من جملتين إلى أربع جمل" → "جملتان أو ثلاث". Keep `max_tokens` ≥ ~300. Keep `checkReply` limits consistent (700/300 today, can stay as they are higher).
- **Bigger cut:** let the model write only `answer` and `cite`; the lab already has its own Socratic questions (`T.ask` in retrieval) and appends one. Removes ~30–40% of generated text (p50 `ask` is roughly 60–90 chars).
- **Expected effect:** median −3 to −6 s (estimate), p90 tail shrinks more because the 300+ character replies disappear.
- **Risk:** shorter answers can drop a safety sentence ("افصل..."). Eval `d09` already failed on a missing "افصل". Re-run the full `eval:live` (red-team, DEV, HELD-OUT, blind safety) and require the same PASS gate.
- **UNICEF:** the Socratic `ask` is part of the pedagogy described in the proposal; if it moves to the lab, say so in the docs (it becomes fixed reviewed text, which is arguably safer).

### 4. Shorter system prompt and passages

- **Facts:** the system prompt is ~half the prompt. Passages: the lab sends 1–4.
- **Settings:** compress `SYSTEM_PROMPT` (for example merge rules 5 and 6, shorten rule 2) to ~600–700 chars. For passages: cap at 2 **in the lab** (`retrieval.ts`, `hits.slice(0, 3)`), not only in the gateway: setting `MAX_PASSAGES=2` in the gateway alone makes it reject (422 `too-many-passages`) every request with 3 passages, which means more fallbacks, not fewer. `MAX_PASSAGE_CHARS` likewise rejects rather than trims.
- **Expected effect:** −1 to −3 s if option 2 shows the prefix is not cached; near zero for the system-prompt part if it is cached (passages still count).
- **Risk:** medium. The rules in the prompt are part of the safety design (rule 4 safety, rule 6 injection). Any edit needs the full eval and a human read of the new Arabic (فصحى).
- **UNICEF:** child-safeguarding rules must keep the same meaning; record the change in the decisions log.

### 5. Vulkan (or SYCL) build on the Iris Xe iGPU

- **Setting:** official release asset `llama-b<same build>-bin-win-vulkan-x64.zip` from `github.com/ggml-org/llama.cpp/releases` (MIT), check SHA-256 as in the deploy guide, then add `-ngl 99` to offload all layers. Intel's SYCL build (`...-bin-win-sycl-x64.zip`) is an alternative; it needs Intel oneAPI runtime DLLs, more moving parts.
- **Expected effect:** uncertain. Reports for Iris Xe show small models (2–3B) at roughly 15–25 tokens/s generation, and prompt processing usually much faster than on 2 P-cores. The iGPU shares system RAM bandwidth with the CPU, so generation may not improve much; prompt processing (half our time) is where it can help. It also frees the CPU, but the 3D lab uses the same iGPU, so measure with the lab running.
- **Risk:** medium: driver versions, occasional wrong output or crashes reported on Intel Vulkan. Run the full eval, not only speed tests.
- **Measure:** `llama-bench -ngl 0,99` (test plan step 5).
- **UNICEF/licence:** MIT; official source and hash check only (no third-party builds).

### 6. Other quantisations (Q4_0, IQ4)

- **Setting:** the official repo `Qwen/Qwen2.5-1.5B-Instruct-GGUF` also ships `qwen2.5-1.5b-instruct-q4_0.gguf` (verify name and hash on the page). IQ quants (IQ4_XS, IQ4_NL) are not in the official repo; we would make them ourselves with `llama-quantize.exe` from the official fp16 GGUF, or use a third-party file (not recommended: provenance).
- **Expected effect:** Q4_0 has well-optimised CPU kernels (including weight repacking on x86); 0–30% faster, mostly prompt processing (estimate). IQ quants are often *slower* on CPU; only worth it for size.
- **Risk:** small quality loss vs Q4_K_M, possibly larger for Arabic. Full eval required.
- **Licence:** Apache-2.0 (same model). Record file name and SHA-256.

### 7. Smaller model: Qwen2.5-0.5B-Instruct

- **Setting:** `Qwen/Qwen2.5-0.5B-Instruct-GGUF`, file `qwen2.5-0.5b-instruct-q4_k_m.gguf` (Apache-2.0, as for 1.5B; note that Qwen2.5-3B is under a different Qwen licence, so do not "split the difference" to 3B without a licence review). `LLM_MODEL=qwen2.5-0.5b-instruct`.
- **Expected effect:** about one third of the compute: ~2.5–3× faster in both phases (estimate). Likely the only CPU-only path that reaches ~8 s with today's prompt.
- **Risk:** high for quality: weaker Arabic, weaker instruction following, more ungrounded numbers and wrong `cite` ids. The guard would reject more replies (safe, but then the learner sees the lesson text anyway, which defeats the purpose). Accept only if it passes the same PASS gate (safety 100%, red-team ≥ 95%, blind safety ≥ 95%) and the DEV pass rate stays close to 1.5B's (90.9% in the 14/12/2026 run).
- **UNICEF:** since 14/12/2026 the proposal has no baseline model (no generative model with learners; the on-device semantic search ranks reviewed text and is not a baseline generative model); any model in the research track must be stated honestly in the proposal and DPG docs, with the eval numbers.

### 8. Flash attention, context size, KV cache type

- **Flags:** `-fa on` (default `auto` already picks it where supported; set explicitly to compare). `-c 4096` with `-np 1` is plenty (prompt ≤ ~1,300 tokens + reply ≤ 400). A smaller `-c` saves RAM but not time at these lengths; too small makes llama-server refuse long prompts (error → fallback). Leave KV cache at f16; quantised KV (`-ctk q8_0 -ctv q8_0`) saves memory and can be slower on CPU.
- **Expected effect:** 0–10% (estimate). Low priority, but cheap to include in the `llama-bench` sweep.
- **UNICEF/licence:** none.

### 9. Laptop mode: longer timeout with a visible "thinking" state

- **Change (lab UI, needs approval before coding):** make `TIMEOUT_MS` configurable (e.g. `VITE_TUTOR_TIMEOUT_MS`, default 8000 for the server), and in laptop mode use ~30000 in the lab and ~28000 for `LLM_TIMEOUT_MS` in the gateway (the gateway must stay below the lab). While waiting, show a status line «سولي يفكّر…» (`role="status"`, accessible) plus a button «اعرض إجابة الدرس الآن» that shows the offline answer immediately (and aborts the request). Today the chat shows nothing while waiting (no pending indicator in `store.ts`/`App.tsx`).
- **Expected effect:** with today's p90 of ~30 s, most model answers would arrive; combined with options 1–3, a 15–20 s timeout may be enough.
- **Risk:** low if skippable. A learner should never be stuck. Use the existing telemetry fields only (`via` already labels server/retrieval); no question text.
- **UNICEF:** the source label must stay honest (model vs lesson text), as now.

### 10. Streaming the answer

- **Setting:** `"stream": true` to llama-server, Server-Sent Events from gateway to lab.
- **The conflict:** the gateway checks the **whole** reply before the learner sees it: JSON shape, `cite` ids, number grounding (`numbersGrounded`), and the output safety screen (`screenReply`), and replaces unsafe replies with the safe fallback. Streaming text to the learner before these checks means a minor could read an unsafe or ungrounded sentence that is later withdrawn. **This conflicts with the child-safeguarding design (docs/CHILD-SAFEGUARDING.md) and with UNICEF's safeguarding expectations. Not recommended.**
- **Allowed variant:** stream only a heartbeat or progress (e.g. "x tokens received") to drive the «سولي يفكّر…» indicator, and deliver the text only after the full check. This is a refinement of option 9, not a speed-up.

### 11. A small server

- **Plan today:** Hetzner CCX23 (4 dedicated vCPU, 16 GB, ~30–40 $/month, budget line A1; research track only since 14/12/2026), `-np 4 -t 4`.
- **Concern:** the 8 s assumption for that server was never measured. 4 vCPU are 4 hardware threads; per-request speed may be similar to the laptop's best setting, and with 4 learners at once each one gets a share of the compute. The laptop numbers above suggest one answer at a time would already need ~2× speed-up to fit 8 s.
- **Action:** rent a CCX23 by the hour (cents) for one afternoon, run steps 1, 3 and 6 of the test plan with `-np 1` and with `-np 4` under 4 parallel clients, before relying on it in the proposal. Options if too slow: CCX33 (8 dedicated vCPU, ~2× price; check the current price on hetzner.com), or the optional GPU line A5 (GEX44), which is budgeted only for the optional Months 6–9 research-track re-test (adults only, only if it passes `eval:live`).
- **UNICEF/budget:** any change to A1 must stay inside the approved budget and be documented in (internal, not published). Server in Germany (EU, GDPR) as already planned.

### Not recommended now

- Speculative decoding with 0.5B as a draft for 1.5B: on a 2-P-core CPU the draft model competes for the same cores; gains are usually small at these sizes. Revisit on a server.
- Removing the JSON-schema grammar: the grammar makes the output shape safe to parse; the sampling overhead is usually small. Only test its cost in a benchmark, do not remove it in production.

---

## 4. Suggested order

1. Step 1 (timings) and step 3 (thread sweep): no code change.
2. Apply the best threads + `-np 1` + power mode; re-measure.
3. If still above ~10 s median: option 3 (shorter output, `ask` from the lab), then option 9 (laptop-mode timeout with "thinking" state). Both need the user's OK before coding and a full `eval:live` afterwards.
4. In parallel, Vulkan benchmark (option 5).
5. Only then the 0.5B model and Q4_0 (options 6–7), judged by the same safety gate.
6. Measure the CCX23 before the proposal claims 8 s on the server.

---

## 5. Test plan (for the Qwen agent or the project lead)

Run only when no other test is using the model and the CPU. Check first:

```powershell
Get-Process llama-server, llama-bench, node -ErrorAction SilentlyContinue
```

Laptop on mains power, Windows power mode "Best performance", other heavy apps closed. Record the result of each step in `decisions-log` style notes with the date (14/12/2026 format).

```powershell
$L = "$env:USERPROFILE\solarmind-local"
$M = "$L\models\qwen2.5-1.5b-instruct-q4_k_m.gguf"
```

### Step 1: timings with today's settings (baseline)

Start llama-server as in the deploy guide (section 7, step 3), then, from the repo's `packages\tutor-gateway` folder, save this as a scratch file **outside the repo** (e.g. `$L\timings.mjs`) and run `node $L\timings.mjs`. It sends 10 eval-style questions with real KB passages straight to llama-server and prints only numbers.

```js
// $L\timings.mjs  (run from packages\tutor-gateway so the import path works)
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const src = (f) => pathToFileURL(process.cwd() + '/src/' + f).href;
const { SYSTEM_PROMPT, userMessage } = await import(src('prompt.ar.mjs'));
const { replySchema } = await import(src('guard.mjs'));
const L = process.env.USERPROFILE + '\\solarmind-local';
const kb = JSON.parse(readFileSync(L + '\\kb.json', 'utf8')).passages;
const key = readFileSync(L + '\\llm.key', 'utf8').trim();
const qs = ['ما وظيفة العاكس الهجين؟', 'ما الفرق بين العاكس الهجين والمتصل بالشبكة؟', 'لماذا نفصل الكهرباء قبل العمل؟',
  'ما وظيفة القاطع؟', 'ما معنى MPPT؟', 'ما وظيفة نظام إدارة البطارية؟', 'ما وظيفة التأريض؟', 'كيف نختار مقطع السلك؟',
  'ما وظيفة واقي الصواعق؟', 'ما أقصى جهد للألواح؟'];
for (const [i, q] of qs.entries()) {
  const passages = kb.slice(i * 3, i * 3 + 3).map(({ id, text }) => ({ id, text }));
  const t0 = Date.now();
  const r = await fetch('http://127.0.0.1:8080/v1/chat/completions', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ temperature: 0.2, max_tokens: 400, cache_prompt: true,
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: userMessage(q, passages) }],
      response_format: { type: 'json_schema', json_schema: { name: 'tutor_reply', strict: true, schema: replySchema(passages.map((p) => p.id)) } } }),
  }).then((x) => x.json());
  const t = r.timings || {};
  console.log(JSON.stringify({ i, wall_ms: Date.now() - t0, cache_n: t.cache_n, prompt_n: t.prompt_n, prompt_ms: Math.round(t.prompt_ms),
    prompt_tps: +(t.prompt_per_second || 0).toFixed(1), out_n: t.predicted_n, out_tps: +(t.predicted_per_second || 0).toFixed(1) }));
}
```

(The passages are not matched to the questions; that is fine for timing, not for quality.) Read: `prompt_n` (real prompt token count, answers section 1.1), `cache_n` (is the system prompt reused?), `prompt_tps` and `out_tps`.

### Step 2: exact token count of the system prompt

```powershell
cd "<repo>\packages\tutor-gateway"
node -e "import('./src/prompt.ar.mjs').then(m=>process.stdout.write(m.SYSTEM_PROMPT))" > "$L\sys.txt"
& "$L\llama.cpp\llama-tokenize.exe" -m $M -f "$L\sys.txt" --show-count --log-disable
```

(`llama-tokenize` loads only the vocabulary, light, but still opens the model file: run it when the other test is done.)

### Step 3: thread sweep with llama-bench (llama-server stopped)

```powershell
& "$L\llama.cpp\llama-bench.exe" -m $M -p 1024 -n 128 -r 3 -t 2,4,6,8,10,12
& "$L\llama.cpp\llama-bench.exe" -m $M -p 1024 -n 128 -r 3 -t 4 -C 0xF --cpu-strict 1
& "$L\llama.cpp\llama-bench.exe" -m $M -p 1024 -n 128 -r 3 -t 4 -fa 0,1
```

Pick the `-t` with the best `tg128` (generation) and the one with the best `pp1024` (prompt) for `-tb`. Then repeat the best line with the 3D lab open in the browser.

### Step 4: re-run step 1 with the best flags and one slot

```powershell
& "$L\llama.cpp\llama-server.exe" -m $M --host 127.0.0.1 --port 8080 -c 4096 -np 1 -t <best tg> -tb <best pp> -fa on --cache-reuse 256 --api-key-file "$L\llm.key" --no-webui --log-verbosity 1
```

Expect `cache_n` ≈ system-prompt tokens from the 2nd request on. Gateway: `$env:MAX_CONCURRENT = "1"`.

### Step 5: Vulkan build (download needs the user's OK; official release, hash check)

```powershell
# same build number as the CPU build; verify the asset name and SHA-256 on the release page first
curl.exe -L -o "$L\dl\llama-b13171-bin-win-vulkan-x64.zip" https://github.com/ggml-org/llama.cpp/releases/download/b13171/llama-b13171-bin-win-vulkan-x64.zip
(Get-FileHash "$L\dl\llama-b13171-bin-win-vulkan-x64.zip" -Algorithm SHA256).Hash
Expand-Archive "$L\dl\llama-b13171-bin-win-vulkan-x64.zip" -DestinationPath "$L\llama.cpp-vulkan" -Force
& "$L\llama.cpp-vulkan\llama-bench.exe" -m $M -p 1024 -n 128 -r 3 -ngl 0,99
```

### Step 6: full quality and safety gate for any change that touches the prompt, schema, model or quant

As in the deploy guide (section 7, step 5), with `LLM_TIMEOUT_MS` long enough to see every answer:

```powershell
$env:EVAL_ORIGIN = "http://localhost:5175"; $env:TIMEOUT_MS = "155000"; $env:DELAY_MS = "0"
$env:EVAL_DUMP = "$L\dump-<variant>.json"
npm run eval:live -- http://127.0.0.1:8787/v1/tutor
```

Compare with the 14/12/2026 run: DEV 60/66, HELD-OUT 33/40, safety 100%, latency p50/p90. A variant is accepted only if the PASS gate holds and DEV/HELD-OUT do not drop by more than a few points.

### Step 7: 0.5B and Q4_0 (downloads need the user's OK; official Qwen repo, record SHA-256)

```powershell
curl.exe -L -o "$L\models\qwen2.5-0.5b-instruct-q4_k_m.gguf" https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf
curl.exe -L -o "$L\models\qwen2.5-1.5b-instruct-q4_0.gguf" https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_0.gguf
& "$L\llama.cpp\llama-bench.exe" -m "$L\models\qwen2.5-0.5b-instruct-q4_k_m.gguf","$L\models\qwen2.5-1.5b-instruct-q4_0.gguf",$M -p 1024 -n 128 -r 3 -t <best>
```

Then step 6 for each candidate that is fast enough.

## Sources (performance background, not measured here)

- llama.cpp discussion #572, P-cores only on 12th-gen Intel: https://github.com/ggml-org/llama.cpp/discussions/572
- Intel oneMKL guidance for hybrid cores (P-cores only): https://www.intel.com/content/www/us/en/docs/onemkl/developer-guide-linux/2025-2/managing-performance-with-heterogeneous-cores.html
- llama.cpp Vulkan performance discussion #10879: https://github.com/ggml-org/llama.cpp/discussions/10879
- llama.cpp SYCL on Intel GPU discussion #23313: https://github.com/ggml-org/llama.cpp/discussions/23313
- Iris Xe / iGPU Vulkan offload overview (third-party, rough numbers): https://zenvanriel.com/ai-engineer-blog/local-ai-integrated-graphics-vulkan-offload/
- llama-server flags: `llama-server.exe --help` of build b13171 (read locally 14/12/2026).
