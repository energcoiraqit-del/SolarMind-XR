-- SolarMind-XR: close delete_session(uuid) to visitors (19/12/2026)
-- ----------------------------------------------------------------------------
-- Tenth migration. Apply AFTER 20261219000000_register_session_erase_hash.sql
-- (and every earlier file). No earlier file is edited.
--
-- delete_session(uuid) deletes a session with its id alone. That id travels
-- with every write (record_scenario, record_quiz, record_item, record_result)
-- and is stored in clear in the table and in backups, so it is a weak proof of
-- ownership; the function also answers true/false, which tells anyone holding
-- an id whether it exists. Both clients now erase with the token route:
--   - lab: register_lab_session_v2 + erase_session (20261218000000);
--   - webxr-client: register_session_v2 + erase_session (20261219000000).
-- So the function is closed to visitors here.
--
-- It is NOT dropped: the operator (service_role, server side only, never in a
-- browser) keeps it for the documented manual erasure route
-- (docs/PRIVACY.md section 7), and the older migrations and their tests stay
-- valid.
--
-- After this migration, a visitor (anon or authenticated) calling
-- delete_session gets "permission denied" (SQLSTATE 42501).
-- ----------------------------------------------------------------------------

revoke execute on function public.delete_session(uuid) from public, anon, authenticated;

-- Supabase: keep it explicitly for the server-side role (no-op elsewhere).
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.delete_session(uuid) to service_role;
  end if;
end;
$$;

comment on function public.delete_session(uuid) is
  'Deletes one session (and its results through the foreign keys) by id alone. Closed to visitors since 20261219000100 (anon and authenticated: permission denied); kept for service_role, the operator''s manual erasure route. Visitors use erase_session with the erase token.';
