# Pilot analysis script (RQ1, RQ2, RQ4, RQ6; RQ3 and RQ5 from the paper counts)

`analyze.mjs` computes the pre-registered analysis of
[docs/proposal/10-pilot-protocol.md](../../docs/proposal/10-pilot-protocol.md), section 10,
from the pseudonymised statistics export made by [`export.sql`](export.sql). Node built-ins
only (Node 20 or later), no network, no npm packages, deterministic: the same export always
gives the same report.

It writes four files:

| File | Contents |
|---|---|
| `results.json` | Every number (counts and statistics only, never a learner key) |
| `report.en.md` | Report in English |
| `report.ar.md` | Report in Arabic (فصحى) |
| `q22.txt` | The exact numbers for EOI Q22 ("after Pilot 0" version), the filled answer, its word count against the 50–150 limit, and how many words are left for the qualitative findings |

**No names, ever.** The export holds class codes and seat numbers (1–60) only. The
card-to-name list stays sealed at the school and never reaches the person running this
script. Nobody types a name into the checklist file. If a name is found anywhere in the data,
stop, delete the file and tell the project lead.

## Freeze before data collection

The protocol must be frozen before the first pilot day (Pilot 0: 3/1–14/1/2027) and must
not change after data collection begins. **This script and `export.sql` are part of the
analysis plan and are frozen with it**: commit them, record the git commit id in the protocol
(section 10, item 9) and in the report (the `[COMMIT]` line), and do not edit them after
3/1/2027. Any later change is listed in the "deviations" section of the pilot report, with the
reason, and the report also gives the numbers from the frozen version.

## Who does what

| Step | Who | When |
|---|---|---|
| Mark every college or dry-run class as a test class; process all withdrawals (`withdraw_learner`) | Data lead | Before the export |
| Run `export.sql`, run the script | Data lead (the only person with the database service role) | 14/1/2027 after the last session (provisional), then 15/1/2027 after the data close (final) |
| Type the paper counts into the checklist file (no names) | Trainer, checked by the data lead | 14/1/2027–15/1/2027 |
| Check the report against the protocol, decide the Q22 wording, write the qualitative findings | Project lead | 15/1/2027–20/1/2027 |
| Paste Q22, run `python scripts/check-eoi-limits.py` | Project lead | Before the EOI submission on 24/1/2027 |

The protocol's data close is Fri 15/1/2027 (section 9), so the run on 14/1/2027 is a
provisional check only (late offline uploads can still arrive). Only the 15/1/2027 run is
reported.

## Step by step (14/1/2027 and 15/1/2027)

### 1. Export (data lead only)

`export.sql` is **read-only**: it runs in a `READ ONLY` transaction, so PostgreSQL refuses any
write. It exports class learners only (class code and learner number), never test classes,
session ids, device data, cohort names or governorates; gender only for 18+.

```
psql "$DATABASE_URL" -X -q --csv -v ON_ERROR_STOP=1 -f scripts/pilot-analysis/export.sql -o scripts/pilot-analysis/data/pilot0-export.csv
```

In the Supabase SQL editor: select only the `select ... ;` statement of `export.sql`, press
"Run selected", then "Download CSV", and save it as
`scripts/pilot-analysis/data/pilot0-export.csv`.

`scripts/pilot-analysis/data/` is gitignored: **real exports and results stay there and never
enter git.** Keep the folder off shared drives and delete the export when the report is final;
the learner number must never be published.

### 2. Checklist (paper counts, no names)

Copy `fixtures/synthetic-checklist.json` to `data/pilot0-checklist.json`, delete the
`SYNTHETIC` line, and type in the counts from the trainer checklist, session log and feedback
forms: `school`, `invited`, `consented`, `participants`, `age15to17`, `age18to24`, `girls`,
`boys`, `under18Postponed` (true if the ethics committee's written decision
had not arrived), `sessionsPlanned`, `sessionsDelivered`, `minutesLost`,
`feedback.responses`, `feedback.usefulAgree`, `feedback.safeAgree`,
`safeguardingIncidents`. Leave out what is not known.

### 3. Run

```
node scripts/pilot-analysis/analyze.mjs scripts/pilot-analysis/data/pilot0-export.csv --checklist scripts/pilot-analysis/data/pilot0-checklist.json --cohorts BGD-24A7,BGD-24B3 --outdir scripts/pilot-analysis/data/out
```

- `--outdir DIR` writes the four files above and prints `q22.txt`.
- `--cohorts A,B` keeps only these class codes (the pilot classes; use the real codes).
- `--checklist FILE` adds the paper counts (sample, RQ3, RQ5, Q22 `[N]`, `[n]`, `[x]`).
- `--out FILE` / `--json FILE` write only the English report / the JSON (older usage).
- Exit code 2 means the filled Q22 is outside 50–150 words.

### 4. Q22

