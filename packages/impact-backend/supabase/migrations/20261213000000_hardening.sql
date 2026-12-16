-- SolarMind-XR: hardening before launch (12/12/2026)
-- ----------------------------------------------------------------------------
-- Third migration. Apply AFTER 20261128000000_impact_stats.sql and
-- 20261212000000_lab_training_stats.sql. Neither earlier file is edited.
--
-- Fixes (docs/deploy/02-database-and-hosting.ar.md, section 10):
--   1. record_quiz: the pre/post form has exactly 8 questions; any other total
--      is refused (a client could otherwise send score=1, total=1 = 100%).
--   2. get_public_stats_v2: each learner's FIRST pre-test and FIRST post-test
--      (per class and learner number) are used, so retakes cannot inflate the
--      post average or the gain.
--   3. assert_lab_session: execute revoked from anon and authenticated too
--      (Supabase grants new functions to these roles by default).
--   4. Older public functions:
--        - record_result refuses lab sessions and lab scenario ids (s1-s5), and
--          is no longer callable by visitors (the older webxr-client app is
--          not deployed any more);
--        - register_session is no longer callable by visitors (it created
--          sessions without the age rule);
--        - check_cohort and register_lab_session now share an attempt limit on
--          unknown class codes, so codes cannot be guessed by trial;
--        - register_lab_session refuses an unknown or closed class code for
--          EVERY age (returns false, stores nothing), instead of silently
--          saving an adult's session as "not verified".
--
-- Same security model: RLS on, no policies, no table privileges for the public
-- roles, only SECURITY DEFINER functions. Nothing personal is stored.
-- ----------------------------------------------------------------------------

-- 0. The fixed form length ----------------------------------------------------
-- Must match the number of questions in packages/lab/src/content/ar/checks.ts
-- (`form`). If the form ever changes length, change it here in a NEW migration
-- and in packages/lab/src/telemetry/cohort.ts (QUIZ_FORM_TOTAL).

-- 1. Failed class-code attempts (for the guessing limit) ----------------------
-- One row per lookup of a code that is not a valid, active class. No IP
-- address, no device data, not even the code itself: only the governorate
-- prefix (first 3 characters) so an attack on one prefix does not block the
-- others. Rows older than one day are deleted automatically.

create table public.cohort_attempts (
  id          bigint generated always as identity primary key,
  prefix      text not null check (char_length(prefix) between 1 and 3),
  created_at  timestamptz not null default now()
);

create index cohort_attempts_prefix_idx on public.cohort_attempts (prefix, created_at);

alter table public.cohort_attempts enable row level security;
revoke all on table public.cohort_attempts from public;
revoke all on table public.cohort_attempts from anon, authenticated;

-- Internal: looks up a class code with the attempt limit.
-- * At most 30 unknown-code lookups per prefix in 10 minutes. After that EVERY
--   lookup for that prefix is refused (54000) for a while, valid or not, so the
--   answer cannot leak whether a code exists.
-- * Returns the normalised code of a valid, active class, or null.
create function public.cohort_lookup(p_code text)
returns text
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_code   text := upper(trim(coalesce(p_code, '')));
  v_prefix text := left(upper(trim(coalesce(p_code, ''))), 3);
  v_found  text;
begin
  if v_code = '' then
    return null;
  end if;
  if v_prefix = '' then
    v_prefix := '?';
  end if;

  delete from cohort_attempts where created_at < now() - interval '1 day';

  if (
    select count(*) from cohort_attempts
    where prefix = v_prefix and created_at > now() - interval '10 minutes'
  ) >= 30 then
    raise exception 'too many class code attempts, try again later' using errcode = '54000';
  end if;

  select code into v_found from cohorts where code = v_code and active;
  if v_found is null then
    insert into cohort_attempts (prefix) values (v_prefix);
  end if;
  return v_found;
end;
$$;

-- 2. check_cohort: same answer as before, now with the attempt limit ---------
-- (volatile now, because it records failed attempts; call it with POST.)
create or replace function public.check_cohort(p_code text)
returns boolean
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  return cohort_lookup(p_code) is not null;
end;
$$;

