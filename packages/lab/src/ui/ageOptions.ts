/**
 * The age question on the start screen (16/12/2026).
 *
 * Pilot 0 (3/1/2027–14/1/2027, Erbil) is for university students aged 18–24 only; the school phase (15–17) waits for
 * ethics approval. So the default build asks: «أقل من 18», 18…24, «25 أو أكثر». Anyone under 18 sees a polite card
 * («this pilot is for ages 18 to 24») and enters explore mode through the existing under-15 path (store.enterLab with
 * an age under 15): nothing is recorded, no telemetry call of any kind, no free-text questions.
 *
 * The school-phase options (under 15, 15, 16, 17, then 18…24, 25+) and their flow (class code, seat number, assent)
 * are unchanged and come back with the build switch VITE_SCHOOL_PHASE=1, to be set only after ethics approval.
 * The store's 15–17 rules (recording only inside a class session with assent) stay in force in every build.
 */

/** Build-time switch, default off: VITE_SCHOOL_PHASE=1 brings back the 15–17 options and the school flow. */
export const SCHOOL_PHASE: boolean = ((import.meta.env?.VITE_SCHOOL_PHASE as string | undefined) ?? '').trim() === '1';

/** The age passed to enterLab for "under 15" (school phase) and for "under 18" (Pilot 0): the explore-only path. */
export const EXPLORE_ONLY_AGE = 14;

export type AgeLabel = 'under15' | 'under18' | 'years' | 'over';
export interface AgeOption { value: number; label: AgeLabel }

/** The options of the age list, in order. */
export function ageOptions(school: boolean = SCHOOL_PHASE): AgeOption[] {
  const first = school ? 15 : 18;
  const years = Array.from({ length: 24 - first + 1 }, (_, i): AgeOption => ({ value: first + i, label: 'years' }));
  return [{ value: EXPLORE_ONLY_AGE, label: school ? 'under15' : 'under18' }, ...years, { value: 25, label: 'over' }];
}

/**
 * Where the start screen goes after the age question:
 * - 'explore': straight into explore mode (school phase, under 15);
 * - 'pilotNote': the polite Pilot 0 card, then explore mode (default build, under 18);
 * - 'norec': the build cannot record (no results backend): one honest card, then explore mode;
 * - 'code': the optional class code, then the usual flow.
 */
export function afterAge(age: number, school: boolean = SCHOOL_PHASE, telemetryOff = false): 'explore' | 'pilotNote' | 'norec' | 'code' {
  if (!school && age < 18) return 'pilotNote';
  if (age < 15) return 'explore';
  return telemetryOff ? 'norec' : 'code';
}
