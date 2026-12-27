/**
 * Eighth migration (20261218000000_erase_session.sql): self-service
 * "delete my data" with a per-session erase token whose SHA-256 is stored at
 * registration. Runs every migration on PostgreSQL (PGlite, in-process), as
 * an anonymous website visitor (`anon`) would call the API.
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
].map(migration);

const SUPABASE_DEFAULTS = `
  create role anon nologin; create role authenticated nologin;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
`;

type Band = '15-17' | '18-24' | '25+';

let template: PGlite;
let db: PGlite;

async function asRole<T = Record<string, unknown>>(role: 'anon' | 'authenticated', sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec(`set role ${role}`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec('reset role');
  }
}
const asAnon = <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => asRole<T>('anon', sql, params);

/** What the lab does: a random token on the device, only its SHA-256 (hex) to the server. */
const newToken = () => randomBytes(32).toString('base64url');
const hashOf = (token: string) => createHash('sha256').update(token, 'utf8').digest('hex');

async function registerV2(band: Band, token: string | null, cohort: string | null = null, learnerNo: number | null = null) {
  const id = randomUUID();
  const rows = await asAnon<{ ok: boolean }>(
    'select register_lab_session_v2($1, $2, $3, $4, $5, $6, $7, $8) as ok',
    [id, band, null, cohort, 'lab-0.2.0', 'ar', learnerNo, token === null ? null : hashOf(token)],
  );
  return { id, ok: rows[0]!.ok };
}
async function registerOld(band: Band, cohort: string | null = null) {
  const id = randomUUID();
  await asAnon('select register_lab_session($1, $2, $3, $4, $5, $6, $7)', [id, band, null, cohort, 'lab-0.1.0', 'ar', null]);
  return id;
}
async function fill(id: string) {
  await asAnon('select record_scenario($1, $2, $3, $4, $5)', [id, 's1', true, 0, 60]);
  await asAnon('select record_scenario($1, $2, $3, $4, $5)', [id, 's2', false, 1, 90]);
  await asAnon('select record_quiz($1, $2, $3, $4)', [id, 'pre', 4, 8]);
  await asAnon('select record_item($1, $2, $3)', [id, 'inverter', true]);
}
const erase = async (id: string | null, secret: string | null) =>
  (await asAnon<{ n: number }>('select erase_session($1, $2) as n', [id, secret]))[0]!.n;
const count = async (sql: string, params: unknown[] = []) => (await db.query<{ n: number }>(sql, params)).rows[0]!.n;
const sessionRows = (id: string) => count('select count(*)::int as n from trainee_sessions where id = $1', [id]);
const childRows = (id: string) =>
  count(
    `select ((select count(*) from scenario_results where session_id = $1)
           + (select count(*) from quiz_results where session_id = $1)
           + (select count(*) from items_understood where session_id = $1))::int as n`,
    [id],
  );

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

describe('register_lab_session_v2', () => {
  it('registers like register_lab_session and stores only the hash, never the token', async () => {
    const token = newToken();
    const { id, ok } = await registerV2('18-24', token);
    expect(ok).toBe(true);
    const row = (await db.query<{ h: string; app: string }>(`select encode(erase_hash, 'hex') as h, app from trainee_sessions where id = $1`, [id])).rows[0]!;
    expect(row.app).toBe('lab');
    expect(row.h).toBe(hashOf(token));
    expect(row.h).not.toContain(token);
  });

  it('keeps the existing rules (unknown class code -> false, nothing stored)', async () => {
    const { id, ok } = await registerV2('25+', newToken(), 'ZZZ-0000');
    expect(ok).toBe(false);
    expect(await sessionRows(id)).toBe(0);
  });

  it('works without a token (null hash), like before', async () => {
    const { id, ok } = await registerV2('25+', null);
    expect(ok).toBe(true);
    expect(await count('select count(*)::int as n from trainee_sessions where id = $1 and erase_hash is null', [id])).toBe(1);
  });

  it('refuses a malformed hash before storing anything', async () => {
    const id = randomUUID();
    await expect(
      asAnon('select register_lab_session_v2($1, $2, $3, $4, $5, $6, $7, $8)', [id, '25+', null, null, 'x', 'ar', null, 'not-a-hash']),
    ).rejects.toMatchObject({ code: '22023' });
    expect(await sessionRows(id)).toBe(0);
  });

  it('never replaces an existing hash (a second call with another token is ignored)', async () => {
    const first = newToken();
    const { id } = await registerV2('25+', first);
    await asAnon('select register_lab_session_v2($1, $2, $3, $4, $5, $6, $7, $8)', [id, '25+', null, null, 'x', 'ar', null, hashOf(newToken())]);
    expect((await db.query<{ h: string }>(`select encode(erase_hash, 'hex') as h from trainee_sessions where id = $1`, [id])).rows[0]!.h).toBe(hashOf(first));
  });

  it('cannot add a hash to an older session (created more than 1 hour ago)', async () => {
    const id = await registerOld('25+');
    await db.query(`update trainee_sessions set created_at = now() - interval '2 hours' where id = $1`, [id]);
    const token = newToken();
    await asAnon('select register_lab_session_v2($1, $2, $3, $4, $5, $6, $7, $8)', [id, '25+', null, null, 'x', 'ar', null, hashOf(token)]);
    expect(await count('select count(*)::int as n from trainee_sessions where id = $1 and erase_hash is null', [id])).toBe(1);
    expect(await erase(id, token)).toBe(0);
  });
});

