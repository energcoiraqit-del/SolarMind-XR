-- SolarMind-XR: honest headline number and a bounded attempt log (16/12/2026)
-- ----------------------------------------------------------------------------
-- Sixth migration. Apply AFTER 20261128000000_impact_stats.sql,
-- 20261212000000_lab_training_stats.sql, 20261213000000_hardening.sql,
-- 20261214000000_withdrawal_and_lockout.sql and
-- 20261215000000_cohort_name_guard.sql. No earlier file is edited.
--
-- Fixes (internal security review of 14/12/2026):
--
--   D1. The public headline number is VERIFIED trainees only.
--       Anyone with the public anon key can open lab sessions without a class
--       code (up to 300 a minute), so `trainees` can be inflated by a script.
--       get_public_stats_v2() keeps its signature and every key it returned
--       before (nothing that reads it breaks), and now also returns:
--         - 'headline': 'verifiedTrainees'  (the key a report must show first);
--         - 'unverifiedTrainees'            (self-registered, no class code);
--         - 'verified': { trainees, byAgeBand, scenariosSolved,
--                         itemsUnderstood } (the same figures, class sessions
--                         only, same k = 5 suppression).
--       Definitions (also stored as the function comment):
--         - verifiedTrainees = lab sessions registered with a valid, active,
--           non-test class code. A class closed later (active = false) still
--           counts: the code was valid when the learner joined.
--         - trainees = verifiedTrainees + unverifiedTrainees. It INCLUDES
--           self-registered opt-in sessions without a class code, which
--           cannot be verified. Kept only for compatibility; never report it
--           as the reach of the programme.
--       byGovernorate was already class-only (the governorate comes from the
--       class code). Quiz gain was already class-only (numbered learners).
--
--   D2. cohort_attempts cannot grow without limit.
--       - A code that could never be a class code (outside the cohorts.code
--         rule ^[A-Z0-9-]{4,32}$ after trim and upper case) returns null at
--         once and writes no row.
--       - Global cap: when 600 or more unknown-code lookups (all prefixes
--         together) were recorded in the last 10 minutes, every further
--         UNKNOWN code is refused (54000) until the window passes. Random
--         prefixes therefore cannot add rows without limit: at most 600 rows
--         per 10 minutes, whatever the prefix. The per-prefix limit (30 per
--         10 minutes) stays.
--       - Valid, active class codes are still ALWAYS accepted, before any
--         limit is checked (fourth migration), so a flood cannot block a
--         real class. During a flood a trainee who mistypes a code sees
--         "try again later" instead of "unknown code".
--       - Old rows: kept for 1 hour (was 1 day; only the last 10 minutes are
--         ever read). Cleaned on every unknown lookup and once now. The table
--         therefore holds at most about 3 600 rows.
--
--   D5. The two functions re-created here run with search_path = '' and
--       schema-qualified names (public.*; built-ins resolve from pg_catalog,
--       which PostgreSQL always searches first).
--
-- Not done here (follow-up): an allow-list of the real item ids in
-- record_item. The 26 item ids live only in the lab source
-- (packages/lab/src/content/*/items.ts), not in the database, and that list
-- is still changing; a database copy would have to be kept in step with each
-- lab release. Do it in a later migration once the item list is frozen.
--
-- Same security model: RLS on, no policies, no table privileges for the public
-- roles, only SECURITY DEFINER functions. Nothing personal is stored. Grants
-- are restated exactly as they already were.
-- ----------------------------------------------------------------------------

-- 1. Attempt log: index for the global window, and a one-time clean-up --------
create index cohort_attempts_created_idx on public.cohort_attempts (created_at);

delete from public.cohort_attempts where created_at < now() - interval '1 hour';

comment on table public.cohort_attempts is
  'One row per lookup of an unknown class code: governorate prefix and time only (no code, no IP, no device data). Kept 1 hour. Limits: 30 per prefix and 600 in total per 10 minutes.';

-- 2. cohort_lookup: global cap, format check, shorter retention ---------------
create or replace function public.cohort_lookup(p_code text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_code   text := upper(trim(coalesce(p_code, '')));
  v_prefix text;
  v_found  text;
begin
  if v_code = '' then
    return null;
  end if;

  -- A valid, active class code is returned at once, whatever the counters say.
  select c.code into v_found from public.cohorts c where c.code = v_code and c.active;
  if v_found is not null then
    return v_found;
  end if;

  -- Cannot be a class code at all (cohorts.code rule): no row, no oracle.
  if v_code !~ '^[A-Z0-9-]{4,32}$' then
    return null;
  end if;

  v_prefix := left(v_code, 3);

  delete from public.cohort_attempts a where a.created_at < now() - interval '1 hour';

  if (
    select count(*) from public.cohort_attempts a
    where a.prefix = v_prefix and a.created_at > now() - interval '10 minutes'
  ) >= 30 then
    raise exception 'too many class code attempts, try again later' using errcode = '54000';
  end if;

  if (
    select count(*) from public.cohort_attempts a
    where a.created_at > now() - interval '10 minutes'
  ) >= 600 then
    raise exception 'too many class code attempts, try again later' using errcode = '54000';
  end if;

  insert into public.cohort_attempts (prefix) values (v_prefix);
  return null;
end;
$$;

-- 3. Public totals: verified trainees are the headline -------------------------
-- Identical to 20261215000000_cohort_name_guard.sql section 3, plus the
-- `vses`, `vr` and `vit` steps and the keys 'headline', 'unverifiedTrainees'
-- and 'verified'. Every earlier key and its meaning is unchanged.
create or replace function public.get_public_stats_v2()
returns json
language sql
stable
security definer
set search_path = ''
as $$
  with
    -- Sessions of test classes (college usability tests, dry runs) are never counted.
    ses as (
      select t.* from public.trainee_sessions t
      where t.app = 'lab'
        and not exists (select 1 from public.cohorts c where c.code = t.cohort_code and c.is_test)
    ),
    -- Verified: registered with a valid, active, non-test class code.
    vses as (
      select * from ses where ses.cohort_code is not null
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
      select r.* from public.scenario_results r join ses on ses.id = r.session_id
      where r.scenario_id in ('s1', 's2', 's3', 's4', 's5')
    ),
    r as (
      select
        count(*) as solved,
        count(distinct session_id) as solvers,
        count(*) filter (where solved_first_try) as first_try
      from res
    ),
    vr as (
      select count(*) as solved
      from res join vses on vses.id = res.session_id
    ),
    q as (
      select qr.*,
        ses.learner_no is not null as numbered,
        case when ses.learner_no is not null then ses.cohort_code || '#' || ses.learner_no
             else ses.id::text end as learner
      from public.quiz_results qr join ses on ses.id = qr.session_id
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
      from public.items_understood i join ses on ses.id = i.session_id
    ),
    vit as (
      select
        count(*) as items,
        count(distinct i.session_id) as learners
      from public.items_understood i join vses on vses.id = i.session_id
    ),
    bands as (
      select b.band,
        (select count(*) from ses where ses.age_band = b.band) as n,
        (select count(*) from vses where vses.age_band = b.band) as vn
      from (values ('15-17'), ('18-24'), ('25+')) as b(band)
    ),
    gov as (
      select governorate, count(*) as n from ses where governorate is not null group by governorate
    )
  select json_build_object(
    'source', 'lab',
    -- The number to report first. `trainees` includes unverified opt-in sessions.
    'headline', 'verifiedTrainees',
    'trainees', s.trainees,
    'verifiedTrainees', s.verified,
    'unverifiedTrainees', s.trainees - s.verified,
    'verified', json_build_object(
      'trainees', s.verified,
      'byAgeBand', (select json_object_agg(band, case when vn = 0 or vn >= 5 then vn end) from bands),
      'scenariosSolved', vr.solved,
      'itemsUnderstood', case when vit.learners >= 5 or vit.items = 0 then vit.items end
    ),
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
  from s, r, vr, it, vit;
$$;

comment on function public.get_public_stats_v2() is
  'Public lab totals (aggregates only, k = 5). Headline = verifiedTrainees: lab sessions registered with a valid, active, non-test class code. trainees INCLUDES unverified, self-registered opt-in sessions without a class code (unverifiedTrainees) and is kept only for compatibility; do not report it as reach. verified.* repeats the main figures for class sessions only.';

-- 4. Privileges (unchanged; restated) ----------------------------------------------
-- Internal helper: nobody but the owner (register_lab_session and check_cohort
-- call it as SECURITY DEFINER functions).
revoke execute on function public.cohort_lookup(text) from public, anon, authenticated;

revoke execute on function public.get_public_stats_v2() from public;
grant execute on function public.get_public_stats_v2() to anon, authenticated;
