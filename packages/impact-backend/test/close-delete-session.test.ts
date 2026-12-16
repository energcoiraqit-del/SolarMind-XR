/**
 * Tenth migration (20261219000100_close_delete_session.sql): delete_session(uuid)
 * (erasure by id alone) is closed to visitors and kept for service_role.
 * Runs every migration on PostgreSQL (PGlite, in-process).
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const migration = (name: string) =>
  readFileSync(fileURLToPath(new URL(`../supabase/migrations/${name}`, import.meta.url)), 'utf8');

const MIGRATIONS = [
  '20261128000000_impact_stats.sql',
  '20261212000000_lab_training_stats.sql',
  '20261213000000_hardening.sql',
  '20261214000000_withdrawal_and_lockout.sql',
  '20261215000000_cohort_name_guard.sql',
  '20261216000000_stats_integrity.sql',
  '20261217000000_verified_rates.sql',
  '20261218000000_erase_session.sql',
  '20261219000000_register_session_erase_hash.sql',
  '20261219000100_close_delete_session.sql',
].map(migration);

// Supabase's roles and default grants (service_role: the server-side key).
const SUPABASE_DEFAULTS = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`;

type Role = 'anon' | 'authenticated' | 'service_role';

let template: PGlite;
let db: PGlite;

async function asRole<T = Record<string, unknown>>(role: Role, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec(`set role ${role}`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec('reset role');
  }
}

const newToken = () => randomBytes(32).toString('base64url');
const hashOf = (token: string) => createHash('sha256').update(token, 'utf8').digest('hex');

async function registerLab(token: string | null = null) {
  const id = randomUUID();
  await asRole('anon', 'select register_lab_session_v2($1, $2, $3, $4, $5, $6, $7, $8)', [
    id, '25+', null, null, 'lab-0.2.0', 'ar', null, token === null ? null : hashOf(token),
  ]);
  await asRole('anon', 'select record_scenario($1, $2, $3, $4, $5)', [id, 's1', true, 0, 60]);
  return id;
}
const sessionRows = async (id: string) =>
  (await db.query<{ n: number }>('select count(*)::int as n from trainee_sessions where id = $1', [id])).rows[0]!.n;

beforeAll(async () => {
  template = new PGlite();
  await template.exec(SUPABASE_DEFAULTS);
  for (const m of MIGRATIONS) await template.exec(m);
});
afterAll(async () => {
  await template.close();
});
beforeEach(async () => {
  db = (await template.clone()) as PGlite;
});
afterEach(async () => {
  await db.close();
});

describe('delete_session after 20261219000100', () => {
  it('anon and authenticated get permission denied, and nothing is deleted', async () => {
    const id = await registerLab();
    for (const role of ['anon', 'authenticated'] as const) {
      await expect(asRole(role, 'select delete_session($1)', [id])).rejects.toMatchObject({ code: '42501' });
      await expect(asRole(role, 'select delete_session($1)', [randomUUID()])).rejects.toThrow(/permission denied/);
    }
    expect(await sessionRows(id)).toBe(1);
  });

  it('service_role still deletes a session with its results (manual erasure route)', async () => {
    const id = await registerLab();
    const rows = await asRole<{ ok: boolean }>('service_role', 'select delete_session($1) as ok', [id]);
    expect(rows[0]!.ok).toBe(true);
    expect(await sessionRows(id)).toBe(0);
    expect((await db.query<{ n: number }>('select count(*)::int as n from scenario_results where session_id = $1', [id])).rows[0]!.n).toBe(0);
    expect((await asRole<{ ok: boolean }>('service_role', 'select delete_session($1) as ok', [id]))[0]!.ok).toBe(false);
  });

  it('visitors still erase their own session with the token (erase_session)', async () => {
    const token = newToken();
    const id = await registerLab(token);
    expect((await asRole<{ n: number }>('anon', 'select erase_session($1, $2) as n', [id, token]))[0]!.n).toBe(2);
    expect(await sessionRows(id)).toBe(0);
  });

  it('privileges: no PUBLIC, anon or authenticated grant; service_role kept; the function is not dropped', async () => {
    const rows = (await db.query<{ anon: boolean; auth: boolean; svc: boolean; pub: boolean }>(`
      select has_function_privilege('anon', p.oid, 'execute') as anon,
        has_function_privilege('authenticated', p.oid, 'execute') as auth,
        has_function_privilege('service_role', p.oid, 'execute') as svc,
        coalesce(exists (select 1 from aclexplode(p.proacl) a where a.grantee = 0 and a.privilege_type = 'EXECUTE'), false) as pub
      from pg_proc p where p.oid = 'public.delete_session(uuid)'::regprocedure`)).rows;
    expect(rows).toEqual([{ anon: false, auth: false, svc: true, pub: false }]);
  });

  it('the token route stays open to visitors', async () => {
    const rows = (await db.query<{ fn: string; anon: boolean; auth: boolean }>(`
      select p.proname as fn,
        has_function_privilege('anon', p.oid, 'execute') as anon,
        has_function_privilege('authenticated', p.oid, 'execute') as auth
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.proname in ('erase_session', 'register_lab_session_v2')
      order by 1`)).rows;
    expect(rows).toEqual([
      { fn: 'erase_session', anon: true, auth: true },
      { fn: 'register_lab_session_v2', anon: true, auth: true },
    ]);
  });
});

describe('the migration also applies where the service_role role does not exist (plain PostgreSQL)', () => {
  it('runs without error and still closes delete_session to visitors', async () => {
    const plain = new PGlite();
    try {
      await plain.exec('create role anon nologin; create role authenticated nologin; alter default privileges in schema public grant all on functions to anon, authenticated;');
      for (const m of MIGRATIONS) await plain.exec(m);
      const r = (await plain.query<{ anon: boolean }>(
        `select has_function_privilege('anon', 'public.delete_session(uuid)'::regprocedure, 'execute') as anon`,
      )).rows[0]!;
      expect(r.anon).toBe(false);
    } finally {
      await plain.close();
    }
  });
});
