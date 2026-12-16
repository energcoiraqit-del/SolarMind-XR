-- SolarMind-XR: self-service "delete my data" with a per-session erase token (18/12/2026)
-- ----------------------------------------------------------------------------
-- Eighth migration. Apply AFTER every earlier file (20261128000000 ...
-- 20261217000000_verified_rates.sql). No earlier file is edited.
--
-- Gap (DPG Standard indicator 7, docs/PRIVACY.md section 7): a trainee could
-- not delete their own data. The older delete_session(uuid) takes the session
-- id alone. That id is sent with EVERY write (record_scenario, record_quiz,
-- record_item) and is stored in clear in the table and in backups, so it is a
-- weak proof of ownership; delete_session also answers true/false, which tells
-- anyone holding an id whether it exists.
--
-- Design (minimal, does not touch existing rows):
--   1. trainee_sessions.erase_hash: SHA-256 of a random erase token that the
--      lab makes on the device for each session. Only the HASH ever reaches
--      the server, once, at session start; the token itself is sent only when
--      the trainee presses "delete my data". Nullable: existing rows have no
--      token and are erased only by the documented manual routes
--      (withdraw_learner for class sessions, or the retention deletion).
--   2. register_lab_session_v2(...same 7 arguments..., p_erase_hash): the same
--      registration (it calls register_lab_session unchanged) and then stores
--      the hash. A hash is stored only on a row that has none yet, and only
--      within 1 hour of the row's creation (a retry after a lost answer), so it
--      can never be added to or replaced on an older session later.
--   3. erase_session(p_session, p_secret): deletes the session and, through
--      the foreign keys (on delete cascade), all its quiz scores, scenario
--      results and items. Returns ONLY the number of rows deleted:
--        - right token: the count (>= 1);
--        - unknown id, wrong token, session without a token, malformed
--          input: 0. These cases are indistinguishable to the caller (same
--          answer; the hash is always computed, so the work is the same).
--      Rate limit on FAILED attempts only (as for class codes): 300 failures in
--      10 minutes, all callers together, then every further failure is refused
--      with 54000 until the window passes. The right token is checked first and
--      always succeeds, so a flood cannot block a real erasure. Guessing is
--      hopeless anyway: the token carries at least 128 random bits.
--      The attempt log holds the time only (no id, no token, no IP); rows are
--      kept 1 hour and cleaned on every failure (at most about 1 800 rows).
--   4. erasure_log: one row per successful self-service erasure, with the
--      number of rows deleted and the time only (no id, no class, no card
--      number), for the DPIA accountability log.
--
-- delete_session(uuid) is NOT changed here: the existing tests and any older
-- client use it. Once the lab calls erase_session, close it to visitors in a
-- later migration (revoke execute ... from anon, authenticated).
--
-- Same security model: RLS on, no policies, no table privileges for the public
-- roles, only SECURITY DEFINER functions with search_path = '' and every name
-- schema-qualified (public.*; built-ins such as sha256 resolve from
-- pg_catalog). Grants are explicit.
-- ----------------------------------------------------------------------------

-- 1. Erase hash per session --------------------------------------------------
alter table public.trainee_sessions
  add column erase_hash bytea
    constraint trainee_sessions_erase_hash_len check (erase_hash is null or octet_length(erase_hash) = 32);

comment on column public.trainee_sessions.erase_hash is
  'SHA-256 of the random erase token kept on the trainee''s device (the token itself is never stored). Null for sessions registered before 18/12/2026 or by older clients: those are erased only by withdraw_learner or the retention deletion.';

-- 2. Failed-attempt log and erasure log ---------------------------------------
create table public.erase_attempts (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now()
);
create index erase_attempts_created_idx on public.erase_attempts (created_at);

comment on table public.erase_attempts is
  'One row per FAILED erase_session call: time only (no session id, no token, no IP). Kept 1 hour. Limit: 300 failures in total per 10 minutes.';

create table public.erasure_log (
  id            bigint generated always as identity primary key,
  rows_deleted  integer not null check (rows_deleted >= 1),
  created_at    timestamptz not null default now()
);

comment on table public.erasure_log is
  'One row per successful self-service erasure (erase_session): number of rows deleted and time only. No session id, class code or card number.';

