/**
 * Ninth migration (20261219000000_register_session_erase_hash.sql): the older
 * webxr-client registration with an erase hash, so its sessions can be erased
 * with erase_session (token) instead of delete_session (id alone). Runs every
 * migration on PostgreSQL (PGlite, in-process).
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

/** What the client does: a random token on the device, only its SHA-256 (hex) to the server. */
const newToken = () => randomBytes(32).toString('base64url');
const hashOf = (token: string) => createHash('sha256').update(token, 'utf8').digest('hex');

/** register_session_v2 as the server side calls it (visitors cannot; see the privilege tests). */
async function registerV2(token: string | null, cohort: string | null = null, id: string = randomUUID()) {
  const rows = await asRole<{ ok: boolean }>(
    'service_role',
    'select register_session_v2($1, $2, $3, $4, $5, $6) as ok',
    [id, 'ar', null, cohort, 'webxr-0.1.0', token === null ? null : hashOf(token)],
  );
  return { id, ok: rows[0]!.ok };
}
const erase = async (id: string, secret: string) =>
  (await asRole<{ n: number }>('anon', 'select erase_session($1, $2) as n', [id, secret]))[0]!.n;
const storedHash = async (id: string) =>
  (await db.query<{ h: string | null }>(`select encode(erase_hash, 'hex') as h from trainee_sessions where id = $1`, [id])).rows[0]?.h ?? null;
const sessionRows = async (id: string) =>
  (await db.query<{ n: number }>('select count(*)::int as n from trainee_sessions where id = $1', [id])).rows[0]!.n;

beforeAll(async () => {
  template = new PGlite();
  await template.exec(SUPABASE_DEFAULTS);
  for (const m of MIGRATIONS) await template.exec(m);
  await template.exec(`insert into cohorts (code, name) values ('BGD-24A7', 'Baghdad class A')`);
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

describe('register_session_v2', () => {
  it('registers like register_session and stores only the hash, never the token', async () => {
    const token = newToken();
    const { id, ok } = await registerV2(token, 'BGD-24A7');
    expect(ok).toBe(true);
    const row = (await db.query<{ app: string; cohort_code: string }>('select app, cohort_code from trainee_sessions where id = $1', [id])).rows[0]!;
    expect(row).toEqual({ app: 'webxr-client', cohort_code: 'BGD-24A7' });
    expect(await storedHash(id)).toBe(hashOf(token));
  });

  it('keeps register_session answers (unknown class: false, session kept without a class)', async () => {
    const { id, ok } = await registerV2(newToken(), 'ZZZ-0000');
    expect(ok).toBe(false);
    expect(await sessionRows(id)).toBe(1);
  });

  it('works without a hash, like before', async () => {
    const { id, ok } = await registerV2(null);
    expect(ok).toBe(true);
    expect(await storedHash(id)).toBeNull();
  });

  it('refuses a malformed hash before storing anything', async () => {
    const id = randomUUID();
    await expect(
      asRole('service_role', 'select register_session_v2($1, $2, $3, $4, $5, $6)', [id, 'ar', null, null, 'x', 'not-a-hash']),
    ).rejects.toMatchObject({ code: '22023' });
    expect(await sessionRows(id)).toBe(0);
  });

  it('never replaces a hash, never touches a lab session, never adds a hash to an older session', async () => {
    const first = newToken();
    const { id } = await registerV2(first);
    await registerV2(newToken(), null, id);
    expect(await storedHash(id)).toBe(hashOf(first));

    // A lab session with the same id: register_session does nothing (conflict), and no hash is added.
    const labId = randomUUID();
    await asRole('anon', 'select register_lab_session($1, $2, $3, $4, $5, $6, $7)', [labId, '25+', null, null, 'lab-0.1.0', 'ar', null]);
    await registerV2(newToken(), null, labId);
    expect(await storedHash(labId)).toBeNull();

    // An older webxr-client session (created more than 1 hour ago).
    const oldId = randomUUID();
    await db.query('select register_session($1, $2, $3, $4, $5)', [oldId, 'ar', null, null, 'webxr-0.1.0']);
    await db.query(`update trainee_sessions set created_at = now() - interval '2 hours' where id = $1`, [oldId]);
    const token = newToken();
    await registerV2(token, null, oldId);
    expect(await storedHash(oldId)).toBeNull();
    expect(await erase(oldId, token)).toBe(0);
  });
});

describe('erase_session for webxr-client sessions', () => {
  it('a visitor holding the token deletes the session and its results', async () => {
    const token = newToken();
    const { id } = await registerV2(token);
    await db.query('select record_result($1, $2, $3, $4, $5, $6)', [id, 'generator-overload', 80, true, 300, 1.25]);
    expect(await erase(id, newToken())).toBe(0); // wrong token
    expect(await sessionRows(id)).toBe(1);
    expect(await erase(id, token)).toBe(2); // 1 session + 1 result
    expect(await sessionRows(id)).toBe(0);
    expect((await db.query<{ n: number }>('select count(*)::int as n from scenario_results where session_id = $1', [id])).rows[0]!.n).toBe(0);
  });
});

describe('privileges and settings', () => {
  it('visitors cannot call register_session_v2 (like register_session); service_role can', async () => {
    const args = [randomUUID(), 'ar', null, null, 'x', hashOf(newToken())];
    await expect(asRole('anon', 'select register_session_v2($1, $2, $3, $4, $5, $6)', args)).rejects.toThrow(/permission denied/);
    await expect(asRole('authenticated', 'select register_session_v2($1, $2, $3, $4, $5, $6)', args)).rejects.toThrow(/permission denied/);
    const rows = (await db.query<{ anon: boolean; auth: boolean; svc: boolean; pub: boolean; secdef: boolean; cfg: string[] }>(`
      select has_function_privilege('anon', p.oid, 'execute') as anon,
        has_function_privilege('authenticated', p.oid, 'execute') as auth,
        has_function_privilege('service_role', p.oid, 'execute') as svc,
        coalesce(exists (select 1 from aclexplode(p.proacl) a where a.grantee = 0 and a.privilege_type = 'EXECUTE'), false) as pub,
        p.prosecdef as secdef, p.proconfig as cfg
      from pg_proc p where p.oid = 'public.register_session_v2(uuid, text, text, text, text, text)'::regprocedure`)).rows;
    expect(rows).toEqual([{ anon: false, auth: false, svc: true, pub: false, secdef: true, cfg: ['search_path=""'] }]);
  });
});
