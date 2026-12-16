/**
 * Class (cohort) codes.
 *
 * Format: `AAA-XXXX`
 *   - AAA:  3 Latin letters for the governorate (for example BGD = Baghdad).
 *   - XXXX: 4 letters or digits chosen by the programme team for one class.
 * Example: `BGD-24A7`. Letters are case-insensitive; spaces around the code are ignored.
 *
 * This is a format check only. The database decides whether the code is a real,
 * active class (table public.cohorts). The governorate prefix is derived from an
 * accepted code on the server, never from the device or its network address.
 */
const COHORT_RE = /^[A-Z]{3}-[A-Z0-9]{4}$/;

export function normalizeCohortCode(code: string): string {
  return code.trim().toUpperCase();
}

export function validCohortCode(code: string): boolean {
  return typeof code === 'string' && COHORT_RE.test(normalizeCohortCode(code));
}

/** Governorate prefix of a valid code (for example 'BGD'), else null. */
export function governorateOf(code: string | null): string | null {
  return code && validCohortCode(code) ? normalizeCohortCode(code).slice(0, 3) : null;
}

/**
 * Number of questions in the fixed pre/post form (packages/lab/src/content/ar/checks.ts, `form`).
 * The database accepts no other total (migration 20261213000000_hardening.sql). Change both together.
 */
export const QUIZ_FORM_TOTAL = 8;

/** Highest seat number a trainer can print on a learner card. */
export const MAX_LEARNER_NO = 60;

/**
 * Learner number: the seat number 1-60 printed on the learner's card by the
 * trainer. Used only inside a class (valid cohort code) to pair the same
 * learner's pre-test and post-test. It is pseudonymous: not personal data on
 * its own, but the school's card list can link it to a name.
 */
export function validLearnerNo(n: unknown): n is number {
  return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= MAX_LEARNER_NO;
}
