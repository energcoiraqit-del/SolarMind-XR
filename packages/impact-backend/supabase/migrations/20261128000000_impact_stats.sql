-- SolarMind-XR public impact statistics
-- ----------------------------------------------------------------------------
-- Anonymous, aggregate-only data for the UNICEF Venture Fund requirement to
-- publish measurable, real-time data, designed for privacy (DPG Standard
-- indicators 7 and 9A).
--
-- Security model:
--   * Row level security is enabled on every table with NO policies, and all
--     table privileges are revoked from the public API roles (anon,
--     authenticated). Visitors can never read or write rows directly.
--   * Visitors can only call the SECURITY DEFINER functions below, which
--     validate every value, rate-limit writes and return aggregates only.
--   * Small groups are suppressed (k-anonymity) so a percentage can never
--     reveal one person's answer.
--
-- Runs on Supabase (paste into the SQL editor or use `supabase db push`) and on
-- any PostgreSQL 15+ with roles named anon and authenticated.
-- ----------------------------------------------------------------------------

-- Training cohorts (for example, a pilot class). Managed by the programme team
-- from the database dashboard; trainees enter the code to be counted as
-- verified pilot participants.
create table public.cohorts (
  code        text primary key check (code ~ '^[A-Z0-9-]{4,32}$'),
  name        text not null check (char_length(name) <= 120),
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

-- One row per device that agreed to share anonymous statistics.
-- The id is a random UUID generated in the browser and linked to nothing else.
create table public.trainee_sessions (
  id           uuid primary key,
  created_at   timestamptz not null default now(),
  gender       text check (gender in ('female', 'male')), -- null = not answered
  locale       text not null check (locale in ('ar', 'en')),
  cohort_code  text references public.cohorts (code) on delete set null,
  app_version  text not null check (char_length(app_version) between 1 and 20)
);

-- One row per scenario attempt (completed or left part-way).
create table public.scenario_results (
  id              bigint generated always as identity primary key,
  session_id      uuid not null references public.trainee_sessions (id) on delete cascade,
  scenario_id     text not null check (scenario_id in ('generator-overload', 'summer-bms-cutoff', 'iec-safety-audit')),
  mastery         smallint not null check (mastery between 0 and 100),
  completed       boolean not null,
  duration_s      integer not null check (duration_s between 0 and 86400),
  co2_avoided_kg  numeric(10, 3) not null check (co2_avoided_kg between 0 and 1000),
  created_at      timestamptz not null default now()
);

create index scenario_results_session_idx on public.scenario_results (session_id, created_at);

alter table public.cohorts enable row level security;
alter table public.trainee_sessions enable row level security;
alter table public.scenario_results enable row level security;

revoke all on table public.cohorts, public.trainee_sessions, public.scenario_results from public;
revoke all on table public.cohorts, public.trainee_sessions, public.scenario_results from anon, authenticated;

-- ----------------------------------------------------------------------------
-- Public API (callable by anonymous visitors)
-- ----------------------------------------------------------------------------

-- Is this cohort code valid and active? Used by the welcome screen.
create function public.check_cohort(p_code text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from cohorts where code = upper(trim(p_code)) and active);
$$;

-- Registers an anonymous device. Idempotent: calling it again with the same id
-- does nothing. Returns true if the cohort code was accepted (or none was given),
-- false if a code was given but is not valid (the session is still registered,
-- without a cohort).
create function public.register_session(
  p_id uuid,
  p_locale text,
  p_gender text default null,
  p_cohort_code text default null,
  p_app_version text default '0.0.0'
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cohort text;
begin
  if p_cohort_code is not null and trim(p_cohort_code) <> '' then
    select code into v_cohort from cohorts where code = upper(trim(p_cohort_code)) and active;
  end if;

  insert into trainee_sessions (id, gender, locale, cohort_code, app_version)
  values (p_id, p_gender, p_locale, v_cohort, p_app_version)
  on conflict (id) do nothing;

  return p_cohort_code is null or trim(p_cohort_code) = '' or v_cohort is not null;
end;
$$;

-- Records one scenario attempt for a registered session.
-- Abuse guard: at most 30 results per session per hour.
create function public.record_result(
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
  if not exists (select 1 from trainee_sessions where id = p_session_id) then
    raise exception 'unknown session' using errcode = '22023';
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

-- Right to erasure: whoever holds the random id (only the trainee's device)
-- can delete that session and all its results.
create function public.delete_session(p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from trainee_sessions where id = p_id;
  return found;
end;
$$;

-- Aggregate public statistics. Percentages and averages are hidden (null)
-- when fewer than 5 people contribute to them.
create function public.get_public_stats()
returns json
language sql
stable
security definer
set search_path = public
as $$
  with
    s as (
      select
        count(*) as trainees,
        count(*) filter (where cohort_code is not null) as verified_trainees,
        count(*) filter (where gender is not null) as gender_reported,
        count(*) filter (where gender = 'female') as female
      from trainee_sessions
    ),
    best as (
      select session_id, scenario_id, max(mastery) as mastery
      from scenario_results
      group by session_id, scenario_id
    ),
    r as (
      select
        count(*) filter (where completed) as scenarios_completed,
        coalesce(sum(co2_avoided_kg), 0) as co2_avoided_kg
      from scenario_results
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

revoke execute on function
  public.check_cohort(text),
  public.register_session(uuid, text, text, text, text),
  public.record_result(uuid, text, integer, boolean, integer, numeric),
  public.delete_session(uuid),
  public.get_public_stats()
from public;

grant execute on function
  public.check_cohort(text),
  public.register_session(uuid, text, text, text, text),
  public.record_result(uuid, text, integer, boolean, integer, numeric),
  public.delete_session(uuid),
  public.get_public_stats()
to anon, authenticated;
