-- SolarMind-XR: erase token for the older webxr-client registration (19/12/2026)
-- ----------------------------------------------------------------------------
-- Ninth migration. Apply AFTER every earlier file (20261128000000 ...
-- 20261218000000_erase_session.sql). No earlier file is edited.
--
-- Why: erase_session (previous migration) deletes a session only when the
-- caller holds the erase token whose SHA-256 was stored at registration. The
-- only registration that stores that hash is register_lab_session_v2, and it
-- stores it on lab sessions only (app = 'lab'). The older webxr-client
-- registers with register_session, which has no hash, so its sessions could be
-- erased only through delete_session(uuid) (id alone). The next migration
-- closes delete_session to visitors; this one gives the older client the same
-- token route first.
--
-- What (minimal, nothing existing changes):
--   register_session_v2(...the same 5 arguments..., p_erase_hash): checks the
--   hash format, calls register_session unchanged, then stores the hash on the
--   row it registered, with the same rules as register_lab_session_v2: only on
--   a webxr-client row (app = 'webxr-client'), only if the row has no hash yet,
--   and only within 1 hour of the row's creation. It can never add or replace a
--   hash on a lab session or on an older session.
--
-- Privileges: register_session_v2 is NOT opened to visitors, exactly like
-- register_session and record_result since 20261213000000_hardening.sql (the
-- webxr-client is not deployed; its registration has no age rule). It is
-- granted to service_role only, when that role exists (Supabase). To bring the
-- webxr-client back, grant register_session_v2 and record_result to anon in a
-- NEW migration, after a review of the age rule; never grant register_session
-- (without the hash) again. erase_session is already open to visitors and
-- works for any session that has a hash, whatever its app.
--
-- Same security model: SECURITY DEFINER, search_path = '', every name
-- schema-qualified, explicit grants.
-- ----------------------------------------------------------------------------

create function public.register_session_v2(
  p_id uuid,
  p_locale text,
  p_gender text default null,
  p_cohort_code text default null,
  p_app_version text default '0.0.0',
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

  -- Unchanged older registration (idempotent; false = class code not accepted,
  -- the session is still registered without a class, as before).
  v_ok := public.register_session(p_id, p_locale, p_gender, p_cohort_code, p_app_version);

  if v_hash is not null then
    update public.trainee_sessions t
       set erase_hash = v_hash
     where t.id = p_id
       and t.app = 'webxr-client'
       and t.erase_hash is null
       and t.created_at > now() - interval '1 hour';
  end if;

  return v_ok;
end;
$$;

comment on function public.register_session_v2(uuid, text, text, text, text, text) is
  'Older webxr-client registration (register_session) plus the SHA-256 (hex) of the device''s erase token, so the session can be erased with erase_session. Stores the hash only on a webxr-client row without one, within 1 hour of its creation. Not callable by visitors (like register_session since 20261213000000).';

revoke execute on function public.register_session_v2(uuid, text, text, text, text, text)
  from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.register_session_v2(uuid, text, text, text, text, text) to service_role;
  end if;
end;
$$;