alter table public.erase_attempts enable row level security;
alter table public.erasure_log enable row level security;
revoke all on table public.erase_attempts, public.erasure_log from public;
revoke all on table public.erase_attempts, public.erasure_log from anon, authenticated;

-- 3. register_lab_session_v2 ----------------------------------------------------
-- p_erase_hash: 64 hexadecimal characters = SHA-256 of the UTF-8 erase token,
-- computed on the device. Null = register without a token (same as before).
-- Returns exactly what register_lab_session returns.
create function public.register_lab_session_v2(
  p_id uuid,
  p_age_band text,
  p_gender text default null,
  p_cohort_code text default null,
  p_app_version text default '0.0.0',
  p_locale text default 'ar',
  p_learner_no integer default null,
  p_erase_hash text default null
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_hash bytea;
  v_ok   boolean;
begin
  if p_erase_hash is not null then
    if p_erase_hash !~ '^[0-9A-Fa-f]{64}$' then
      raise exception 'erase hash must be 64 hexadecimal characters (SHA-256)' using errcode = '22023';
    end if;
    v_hash := decode(lower(p_erase_hash), 'hex');
  end if;

  v_ok := public.register_lab_session(p_id, p_age_band, p_gender, p_cohort_code, p_app_version, p_locale, p_learner_no);

  if v_ok and v_hash is not null then
    update public.trainee_sessions t
       set erase_hash = v_hash
     where t.id = p_id
       and t.app = 'lab'
       and t.erase_hash is null
       and t.created_at > now() - interval '1 hour';
  end if;

  return v_ok;
end;
$$;

-- 4. erase_session ------------------------------------------------------------
create function public.erase_session(p_session uuid, p_secret text)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  -- Always hashed (even malformed input), so every failure costs the same.
  v_hash     bytea := sha256(convert_to(coalesce(p_secret, ''), 'UTF8'));
  v_wellformed boolean := p_session is not null
                          and coalesce(p_secret, '') ~ '^[A-Za-z0-9_-]{32,128}$';
  v_sessions integer := 0;
  v_children integer := 0;
begin
  if v_wellformed then
    -- Lock the row so the count and the delete see the same children.
    perform 1 from public.trainee_sessions t
      where t.id = p_session and t.erase_hash = v_hash
      for update;

    if found then
      select
        (select count(*) from public.quiz_results q where q.session_id = p_session)
        + (select count(*) from public.scenario_results r where r.session_id = p_session)
        + (select count(*) from public.items_understood i where i.session_id = p_session)
      into v_children;

      delete from public.trainee_sessions t where t.id = p_session and t.erase_hash = v_hash;
      get diagnostics v_sessions = row_count;
    end if;
  end if;

  if v_sessions > 0 then
    insert into public.erasure_log (rows_deleted) values (v_sessions + v_children);
    return v_sessions + v_children;
  end if;

  -- Failure: unknown id, wrong token, no token stored, or malformed input.
  -- Same answer for all of them; only the failure counter differs from success.
  delete from public.erase_attempts a where a.created_at < now() - interval '1 hour';

  if (
    select count(*) from public.erase_attempts a
    where a.created_at > now() - interval '10 minutes'
  ) >= 300 then
    raise exception 'too many erase attempts, try again later' using errcode = '54000';
  end if;

  insert into public.erase_attempts default values;
  return 0;
end;
$$;

comment on function public.erase_session(uuid, text) is
  'Self-service right to erasure. Deletes one lab session and all its results when p_secret is the erase token whose SHA-256 was stored at registration (register_lab_session_v2). Returns the number of rows deleted; 0 for an unknown id, a wrong token or a session without a token (indistinguishable). Failed attempts are limited to 300 per 10 minutes in total.';

-- 5. Privileges -------------------------------------------------------------------
-- Supabase grants new functions to anon and authenticated by default; state
-- the intended grants explicitly.
revoke execute on function
  public.register_lab_session_v2(uuid, text, text, text, text, text, integer, text),
  public.erase_session(uuid, text)
from public;

grant execute on function
  public.register_lab_session_v2(uuid, text, text, text, text, text, integer, text),
  public.erase_session(uuid, text)
to anon, authenticated;