describe('erase_session', () => {
  it('deletes the session and all its results with the right token and returns the count', async () => {
    const token = newToken();
    const { id } = await registerV2('18-24', token, 'BGD-24A7', 7);
    await fill(id);
    expect(await childRows(id)).toBe(4);

    expect(await erase(id, token)).toBe(5); // 1 session + 2 scenarios + 1 quiz + 1 item
    expect(await sessionRows(id)).toBe(0);
    expect(await childRows(id)).toBe(0);
    // Accountability log: count and time only.
    const log = (await db.query<{ rows_deleted: number }>('select rows_deleted from erasure_log')).rows;
    expect(log).toEqual([{ rows_deleted: 5 }]);
    const cols = (await db.query<{ column_name: string }>(
      `select column_name from information_schema.columns where table_schema = 'public' and table_name = 'erasure_log' order by 1`,
    )).rows.map((r) => r.column_name);
    expect(cols).toEqual(['created_at', 'id', 'rows_deleted']);

    // A second call finds nothing.
    expect(await erase(id, token)).toBe(0);
  });

  it('leaves other sessions untouched', async () => {
    const a = newToken();
    const b = newToken();
    const sa = await registerV2('25+', a);
    const sb = await registerV2('25+', b);
    await fill(sa.id);
    await fill(sb.id);
    expect(await erase(sa.id, a)).toBe(5);
    expect(await sessionRows(sb.id)).toBe(1);
    expect(await childRows(sb.id)).toBe(4);
  });

  it('answers 0 identically for a wrong token, an unknown id and a session without a token', async () => {
    const token = newToken();
    const { id } = await registerV2('25+', token);
    const oldId = await registerOld('25+');

    expect(await erase(id, newToken())).toBe(0); // existing id, wrong token
    expect(await erase(randomUUID(), token)).toBe(0); // unknown id
    expect(await erase(oldId, token)).toBe(0); // existing id, no token stored
    expect(await erase(id, '')).toBe(0); // malformed
    expect(await erase(id, 'short')).toBe(0); // malformed
    expect(await erase(null, token)).toBe(0); // null id
    expect(await erase(id, null)).toBe(0); // null token
    expect(await erase(id, hashOf(token))).toBe(0); // the stored hash is not the token

    expect(await sessionRows(id)).toBe(1);
    expect(await sessionRows(oldId)).toBe(1);
    // Every failure is logged as a time only; nothing in erasure_log.
    expect(await count('select count(*)::int as n from erase_attempts')).toBe(8);
    expect(await count('select count(*)::int as n from erasure_log')).toBe(0);
  });

  it('limits failed attempts (300 per 10 minutes in total), but the right token always passes', async () => {
    const token = newToken();
    const { id } = await registerV2('25+', token);
    await fill(id);
    await db.exec(`insert into erase_attempts (created_at) select now() - interval '1 minute' from generate_series(1, 300)`);

    // Over the limit: a failure is refused with 54000, for a real id as for a random one.
    await expect(erase(id, newToken())).rejects.toMatchObject({ code: '54000' });
    await expect(erase(randomUUID(), newToken())).rejects.toMatchObject({ code: '54000' });
    expect(await count('select count(*)::int as n from erase_attempts')).toBe(300);

    // The holder of the token is never blocked.
    expect(await erase(id, token)).toBe(5);
  });

  it('cleans attempt rows older than 1 hour and lets failures through again after the window', async () => {
    await db.exec(`insert into erase_attempts (created_at) select now() - interval '2 hours' from generate_series(1, 400)`);
    await db.exec(`insert into erase_attempts (created_at) select now() - interval '20 minutes' from generate_series(1, 300)`);
    expect(await erase(randomUUID(), newToken())).toBe(0);
    // 400 old rows removed; 300 outside the 10-minute window kept; 1 new.
    expect(await count('select count(*)::int as n from erase_attempts')).toBe(301);
  });

  it('removes the erased session from the public totals', async () => {
    const tokens = Array.from({ length: 5 }, newToken);
    const ids: string[] = [];
    for (const t of tokens) ids.push((await registerV2('25+', t, 'BGD-24A7')).id);
    const before = (await asAnon<{ s: { verifiedTrainees: number } }>('select get_public_stats_v2() as s'))[0]!.s;
    expect(before.verifiedTrainees).toBe(5);
    expect(await erase(ids[0]!, tokens[0]!)).toBe(1);
    const after = (await asAnon<{ s: { verifiedTrainees: number } }>('select get_public_stats_v2() as s'))[0]!.s;
    expect(after.verifiedTrainees).toBe(4);
  });
});

