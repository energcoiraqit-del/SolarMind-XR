-- SolarMind-XR: verified-only rates in the public totals (17/12/2026)
-- ----------------------------------------------------------------------------
-- Seventh migration. Apply AFTER 20261128000000_impact_stats.sql,
-- 20261212000000_lab_training_stats.sql, 20261213000000_hardening.sql,
-- 20261214000000_withdrawal_and_lockout.sql,
-- 20261215000000_cohort_name_guard.sql and 20261216000000_stats_integrity.sql.
-- No earlier file is edited.
--
-- Follow-up to D1 (stats integrity). 20261216000000 added verified.{trainees,
-- byAgeBand, scenariosSolved, itemsUnderstood}, but the RATES were still
-- computed over every session, including self-registered ones without a
-- class code. Anyone with the public anon key can open such sessions, so a
-- script could move femalePct, firstTryPct, quiz averages and the item-check
-- rate. get_public_stats_v2() keeps its signature and every key it returned
-- before, unchanged in meaning; the `verified` object now ALSO carries:
--
--   verified.genderReported   class sessions that answered the gender question
--   verified.femalePct        female / genderReported, class sessions only.
--                             Same rule as femalePct: under-18s are never asked
--                             (register_lab_session stores gender = null for
--                             15-17), so they are outside the denominator.
--   verified.firstTryPct      first-try share of scenarios solved in class
--                             sessions (>= 5 class solvers).
--   verified.quiz             { preCount, postCount, preAvgPct, postAvgPct,
--                               pairedCount, gainPct } over class sessions.
--                             Pairing and gain were already class-only
--                             (numbered learners), so pairedCount and gainPct
--                             equal quiz.pairedCount and quiz.gainPct.
--   verified.itemChecks       { answered, firstTryPct } over class sessions.
--
-- Same k = 5 suppression as the all-session figures. Verified = registered
-- with a valid, active, non-test class code (cohort_code is not null; test
-- classes are excluded in `ses`).
--
-- Same security model: SECURITY DEFINER, search_path = '', every name
-- schema-qualified (public.*). Grants are restated exactly as they were.
-- ----------------------------------------------------------------------------

-- Identical to 20261216000000_stats_integrity.sql section 3, plus the verified
-- counters in `s`, `vr`, `q` and `vit`, the `vpre`/`vpost` steps and the new
-- keys inside 'verified'. Every earlier key and its meaning is unchanged.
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
        count(*) filter (where gender = 'female') as female,
        -- Gender is null for 15-17 (never asked), so they never enter these.
        count(*) filter (where cohort_code is not null and gender is not null) as v_gender_reported,
        count(*) filter (where cohort_code is not null and gender = 'female') as v_female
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
      select
        count(*) as solved,
        count(distinct res.session_id) as solvers,
        count(*) filter (where res.solved_first_try) as first_try
      from res join vses on vses.id = res.session_id
    ),
    q as (
      select qr.*,
        ses.learner_no is not null as numbered,
        ses.cohort_code is not null as verified,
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
    -- The same, class sessions only. A learner key is either cohort#number
    -- (always a class) or a session id, so it is verified or not as a whole.
    vpre as (
      select distinct on (learner) learner, 100.0 * score / total as pct
      from q where phase = 'pre' and verified order by learner, created_at asc, id asc
    ),
    vpost as (
      select distinct on (learner) learner, 100.0 * score / total as pct
      from q where phase = 'post' and verified order by learner, created_at asc, id asc
    ),
    -- Gain: the first post-test taken at or after the learner's first pre-test.
    -- Numbered learners only, so it is already class-only.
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
        count(distinct i.session_id) as learners,
        count(*) filter (where i.check_correct is not null) as checks,
        count(*) filter (where i.check_correct) as checks_right,
        count(distinct i.session_id) filter (where i.check_correct is not null) as checkers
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
      'itemsUnderstood', case when vit.learners >= 5 or vit.items = 0 then vit.items end,
      'genderReported', s.v_gender_reported,
      'femalePct', case when s.v_gender_reported >= 5 then round(100.0 * s.v_female / s.v_gender_reported, 1) end,
      'firstTryPct', case when vr.solvers >= 5 and vr.solved > 0 then round(100.0 * vr.first_try / vr.solved, 1) end,
      'quiz', json_build_object(
        'preCount', case when (select count(*) from vpre) >= 5 then (select count(*) from vpre) end,
        'postCount', case when (select count(*) from vpost) >= 5 then (select count(*) from vpost) end,
        'preAvgPct', case when (select count(*) from vpre) >= 5 then (select round(avg(pct), 1) from vpre) end,
        'postAvgPct', case when (select count(*) from vpost) >= 5 then (select round(avg(pct), 1) from vpost) end,
        'pairedCount', case when (select count(*) from paired) >= 5 then (select count(*) from paired) end,
        'gainPct', case when (select count(*) from paired) >= 5 then (select round(avg(gain), 1) from paired) end
      ),
      'itemChecks', json_build_object(
        'answered', case when vit.checkers >= 5 or vit.checks = 0 then vit.checks end,
        'firstTryPct', case when vit.checkers >= 5 and vit.checks > 0 then round(100.0 * vit.checks_right / vit.checks, 1) end
      )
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
  'Public lab totals (aggregates only, k = 5). Headline = verifiedTrainees: lab sessions registered with a valid, active, non-test class code. trainees INCLUDES unverified, self-registered opt-in sessions without a class code (unverifiedTrainees) and is kept only for compatibility; do not report it as reach. verified.* repeats the main figures AND rates (femalePct, firstTryPct, quiz, itemChecks) for class sessions only; report those rates, not the all-session ones.';

-- Privileges (unchanged; restated) ---------------------------------------------
revoke execute on function public.get_public_stats_v2() from public;
grant execute on function public.get_public_stats_v2() to anon, authenticated;
