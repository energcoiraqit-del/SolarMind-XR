/**
 * Types for the lab's training statistics (no names; pseudonymous). They mirror the secured
 * database functions in packages/impact-backend (migration
 * 20261212000000_lab_training_stats.sql). See README.md in this folder for the
 * data dictionary.
 */

export type AgeBand = '15-17' | '18-24' | '25+';

/** 'supabase' sends to the project in VITE_SUPABASE_URL; 'mock' keeps everything in memory; 'off' records nothing. */
export type TelemetryMode = 'supabase' | 'mock' | 'off';

export interface LabSession {
  /** Random UUID made on this device for this training session. Linked to nothing else. */
  id: string;
  ageBand: AgeBand;
  gender: 'female' | 'male' | null;
  /** Class code from the trainer (format AAA-XXXX), or null. The first 3 letters are the governorate. */
  cohort: string | null;
  /**
   * Seat number 1-60 printed on the learner's card by the trainer, or null.
   * Sent only with a valid class code. It is pseudonymous: not personal data on
   * its own, but the school's card list can link it to a name. It is used only to
   * pair the pre-test and post-test of the same seat in the same class across
   * sessions.
   */
  learnerNo: number | null;
  appVersion: string;
  /**
   * Lowercase hex SHA-256 (64 characters) of this session's random erase token (since 14/12/2026). Only the hash
   * is queued and sent (register_lab_session_v2); the token itself stays in memory on this page and is sent only
   * when the trainee presses "Delete my data". Absent in sessions queued by older versions or when the browser
   * has no Web Crypto (then the session can be erased only by the manual route).
   */
  eraseHash?: string;
}

export type QueueItem =
  | { kind: 'session'; payload: LabSession }
  | { kind: 'scenario'; payload: { sessionId: string; scenarioId: string; solvedFirstTry: boolean; hints: number; seconds: number } }
  | { kind: 'quiz'; payload: { sessionId: string; phase: 'pre' | 'post'; score: number; total: number } }
  /** `checkCorrect`: the item's check question was answered right on the first try (true/false); absent = no check yet. */
  | { kind: 'item'; payload: { sessionId: string; itemId: string; checkCorrect?: boolean } };

/** Sends one queued item. Throws TransportError on failure. */
export interface LabTransport {
  send(item: QueueItem): Promise<void>;
  /**
   * Asks the server whether a class code is a real, active class (public.check_cohort).
   * Resolves true/false; throws TransportError when it cannot tell (offline, too many attempts).
   */
  checkCohort?(code: string): Promise<boolean>;
  /**
   * Self-service erasure (public.erase_session): deletes the session and all its results when `token` is the
   * erase token whose hash was stored at registration. Resolves the number of rows deleted (0 = nothing
   * matched: unknown id, wrong token or no token stored, indistinguishable). Throws TransportError on failure
   * (offline, or code 54000 when too many failed attempts were made recently).
   */
  eraseSession?(sessionId: string, token: string): Promise<number>;
}

/**
 * Answer of eraseMyData():
 *   - 'local': the session never left this device; its queued results were removed here and nothing else exists;
 *   - 'erased': the server deleted `rows` rows (the session and all its results);
 *   - 'none': the server found nothing to delete (for example, it had refused the session, or the erase token
 *     could not be attached to it);
 *   - 'retry': offline or the server is busy (too many attempts): try again later;
 *   - 'unavailable': this page cannot prove ownership (no session, no erase token, or recording not configured):
 *     the manual route applies (docs/PRIVACY.md section 7).
 */
export type EraseResult =
  | { status: 'local' }
  | { status: 'erased'; rows: number }
  | { status: 'none' }
  | { status: 'retry' }
  | { status: 'unavailable' };

/** Why the server refused a whole session: 'cohort' = unknown or closed class code; 'other' = anything else. */
export type RefusalReason = 'cohort' | 'other';

/** Answer of the class-code check on the entry screen. */
export type CohortCheck = 'valid' | 'invalid' | 'busy' | 'unknown';

/** Transport failure. Retryable errors (offline, server busy) stay queued; others are dropped. */
export class TransportError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
    /** 'cohort' when the server refused the class code; otherwise the database error code, if any. */
    readonly code: string = '',
  ) {
    super(message);
    this.name = 'TransportError';
  }
}
