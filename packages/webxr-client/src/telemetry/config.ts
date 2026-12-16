/**
 * Impact telemetry configuration (set at build time).
 *
 *   VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY  -> send anonymous statistics to Supabase
 *   VITE_IMPACT_MOCK=true                        -> in-memory demo backend (no network)
 *   nothing set                                  -> statistics off; the simulator works the same
 *
 * The Supabase anon/publishable key is designed to be public: the database
 * only allows the secured functions in packages/impact-backend.
 */
export type ImpactMode = 'supabase' | 'mock' | 'off';

const env = import.meta.env;

export const SUPABASE_URL: string | undefined = env.VITE_SUPABASE_URL || undefined;
export const SUPABASE_ANON_KEY: string | undefined = env.VITE_SUPABASE_ANON_KEY || undefined;

export const IMPACT_MODE: ImpactMode =
  SUPABASE_URL && SUPABASE_ANON_KEY ? 'supabase' : env.VITE_IMPACT_MOCK === 'true' ? 'mock' : 'off';

export const APP_VERSION = '0.4.0';

/** Pilot cohort size targeted in the funding application. */
export const COHORT_TARGET = 30;
