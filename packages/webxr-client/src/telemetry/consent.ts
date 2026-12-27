import type { KeyValueStorage } from './storage';
import type { Gender } from './types';

/** The trainee's choice on this device. Stored locally only. */
export interface ConsentRecord {
  choice: 'share' | 'none';
  sessionId: string;
  gender: Gender;
  cohortCode: string | null;
  decidedAt: string;
}

const KEY = 'solarmind.consent.v1';

export function loadConsent(storage: KeyValueStorage): ConsentRecord | null {
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ConsentRecord;
    return parsed.choice === 'share' || parsed.choice === 'none' ? parsed : null;
  } catch {
    return null;
  }
}

export function saveConsent(storage: KeyValueStorage, record: ConsentRecord): void {
  storage.setItem(KEY, JSON.stringify(record));
}

export function clearConsent(storage: KeyValueStorage): void {
  storage.removeItem(KEY);
}

/** A random identifier with no link to the person or device hardware. */
export function newSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  // Fallback for very old browsers: RFC 4122 version 4 layout from Math.random.
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/** Cohort codes are upper-case letters, digits and dashes (4–32 characters), matching the database rule. */
export function normalizeCohortCode(code: string): string | null {
  const value = code.trim().toUpperCase();
  return /^[A-Z0-9-]{4,32}$/.test(value) ? value : null;
}