-- 3. register_lab_session: unknown code is refused for every age -------------
-- Same signature and the same rules as the second migration, except:
-- * a non-empty code that is not a valid, active class returns FALSE and
--   stores nothing (for every age; it used to save adults as "not verified"
--   and raise an error for 15-17);
-- * the lookup goes through cohort_lookup (attempt limit).
-- 15-17 without any code is still an error (22023).
create or replace function public.register_lab_session(
  p_id uuid,
  p_age_band text,
  p_gender text default null,
  p_cohort_code text default null,
  p_app_version text default '0.0.0',
  p_locale text default 'ar',
  p_learner_no integer default null
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_given  boolean := p_cohort_code is not null and trim(p_cohort_code) <> '';
  v_cohort text;
  v_learner smallint;
begin
  if p_age_band = '15-17' and not v_given then
    raise exception 'a valid cohort code is required for under-18 trainees' using errcode = '22023';
  end if;

  if p_learner_no is not null and (p_learner_no < 1 or p_learner_no > 60) then
    raise exception 'learner number must be between 1 and 60' using errcode = '22023';
  end if;

  -- Idempotent: a session already stored is accepted again without a lookup.
  if exists (select 1 from trainee_sessions where id = p_id) then
    return true;
  end if;

  if v_given then
    v_cohort := cohort_lookup(p_cohort_code);
    if v_cohort is null then
      return false; -- unknown or closed class: nothing is stored
    end if;
  end if;
  v_learner := case when v_cohort is not null then p_learner_no end;

  if v_cohort is not null then
    if (
      select count(*) from trainee_sessions
      where app = 'lab' and cohort_code = v_cohort and created_at > now() - interval '10 minutes'
    ) >= 120 then
      raise exception 'rate limit exceeded for this class' using errcode = '54000';
    end if;
    if v_learner is not null and (
      select count(*) from trainee_sessions
      where app = 'lab' and cohort_code = v_cohort and learner_no = v_learner
        and created_at > now() - interval '1 hour'
    ) >= 10 then
      raise exception 'rate limit exceeded for this learner number' using errcode = '54000';
    end if;
  elsif (
    select count(*) from trainee_sessions
    where app = 'lab' and cohort_code is null and created_at > now() - interval '1 minute'
  ) >= 300 then
    raise exception 'rate limit exceeded' using errcode = '54000';
  end if;

  insert into trainee_sessions (id, gender, locale, cohort_code, app_version, app, age_band, governorate, learner_no)
  values (
    p_id, case when p_age_band = '15-17' then null else p_gender end, p_locale, v_cohort, p_app_version, 'lab', p_age_band,
    case when v_cohort ~ '^[A-Z]{3}-[A-Z0-9]{4}$' then left(v_cohort, 3) end,
    v_learner
  )
  on conflict (id) do nothing;

  return true;
end;
$$;

-- 4. record_quiz: the total must be the fixed form length (8) ----------------
create or replace function public.record_quiz(
  p_session_id uuid,
  p_phase text,
  p_score integer,
  p_total integer
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cohort text;
  v_learner smallint;
begin
  perform assert_lab_session(p_session_id);

  if p_total is distinct from 8 then
    raise exception 'the lab quiz form has 8 questions' using errcode = '22023';
  end if;

  if exists (select 1 from quiz_results where session_id = p_session_id and phase = p_phase) then
    raise exception 'this quiz phase is already recorded for the session' using errcode = '23505';
  end if;

  if p_phase = 'post' then
    select cohort_code, learner_no into v_cohort, v_learner from trainee_sessions where id = p_session_id;
    if v_cohort is not null
       and not exists (select 1 from quiz_results where session_id = p_session_id and phase = 'pre')
       and not (
         v_learner is not null and exists (
           select 1 from quiz_results q join trainee_sessions t on t.id = q.session_id
           where t.app = 'lab' and t.cohort_code = v_cohort and t.learner_no = v_learner and q.phase = 'pre'
         )
       )
    then
      raise exception 'post-test before pre-test in a class session' using errcode = '22023';
    end if;
  end if;

  insert into quiz_results (session_id, phase, score, total)
  values (p_session_id, p_phase, p_score, p_total);
end;
$$;

-- 5. record_result (older app): never for lab sessions or lab scenarios ------
create or replace function public.record_result(
  p_session_id uuid,
  p_scenario_id text,
  p_mastery integer,
  p_completed boolean,
  p_duration_s integer,
  p_co2_avoided_kg numeric
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from trainee_sessions where id = p_session_id and app = 'webxr-client') then
    raise exception 'unknown session' using errcode = '22023';
  end if;

  if p_scenario_id in ('s1', 's2', 's3', 's4', 's5') then
    raise exception 'lab scenarios are recorded with record_scenario only' using errcode = '22023';
  end if;

  if (
    select count(*) from scenario_results
    where session_id = p_session_id and created_at > now() - interval '1 hour'
  ) >= 30 then
    raise exception 'rate limit exceeded' using errcode = '54000';
  end if;

  insert into scenario_results (session_id, scenario_id, mastery, completed, duration_s, co2_avoided_kg)
  values (p_session_id, p_scenario_id, p_mastery, p_completed, p_duration_s, p_co2_avoided_kg);
end;
$$;

-- 6. Public totals: FIRST pre-test and FIRST post-test per learner ------------
-- Identical to the second migration except the `post` step (first, not latest)
-- and the pairing (the first post-test at or after the first pre-test).
create or replace function public.get_public_stats_v2()
returns json
language sql
stable
security definer
set search_path = public
as $$
  with
    ses as (select * from trainee_sessions where app = 'lab'),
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

-- 7. Privileges ----------------------------------------------------------------
-- Internal helpers: nobody but the owner (the SECURITY DEFINER functions run as
-- the owner). Revoked from anon and authenticated by name, because Supabase
-- grants new functions to those roles automatically.
revoke execute on function
  public.assert_lab_session(uuid),
  public.cohort_lookup(text)
from public, anon, authenticated;

-- Older app: no longer callable by visitors. To bring the webxr-client back,
-- grant these again in a new migration.
revoke execute on function
  public.register_session(uuid, text, text, text, text),
  public.record_result(uuid, text, integer, boolean, integer, numeric)
from public, anon, authenticated;

-- Public API after this migration (unchanged list, re-granted after the
-- create-or-replace above, which keeps existing grants anyway).
revoke execute on function
  public.check_cohort(text),
  public.register_lab_session(uuid, text, text, text, text, text, integer),
  public.record_quiz(uuid, text, integer, integer),
  public.get_public_stats_v2()
from public;

grant execute on function
  public.check_cohort(text),
  public.delete_session(uuid),
  public.get_public_stats(),
  public.register_lab_session(uuid, text, text, text, text, text, integer),
  public.record_scenario(uuid, text, boolean, integer, integer),
  public.record_quiz(uuid, text, integer, integer),
  public.record_item(uuid, text, boolean),
  public.get_public_stats_v2()
to anon, authenticated;
