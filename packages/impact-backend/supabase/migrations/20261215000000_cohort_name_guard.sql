-- SolarMind-XR: the class label must never hold a personal name (15/12/2026)
-- ----------------------------------------------------------------------------
-- Fifth migration. Apply AFTER 20261128000000_impact_stats.sql,
-- 20261212000000_lab_training_stats.sql, 20261213000000_hardening.sql and
-- 20261214000000_withdrawal_and_lockout.sql. No earlier file is edited.
--
-- Fix (privacy review, DPIA v0.3 sections 3 and 5, 14/12/2026):
--   public.cohorts.name was free text up to 120 characters, so a school,
--   teacher or student name could be typed into it. From now on it is a short
--   code-like label only:
--     - Latin letters, digits, space, dash (-) and slash (/, for numeric dates
--       such as 1/2027);
--     - 1 to 40 characters, no space at the start or end.
--   Examples that pass: 'BGD class A 1/2027', 'Pilot 1', 'NJF-2027-B'.
--   A check cannot recognise every name, so the column comment states the rule
--   for the programme team as well.
--
-- Also (coordinator, 14/12/2026): test classes.
--   cohorts.is_test marks a class used for college usability tests or dry
--   runs. Its sessions are never counted as trainees: get_public_stats_v2()
--   and the older get_public_stats() now leave them out. Signatures, security
--   settings (SECURITY DEFINER, search_path = public) and grants are unchanged.
--   The data lead marks a class as a test class with:
--     update public.cohorts set is_test = true where code = 'BGD-XXXX';
--
-- Existing rows: if every current label already fits, the check is added and
-- validated at once. If some do not, the check is added NOT VALID (it applies
-- to every new or edited row straight away) and a NOTICE says how many rows to
-- rename. After renaming them, the data lead runs:
--   alter table public.cohorts validate constraint cohorts_name_code_label;
--
-- Same security model: nothing about anon/authenticated privileges changes.
-- The functions are re-created in place; their grants are restated as they
-- already were.
-- ----------------------------------------------------------------------------

-- 1. Class label guard -------------------------------------------------------------
do $$
declare
  v_bad integer;
begin
  select count(*) into v_bad
  from public.cohorts
  where not (name ~ '^[A-Za-z0-9/-]([A-Za-z0-9 /-]{0,38}[A-Za-z0-9/-])?$');

  if v_bad = 0 then
    alter table public.cohorts
      add constraint cohorts_name_code_label
      check (name ~ '^[A-Za-z0-9/-]([A-Za-z0-9 /-]{0,38}[A-Za-z0-9/-])?$');
  else
    alter table public.cohorts
      add constraint cohorts_name_code_label
      check (name ~ '^[A-Za-z0-9/-]([A-Za-z0-9 /-]{0,38}[A-Za-z0-9/-])?$') not valid;
    raise notice 'cohorts.name: % existing label(s) do not fit the new rule (letters, digits, space, dash, slash; at most 40 characters; no personal names). Rename them, then run: alter table public.cohorts validate constraint cohorts_name_code_label;', v_bad;
  end if;
end
$$;

comment on column public.cohorts.name is
  'Short code-like class label only (Latin letters, digits, space, dash, slash; 1-40 characters), for example ''BGD class A 1/2027''. Must NEVER contain a personal name: no student, teacher, trainer or school name. Managed by the programme team only.';

-- 2. Test classes ---------------------------------------------------------------
alter table public.cohorts add column is_test boolean not null default false;

comment on column public.cohorts.is_test is
  'True for college usability tests / dry runs: sessions with this class code are never counted as trainees in the public statistics.';

