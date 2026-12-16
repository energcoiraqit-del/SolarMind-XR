-- SolarMind-XR lab training statistics (packages/lab)
-- ----------------------------------------------------------------------------
-- Adds what the walkable training lab records, on top of the first migration
-- (20261128000000_impact_stats.sql, which is NOT edited):
--
--   * the lab scenario ids s1..s5 (training exercises: CO2 avoided is always 0,
--     because a training exercise does not avoid any emissions);
--   * an app/source column, an age band and a governorate prefix per session;
--   * a learner number (seat 1-60 from the trainer's card), only inside a class,
--     so the pre-test and post-test of the same learner can be paired across
--     sessions; it is never published;
--   * pre/post quiz scores (learning gain), at most one of each per session;
--   * "item understood" events and the first answer to each item's check question;
--   * get_public_stats_v2(): lab-only public totals with k=5 suppression on
--     every percentage, average and breakdown.
--
-- Same security model as before: RLS on, no policies, no table privileges for
-- the public roles, only SECURITY DEFINER functions with validation and rate
-- limits. Nothing here stores names, free text, IP addresses or device data.
-- ----------------------------------------------------------------------------

-- 1. Sessions: source app, age band and governorate ------------------------

alter table public.trainee_sessions
  add column app text not null default 'webxr-client' check (app in ('webxr-client', 'lab')),
  add column age_band text check (age_band in ('15-17', '18-24', '25+')),
  -- First 3 letters of an accepted cohort code (for example BGD). Derived on
  -- the server from the cohort, never from the device or its IP address.
  add column governorate text check (governorate ~ '^[A-Z]{3}$'),
  -- Seat number 1-60 printed on the learner's card by the trainer. Not personal
  -- data: it only pairs the same seat's pre-test and post-test in one class.
  add column learner_no smallint check (learner_no between 1 and 60),
  -- Under-18 sessions exist only inside a supervised class (valid cohort).
  add constraint trainee_sessions_minor_needs_cohort
    check (age_band is distinct from '15-17' or cohort_code is not null),
  -- A learner number means nothing outside a class.
  add constraint trainee_sessions_learner_needs_cohort
    check (learner_no is null or cohort_code is not null);

create index trainee_sessions_app_idx on public.trainee_sessions (app);
-- Rate limits per class and pairing per (class, learner number).
create index trainee_sessions_cohort_idx on public.trainee_sessions (cohort_code, learner_no, created_at)
  where app = 'lab' and cohort_code is not null;

-- 2. Scenario results: lab ids, first-try flag and hints --------------------

alter table public.scenario_results
  drop constraint scenario_results_scenario_id_check;

alter table public.scenario_results
  add constraint scenario_results_scenario_id_check
    check (scenario_id in ('generator-overload', 'summer-bms-cutoff', 'iec-safety-audit', 's1', 's2', 's3', 's4', 's5')),
  -- A training exercise never counts as CO2 avoided.
  add constraint scenario_results_lab_no_co2
    check (scenario_id not in ('s1', 's2', 's3', 's4', 's5') or co2_avoided_kg = 0),
  add column solved_first_try boolean,
  add column hints smallint check (hints between 0 and 50);

-- 3. Quiz scores (pre and post) ---------------------------------------------
-- The fixed pre/post form. At most one pre-test and one post-test per session.

create table public.quiz_results (
  id          bigint generated always as identity primary key,
  session_id  uuid not null references public.trainee_sessions (id) on delete cascade,
  phase       text not null check (phase in ('pre', 'post')),
  score       smallint not null check (score >= 0),
  total       smallint not null check (total between 1 and 100),
  created_at  timestamptz not null default now(),
  check (score <= total)
);

create unique index quiz_results_one_per_phase on public.quiz_results (session_id, phase);

-- 4. Items understood (one row per session and item) ------------------------

create table public.items_understood (
  session_id     uuid not null references public.trainee_sessions (id) on delete cascade,
  item_id        text not null check (item_id ~ '^[A-Za-z0-9_-]{1,40}$'),
  -- First answer to the item's check question: true = right on the first try,
  -- null = not answered yet. Once set it never changes.
  check_correct  boolean,
  created_at     timestamptz not null default now(),
  primary key (session_id, item_id)
);

alter table public.quiz_results enable row level security;
alter table public.items_understood enable row level security;

revoke all on table public.quiz_results, public.items_understood from public;
revoke all on table public.quiz_results, public.items_understood from anon, authenticated;

-- ----------------------------------------------------------------------------
-- Public API for the lab
-- ----------------------------------------------------------------------------

-- Registers an anonymous lab session. Idempotent for the same id.
-- * The governorate is the 3-letter prefix of an accepted cohort code of the
--   form AAA-XXXX (for example BGD-24A7); otherwise it is null.
-- * Age band 15-17 is refused unless the cohort code is valid and active
--   (supervised class with paper guardian consent kept by the school).
-- * The learner number (1-60) is kept only when the cohort code is accepted;
--   without a class it is dropped (null). Out of range is refused.
-- * Abuse guards, in separate buckets so one attacker cannot block everyone:
--     - per class: at most 120 new sessions per class in 10 minutes, and at
--       most 10 new sessions per (class, learner number) in 1 hour;
--     - without a class: at most 300 new sessions per minute in total.
-- Returns true if a cohort code was accepted (or none was given).
create function public.register_lab_session(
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
  v_cohort text;
  v_learner smallint;
begin
  if p_cohort_code is not null and trim(p_cohort_code) <> '' then
    select code into v_cohort from cohorts where code = upper(trim(p_cohort_code)) and active;
  end if;

  if p_age_band = '15-17' and v_cohort is null then
    raise exception 'a valid cohort code is required for under-18 trainees' using errcode = '22023';
  end if;

  if p_learner_no is not null and (p_learner_no < 1 or p_learner_no > 60) then
    raise exception 'learner number must be between 1 and 60' using errcode = '22023';
  end if;
  v_learner := case when v_cohort is not null then p_learner_no end;

  if exists (select 1 from trainee_sessions where id = p_id) then
    return p_cohort_code is null or trim(p_cohort_code) = '' or v_cohort is not null;
  end if;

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

  return p_cohort_code is null or trim(p_cohort_code) = '' or v_cohort is not null;
end;
$$;

-- Internal guard shared by the lab write functions: the session must exist
-- and be a lab session.
create function public.assert_lab_session(p_session_id uuid)
returns void
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from trainee_sessions where id = p_session_id and app = 'lab') then
    raise exception 'unknown session' using errcode = '22023';
  end if;
end;
$$;

-- Records one solved lab scenario. Mastery is derived on the server:
-- solved first try = 100 minus 10 per hint (at least 60); otherwise 70 minus
-- 10 per hint (at least 20). CO2 avoided is always 0.
-- Abuse guard: shares the limit of 30 scenario results per session per hour.
create function public.record_scenario(
  p_session_id uuid,
  p_scenario_id text,
  p_solved_first_try boolean,
  p_hints integer,
  p_duration_s integer
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform assert_lab_session(p_session_id);

  if p_scenario_id not in ('s1', 's2', 's3', 's4', 's5') then
    raise exception 'unknown lab scenario' using errcode = '22023';
  end if;

  if (
    select count(*) from scenario_results
    where session_id = p_session_id and created_at > now() - interval '1 hour'
  ) >= 30 then
    raise exception 'rate limit exceeded' using errcode = '54000';
  end if;

  insert into scenario_results (session_id, scenario_id, mastery, completed, duration_s, co2_avoided_kg, solved_first_try, hints)
  values (
    p_session_id, p_scenario_id,
    case when p_solved_first_try then greatest(60, 100 - 10 * coalesce(p_hints, 0))
         else greatest(20, 70 - 10 * coalesce(p_hints, 0)) end,
    true, p_duration_s, 0, p_solved_first_try, p_hints
  );
end;
$$;

-- Records the score of the fixed pre/post form.
-- Integrity rules:
-- * at most one pre-test and one post-test per session (a second one is
--   refused, so a session cannot be replayed to raise its own score);
-- * 0 <= score <= total <= 100 (table checks);
-- * in a class session, a post-test is refused unless a pre-test came first,
--   either in this session or, when the session has a learner number, in an
--   earlier session of the same (class, learner number).
create function public.record_quiz(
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

-- Records that the trainee confirmed understanding one equipment item, and
-- optionally the FIRST answer to its check question (p_check_correct).
-- Idempotent per (session, item); a check answer, once stored, never changes.
-- Abuse guard: at most 60 items per session per hour.
create function public.record_item(
  p_session_id uuid,
  p_item_id text,
  p_check_correct boolean default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform assert_lab_session(p_session_id);

  if (
    select count(*) from items_understood
    where session_id = p_session_id and created_at > now() - interval '1 hour'
  ) >= 60 then
    raise exception 'rate limit exceeded' using errcode = '54000';
  end if;

  insert into items_understood (session_id, item_id, check_correct)
  values (p_session_id, p_item_id, p_check_correct)
  on conflict (session_id, item_id) do update
    set check_correct = excluded.check_correct
    where items_understood.check_correct is null and excluded.check_correct is not null;
end;
$$;

-- Lab-only public totals. Every percentage and average needs at least 5
-- contributors, and every breakdown count between 1 and 4 is hidden (null).
-- Breakdown groups below 5 are merged into "other" when that is 5 or more.
-- Quiz: a "learner" is (class, learner number) when the session has one,
-- otherwise the session itself. Pre average = each learner's first pre-test;
-- post average = each learner's latest post-test. The gain is reported ONLY for
-- learners with a learner number who have both a pre-test and a later
-- post-test (paired across sessions). No learner number is ever published.
create function public.get_public_stats_v2()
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
    -- Per learner: the first pre-test and the latest post-test, as a percentage.
    pre as (
      select distinct on (learner) learner, numbered, created_at, 100.0 * score / total as pct
      from q where phase = 'pre' order by learner, created_at asc, id asc
    ),
    post as (
      select distinct on (learner) learner, numbered, created_at, 100.0 * score / total as pct
      from q where phase = 'post' order by learner, created_at desc, id desc
    ),
    paired as (
      select post.pct - pre.pct as gain
      from pre join post using (learner)
      where pre.numbered and post.created_at >= pre.created_at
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

revoke execute on function
  public.register_lab_session(uuid, text, text, text, text, text, integer),
  public.assert_lab_session(uuid),
  public.record_scenario(uuid, text, boolean, integer, integer),
  public.record_quiz(uuid, text, integer, integer),
  public.record_item(uuid, text, boolean),
  public.get_public_stats_v2()
from public;

-- assert_lab_session stays internal (not granted to the public roles).
grant execute on function
  public.register_lab_session(uuid, text, text, text, text, text, integer),
  public.record_scenario(uuid, text, boolean, integer, integer),
  public.record_quiz(uuid, text, integer, integer),
  public.record_item(uuid, text, boolean),
  public.get_public_stats_v2()
to anon, authenticated;
