-- SolarMind-XR: withdrawal route and a fairer class-code limit (13/12/2026)
-- ----------------------------------------------------------------------------
-- Fourth migration. Apply AFTER 20261128000000_impact_stats.sql,
-- 20261212000000_lab_training_stats.sql and 20261213000000_hardening.sql.
-- No earlier file is edited.
--
-- Fixes (evaluation panel #5, 13/12/2026):
--   1. withdraw_learner(p_cohort, p_learner_no): a learner who withdraws is
--      deleted on the server by class code and card number. The browser's
--      random session id is lost when the tab closes, so delete_session alone
--      cannot serve a withdrawal. Only the database owner / service role can
--      run it (the data lead, from the dashboard); never the website.
--      Route: learner or guardian -> trainer -> data lead -> withdraw_learner.
--   2. cohort_lookup: a valid, active class code is ALWAYS accepted. Only
--      unknown codes count toward the limit, and only unknown codes are
--      refused while the limit is in force. Before, 30 wrong codes with one
--      prefix (for example "BGD") blocked every real class in that
--      governorate for 10 minutes (a cheap denial of service).
--
-- Same security model: RLS on, no policies, no table privileges for the public
-- roles, only SECURITY DEFINER functions. Nothing personal is stored.
-- ----------------------------------------------------------------------------

-- 1. Withdrawal log -----------------------------------------------------------
-- One row per withdrawal: the class code, how many rows were deleted and when.
-- No learner number, so the log itself cannot point at a person. The data lead
-- also notes the withdrawal (date and class only) in the DPIA log.
create table public.withdrawal_log (
  id            bigint generated always as identity primary key,
  cohort_code   text not null check (char_length(cohort_code) between 1 and 32),
  rows_deleted  integer not null check (rows_deleted >= 0),
  created_at    timestamptz not null default now()
);

alter table public.withdrawal_log enable row level security;
revoke all on table public.withdrawal_log from public;
revoke all on table public.withdrawal_log from anon, authenticated;

-- 2. withdraw_learner ---------------------------------------------------------
-- Deletes every lab session of (class code, learner number) and, through the
-- foreign keys (on delete cascade), all its quiz scores, scenario results and
-- items. Returns the total number of rows deleted (sessions + results); 0 when
-- nothing matched. The code is normalised like the lab does (trim, upper case).
-- If two learners of one class used the same card number by mistake, both are
-- deleted: when in doubt, the withdrawal deletes more, never less.
create function public.withdraw_learner(p_cohort text, p_learner_no integer)
returns integer
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_code     text := upper(trim(coalesce(p_cohort, '')));
  v_sessions integer;
  v_children integer;
begin
  if v_code = '' then
    raise exception 'a class code is required' using errcode = '22023';
  end if;
  if p_learner_no is null or p_learner_no < 1 or p_learner_no > 60 then
    raise exception 'learner number must be between 1 and 60' using errcode = '22023';
  end if;

  select
    (select count(*) from quiz_results q where q.session_id = any (ids))
    + (select count(*) from scenario_results r where r.session_id = any (ids))
    + (select count(*) from items_understood i where i.session_id = any (ids))
  into v_children
  from (
    select coalesce(array_agg(id), '{}') as ids
    from trainee_sessions
    where cohort_code = v_code and learner_no = p_learner_no
  ) s;

  delete from trainee_sessions
  where cohort_code = v_code and learner_no = p_learner_no;
  get diagnostics v_sessions = row_count;

  insert into withdrawal_log (cohort_code, rows_deleted)
  values (left(v_code, 32), v_sessions + coalesce(v_children, 0));

  return v_sessions + coalesce(v_children, 0);
end;
$$;

-- 3. cohort_lookup: valid codes always pass ----------------------------------
-- * A valid, active class code is returned at once, whatever the counter says.
-- * An unknown code is recorded (prefix and time only) and returns null.
-- * When a prefix has 30 or more unknown-code lookups in the last 10 minutes,
--   further UNKNOWN codes with that prefix are refused (54000) until the window
--   passes. Real classes keep working.
-- Guessing protection: about 1.68 million possible codes per prefix (36^4),
-- class codes kept inside the classroom and closed (active = false) when the
-- class ends, at most 120 sessions per class per 10 minutes, and a flood of
-- refused attempts is visible in cohort_attempts. A per-address limit at the
-- hosting edge can be added later (it would not be stored in this database).
create or replace function public.cohort_lookup(p_code text)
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

  select code into v_found from cohorts where code = v_code and active;
  if v_found is not null then
    return v_found;
  end if;

  delete from cohort_attempts where created_at < now() - interval '1 day';

  if (
    select count(*) from cohort_attempts
    where prefix = v_prefix and created_at > now() - interval '10 minutes'
  ) >= 30 then
    raise exception 'too many class code attempts, try again later' using errcode = '54000';
  end if;

  insert into cohort_attempts (prefix) values (v_prefix);
  return null;
end;
$$;

-- 4. Privileges ----------------------------------------------------------------
-- withdraw_learner is an admin function: the owner and the service role only.
-- Revoked from anon and authenticated by name (Supabase grants new functions
-- to them by default).
revoke execute on function public.withdraw_learner(text, integer) from public, anon, authenticated;
revoke execute on function public.cohort_lookup(text) from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'grant execute on function public.withdraw_learner(text, integer) to service_role';
  end if;
end;
$$;