Open `data/out/q22.txt`. It lists `[SCHOOL]`, `[N]`, `[n]`, `[x]`, `[PRE]`, `[POST]`, `[g]`,
`[p]` and the paired count, and the filled Q22 text taken from
`docs/proposal/12-eoi-form-answers.md`. The rules it applies:

- fewer than 5 paired learners: nothing is filled; use the "today" version of Q22;
- `[n]` of 1–4 is written "fewer than 5"; 0, or `under18Postponed`, gives the "aged 18 to 24"
  wording plus the postponement sentence (protocol section 11);
- `[x]` is not shown if the girls or the boys count is 1–4;
- if the post-test mean is not above the pre-test mean, "rose from" becomes "did not rise";
- if the pre-registered threshold (protocol 10.8) is not met, it warns against the word
  "promising";
- if fewer trainees have both tests than took part, it adds "N trainees had both tests".

Write the qualitative findings into the `[QUALITATIVE ...]` slot within the word room shown,
paste the answer, update its `Counted:` line, and run `python scripts/check-eoi-limits.py`.

## Synthetic data and tests

`fixtures/` holds **SYNTHETIC data only** (hand-designed, no real person, class or school; the
class codes start with `SYNTHETIC-`, and the reports carry a SYNTHETIC banner):
`synthetic-pilot.json`, `synthetic-pilot.csv` (as psql writes it) and
`synthetic-checklist.json`, made by `fixtures/make-synthetic.mjs`. Every expected number is
worked out by hand in `synthetic.test.mjs` (for example the exact Wilcoxon p = 6/1024 with tied
ranks). `sample-data.json` is an older fake quiz-only sample. Never report any of these numbers.

```
node scripts/pilot-analysis/analyze.mjs scripts/pilot-analysis/fixtures/synthetic-pilot.csv --checklist scripts/pilot-analysis/fixtures/synthetic-checklist.json --outdir <a scratch folder>
node --test scripts/pilot-analysis/
```

`export-sql.test.mjs` runs `export.sql` on PostgreSQL (PGlite) with every migration of
`packages/impact-backend` applied and checks that its rows go through the script; it is
skipped if PGlite is not installed (`npm install` at the repo root).

## Rules applied (protocol sections 6, 8 and 10)

1. Rows of test classes (`cohorts.is_test = true`) are dropped (already by `export.sql`; the
   script drops and counts them in older exports).
2. Rows without a class code or learner number cannot be paired and are dropped. Quiz rows
   whose total is not 8, or with a score outside 0–8, are dropped and counted.
3. A learner is the pair (class code, learner number), across sessions, days and devices.
4. **Pre** = the learner's first pre-test; **post** = the first post-test taken at or after
   that pre-test. Order is `created_at`, then the row id. Later pre-tests and retakes are
   ignored; learners with more than one are flagged and counted.
5. A learner with a pre-test but no post-test at or after it is a **dropout**. A post-test
   with no pre-test is counted and not analysed.
6. Age band and gender come from the session of the first pre-test. Gender is used only for
   18+ (under-18s are never asked).
7. RQ2: per scenario, each learner's first and last recorded attempt. RQ6: each learner's
   first answered check per item.
8. **k = 5:** a group of 1–4 learners shows no numbers; if only one group in a table is that
   small, the smallest other group is hidden too, so the published total cannot reveal it
   (protocol 10.10). The whole RQ1 table, and Q22, are suppressed under 5 paired learners.

## What the report shows

| Output | Meaning |
|---|---|
| n paired | Learners with both a pre-test and a post-test under rule 4 |
| Pre / post mean % (95% CI) | Mean percent correct (score / 8 × 100), percentile bootstrap CI (B = 10000, seed 20270103) |
| Mean / median paired gain | Post % − pre %, in percentage points (each question is 12.5 points), with bootstrap CIs |
| Wilcoxon signed-rank | Two-sided, zero differences dropped, mid-ranks for ties. The p-value is **exact** (full sign-flip distribution given the mid-ranks), valid for small samples with ties. A tie-corrected normal approximation is shown for reference only |
| Rank-biserial r | (W+ − W−) / (W+ + W−) |
| Cohen's d_z | Mean gain / SD of gains (reference only) |
| Mean normalised gain g | Mean over learners of (post − pre) / (100 − pre); learners with pre = 100% are left out and counted. The class-average g is shown for reference |
| Mastery | Share with post-test ≥ 7 of 8 (≥ 80%) |
| "Promising" threshold | Protocol 10.8: median gain > 0 with its bootstrap 95% CI above 0, **and** mean g ≥ 0.3 |
| RQ2 | Per scenario: learners, first-try success on the first and on the last attempt, median hints, median seconds; first attempts by age band |
| RQ6 | Per item: share correct on the first try |
| RQ3, RQ5 | From the checklist file: sessions delivered / planned, minutes lost, feedback "useful" and "felt safe" (shown only with ≥ 5 forms) |

This is a single-group pre/post feasibility pilot: the numbers cannot show cause and effect.
