-- SolarMind-XR: pseudonymised pilot export for scripts/pilot-analysis/analyze.mjs
-- ----------------------------------------------------------------------------
-- READ-ONLY. This file only reads. It runs inside a READ ONLY transaction, so
-- PostgreSQL refuses any write, even by mistake. It never changes a table.
--
-- Run by the data lead only, after the data close (protocol section 9), with
-- the database owner / service role (the tables have no public access):
--
--   psql "$DATABASE_URL" -X -q --csv -v ON_ERROR_STOP=1 \
--     -f scripts/pilot-analysis/export.sql \
--     -o scripts/pilot-analysis/data/pilot0-export.csv
--
-- (scripts/pilot-analysis/data/ is gitignored: the export never enters git.)
-- In the Supabase SQL editor: select the SELECT statement only (from "select"
-- to the semicolon before "commit"), press "Run selected", then "Download CSV".
--
-- What leaves the database (one row per record, "long" format):
--   record           'quiz' | 'scenario' | 'item'
--   row_id           the row's own id (quiz / scenario), for a stable order;
--                    null for items (they have no id)
--   cohort_code      class code (no school or person name)
--   is_test          always false here: test classes are filtered out below;
--                    kept so older exports and the script stay compatible
--   learner_no       seat number 1-60 from the paper card (never a name)
--   age_band         15-17 / 18-24 / 25+
--   gender           only for 18+ (under-18s are never asked); else empty
--   phase, score, total                       quiz rows
--   scenario_id, solved_first_try, hints, seconds   scenario rows (s1-s5)
--   item_id, check_correct                    item rows
--   created_at       UTC, microseconds, ISO 8601
--
-- What never leaves: session ids, erase hashes, app version, locale,
-- governorate, cohort names, rows without a class code and learner number
-- (explore mode, adult opt-in: they cannot be paired and are not pilot data),
-- and rows of test classes (cohorts.is_test: college tests, dry runs).
-- Withdrawals (withdraw_learner) and self-erasures (erase_session) are already
-- deleted from the tables, so they are not exported.
-- ----------------------------------------------------------------------------

start transaction isolation level repeatable read read only;

select
  'quiz'::text                                   as record,
  q.id                                           as row_id,
  t.cohort_code,
  false                                          as is_test,
  t.learner_no,
  t.age_band,
  case when t.age_band = '15-17' then null else t.gender end as gender,
  q.phase,
  q.score,
  q.total,
  null::text                                     as scenario_id,
  null::boolean                                  as solved_first_try,
  null::smallint                                 as hints,
  null::integer                                  as seconds,
  null::text                                     as item_id,
  null::boolean                                  as check_correct,
  to_char(q.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as created_at
from public.quiz_results q
join public.trainee_sessions t on t.id = q.session_id
join public.cohorts c on c.code = t.cohort_code
where t.app = 'lab' and t.learner_no is not null and not c.is_test

union all

select
  'scenario'::text,
  r.id,
  t.cohort_code,
  false,
  t.learner_no,
  t.age_band,
  case when t.age_band = '15-17' then null else t.gender end,
  null::text,
  null::smallint,
  null::smallint,
  r.scenario_id,
  r.solved_first_try,
  r.hints,
  r.duration_s,
  null::text,
  null::boolean,
  to_char(r.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
from public.scenario_results r
join public.trainee_sessions t on t.id = r.session_id
join public.cohorts c on c.code = t.cohort_code
where t.app = 'lab' and t.learner_no is not null and not c.is_test
  and r.scenario_id in ('s1', 's2', 's3', 's4', 's5')

union all

select
  'item'::text,
  null::bigint,
  t.cohort_code,
  false,
  t.learner_no,
  t.age_band,
  case when t.age_band = '15-17' then null else t.gender end,
  null::text,
  null::smallint,
  null::smallint,
  null::text,
  null::boolean,
  null::smallint,
  null::integer,
  i.item_id,
  i.check_correct,
  to_char(i.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
from public.items_understood i
join public.trainee_sessions t on t.id = i.session_id
join public.cohorts c on c.code = t.cohort_code
where t.app = 'lab' and t.learner_no is not null and not c.is_test

order by record, created_at, row_id, item_id;

commit;