-- 3. Public totals without test classes -------------------------------------------
-- Identical to 20261213000000_hardening.sql section 6, except the `ses` step.
create or replace function public.get_public_stats_v2()
returns json
language sql
stable
security definer
set search_path = public
as $$
  with
    -- Sessions of test classes (college usability tests, dry runs) are never counted.
    ses as (
      select t.* from trainee_sessions t
      where t.app = 'lab'
        and not exists (select 1 from cohorts c where c.code = t.cohort_code and c.is_test)
    ),
    s as (
      select
        count(*) as trainees,
        count(*) filter (where cohort_code is not null) as verified,
        count(*) filter (where gender is not null) as gender_reported,
        count(*) filter (where gender = 'female') as female
      from ses
    ),
    res as (
      select r.* from scenario_results r join ses on ses.id = r.session_id
      where r.scenario_id in ('s1', 's2', 's3', 's4', 's5')
    ),
    r as (
      select
        count(*) as solved,
        count(distinct session_id) as solvers,
        count(*) filter (where solved_first_try) as first_try
      from res
    ),
    q as (
      select qr.*,
        ses.learner_no is not null as numbered,
        case when ses.learner_no is not null then ses.cohort_code || '#' || ses.learner_no
             else ses.id::text end as learner
      from quiz_results qr join ses on ses.id = qr.session_id
    ),
    -- Per learner: the FIRST pre-test and the FIRST post-test, as a percentage.
    -- Retakes never replace them.
    pre as (
      select distinct on (learner) learner, numbered, created_at, 100.0 * score / total as pct
      from q where phase = 'pre' order by learner, created_at asc, id asc
    ),
    post as (
      select distinct on (learner) learner, numbered, created_at, 100.0 * score / total as pct
      from q where phase = 'post' order by learner, created_at asc, id asc
    ),
    -- Gain: the first post-test taken at or after the learner's first pre-test.
    post_after_pre as (
      select distinct on (q.learner) q.learner, 100.0 * q.score / q.total as pct
      from q join pre on pre.learner = q.learner
      where q.phase = 'post' and pre.numbered and q.created_at >= pre.created_at
      order by q.learner, q.created_at asc, q.id asc
    ),
    paired as (
      select pa.pct - pre.pct as gain
      from pre join post_after_pre pa using (learner)
    ),
    it as (
      select
        count(*) as items,
        count(distinct i.session_id) as learners,
        count(*) filter (where i.check_correct is not null) as checks,
        count(*) filter (where i.check_correct) as checks_right,
        count(distinct i.session_id) filter (where i.check_correct is not null) as checkers
      from items_understood i join ses on ses.id = i.session_id
    ),
    bands as (
      select b.band, (select count(*) from ses where age_band = b.band) as n
      from (values ('15-17'), ('18-24'), ('25+')) as b(band)
    ),
    gov as (
      select governorate, count(*) as n from ses where governorate is not null group by governorate
    )
  select json_build_object(
    'source', 'lab',
    'trainees', s.trainees,
    'verifiedTrainees', s.verified,
    'genderReported', s.gender_reported,
    'femalePct', case when s.gender_reported >= 5 then round(100.0 * s.female / s.gender_reported, 1) end,
    'byAgeBand', (select json_object_agg(band, case when n = 0 or n >= 5 then n end) from bands),
    'scenariosSolved', r.solved,
    'firstTryPct', case when r.solvers >= 5 and r.solved > 0 then round(100.0 * r.first_try / r.solved, 1) end,
    'quiz', json_build_object(
      'preCount', case when (select count(*) from pre) >= 5 then (select count(*) from pre) end,
      'postCount', case when (select count(*) from post) >= 5 then (select count(*) from post) end,
      'preAvgPct', case when (select count(*) from pre) >= 5 then (select round(avg(pct), 1) from pre) end,
      'postAvgPct', case when (select count(*) from post) >= 5 then (select round(avg(pct), 1) from post) end,
      'pairedCount', case when (select count(*) from paired) >= 5 then (select count(*) from paired) end,
      'gainPct', case when (select count(*) from paired) >= 5 then (select round(avg(gain), 1) from paired) end
    ),
    'itemsUnderstood', case when it.learners >= 5 or it.items = 0 then it.items end,
    'itemChecks', json_build_object(
      'answered', case when it.checkers >= 5 or it.checks = 0 then it.checks end,
      'firstTryPct', case when it.checkers >= 5 and it.checks > 0 then round(100.0 * it.checks_right / it.checks, 1) end
    ),
    'byGovernorate', coalesce(
      (select json_agg(json_build_object('code', governorate, 'trainees', n) order by n desc, governorate)
         from gov where n >= 5),
      '[]'::json),
    'otherGovernorates', (select case when sum(n) >= 5 then sum(n) end from gov where n < 5),
    'co2AvoidedKg', null,
    'k', 5,
    'updatedAt', now()
  )
  from s, r, it;
$$;

-- Older public totals (webxr-client): same change, same output.
create or replace function public.get_public_stats()
returns json
language sql
stable
security definer
set search_path = public
as $$
  with
    -- Sessions of test classes (college usability tests, dry runs) are never counted.
    ses as (
      select t.* from trainee_sessions t
      where not exists (select 1 from cohorts c where c.code = t.cohort_code and c.is_test)
    ),
    res as (
      select sr.* from scenario_results sr join ses on ses.id = sr.session_id
    ),
    s as (
      select
        count(*) as trainees,
        count(*) filter (where cohort_code is not null) as verified_trainees,
        count(*) filter (where gender is not null) as gender_reported,
        count(*) filter (where gender = 'female') as female
      from ses
    ),
    best as (
      select session_id, scenario_id, max(mastery) as mastery
      from res
      group by session_id, scenario_id
    ),
    r as (
      select
        count(*) filter (where completed) as scenarios_completed,
        coalesce(sum(co2_avoided_kg), 0) as co2_avoided_kg
      from res
    )
  select json_build_object(
    'trainees', s.trainees,
    'verifiedTrainees', s.verified_trainees,
    'genderReported', s.gender_reported,
    'femalePct', case when s.gender_reported >= 5 then round(100.0 * s.female / s.gender_reported, 1) end,
    'scenariosCompleted', r.scenarios_completed,
    'avgMastery', case when (select count(distinct session_id) from best) >= 5
                       then (select round(avg(mastery), 1) from best) end,
    'co2AvoidedKg', round(r.co2_avoided_kg, 2),
    'updatedAt', now()
  )
  from s, r;
$$;

-- 4. Privileges (unchanged; restated) ----------------------------------------------
revoke execute on function
  public.get_public_stats(),
  public.get_public_stats_v2()
from public;

grant execute on function
  public.get_public_stats(),
  public.get_public_stats_v2()
to anon, authenticated;