describe('privileges and settings', () => {
  it('visitors can call the two functions but cannot read or write the new tables or the hash', async () => {
    await expect(asAnon('select * from erase_attempts')).rejects.toThrow(/permission denied/);
    await expect(asAnon('select * from erasure_log')).rejects.toThrow(/permission denied/);
    await expect(asAnon('insert into erasure_log (rows_deleted) values (1)')).rejects.toThrow(/permission denied/);
    await expect(asAnon('select erase_hash from trainee_sessions')).rejects.toThrow(/permission denied/);
    await expect(asRole('authenticated', 'select * from erase_attempts')).rejects.toThrow(/permission denied/);
    expect(await erase(randomUUID(), newToken())).toBe(0);
    expect((await asRole<{ n: number }>('authenticated', 'select erase_session($1, $2) as n', [randomUUID(), newToken()]))[0]!.n).toBe(0);
  });

  it('grants are explicit: anon and authenticated yes, PUBLIC no', async () => {
    const rows = (await db.query<{ fn: string; anon: boolean; auth: boolean; pub: boolean }>(`
      select p.proname as fn,
        has_function_privilege('anon', p.oid, 'execute') as anon,
        has_function_privilege('authenticated', p.oid, 'execute') as auth,
        coalesce(exists (
          select 1 from aclexplode(p.proacl) a where a.grantee = 0 and a.privilege_type = 'EXECUTE'
        ), false) as pub
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.proname in ('erase_session', 'register_lab_session_v2')
      order by 1`)).rows;
    expect(rows).toEqual([
      { fn: 'erase_session', anon: true, auth: true, pub: false },
      { fn: 'register_lab_session_v2', anon: true, auth: true, pub: false },
    ]);
  });

  it('both functions are SECURITY DEFINER with an empty search_path, and RLS is on for the new tables', async () => {
    const fns = (await db.query<{ fn: string; secdef: boolean; cfg: string[] | null }>(`
      select p.proname as fn, p.prosecdef as secdef, p.proconfig as cfg
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.proname in ('erase_session', 'register_lab_session_v2')
      order by 1`)).rows;
    for (const f of fns) {
      expect(f.secdef).toBe(true);
      expect(f.cfg).toEqual(['search_path=""']);
    }
    const rls = (await db.query<{ relname: string; relrowsecurity: boolean }>(`
      select relname, relrowsecurity from pg_class
      where relnamespace = 'public'::regnamespace and relname in ('erase_attempts', 'erasure_log') order by 1`)).rows;
    expect(rls).toEqual([
      { relname: 'erase_attempts', relrowsecurity: true },
      { relname: 'erasure_log', relrowsecurity: true },
    ]);
  });
});
