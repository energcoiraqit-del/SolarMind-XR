/** Anonymous impact telemetry types. Mirrors the API of packages/impact-backend. */

export type Gender = 'female' | 'male' | null;

export interface SessionInfo {
  /** Random UUID generated on this device; linked to nothing else. */
  id: string;
  locale: 'ar' | 'en';
  gender: Gender;
  cohortCode: string | null;
  appVersion: string;
  /**
   * SHA-256 (64 lowercase hex characters) of the erase token kept in this page's memory. Never the token.
   * Absent or null: no token (no Web Crypto, or a session queued by an older version).
   */
  eraseHash?: string | null;
}

export interface ResultInfo {
  sessionId: string;
  scenarioId: string;
  mastery: number;
  completed: boolean;
  durationS: number;
  co2AvoidedKg: number;
}

/** Aggregate statistics returned by get_public_stats(). Null values are suppressed for privacy (fewer than 5 people). */
export interface PublicStats {
  trainees: number;
  verifiedTrainees: number;
  genderReported: number;
  femalePct: number | null;
  scenariosCompleted: number;
  avgMastery: number | null;
  co2AvoidedKg: number;
  updatedAt: string;
}

export interface ImpactTransport {
  /** Returns false if a cohort code was given but not accepted. */
  registerSession(session: SessionInfo): Promise<boolean>;
  recordResult(result: ResultInfo): Promise<void>;
  /**
   * Erases a session with its erase token (erase_session). Returns the number of rows deleted; 0 for an unknown
   * id, a wrong token or a session without a token (the server does not tell these apart).
   */
  eraseSession(id: string, token: string): Promise<number>;
  checkCohort(code: string): Promise<boolean>;
  getPublicStats(): Promise<PublicStats>;
}

/** Transport failure. Retryable errors (offline, server unavailable) stay queued; others are dropped. */
export class TransportError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
  ) {
    super(message);
    this.name = 'TransportError';
  }
}
