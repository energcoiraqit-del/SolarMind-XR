/**
 * Erase token for the self-service "Delete my data" button (14/12/2026; copied from packages/lab/src/telemetry/erase.ts;
 * backend: packages/impact-backend migrations 20261218000000_erase_session.sql and
 * 20261219000000_register_session_erase_hash.sql).
 *
 * For every shared session this app makes a random erase token ON THIS DEVICE. Only its SHA-256 (hex) goes into
 * the offline queue and to the server, once, with the session (register_session_v2). The token itself stays
 * in this page's memory (never localStorage or sessionStorage) and is sent only when the trainee asks to delete
 * their data (erase_session). The server stores the hash only within 1 hour of the session row being created.
 *
 * No Math.random fallback: without Web Crypto there is no token and no hash; the session is then erased only by
 * the manual route (docs/PRIVACY.md section 7).
 */

/** The parts of Web Crypto used here (injectable for tests). */
export type CryptoLike = Pick<Crypto, 'getRandomValues'> & { subtle?: Pick<SubtleCrypto, 'digest'> };

const webCrypto = (): CryptoLike | null => {
  const c = (globalThis as { crypto?: CryptoLike }).crypto;
  return c && typeof c.getRandomValues === 'function' ? c : null;
};

/** base64url without padding (RFC 4648 section 5). */
export function base64url(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** 32 random bytes from crypto.getRandomValues, base64url (43 characters). Null when Web Crypto is missing. */
export function newEraseToken(c: CryptoLike | null = webCrypto()): string | null {
  if (!c || typeof c.subtle?.digest !== 'function') return null; // no hash possible, so no token either
  const bytes = new Uint8Array(32);
  c.getRandomValues(bytes);
  return base64url(bytes);
}

/** Lowercase hex SHA-256 of the UTF-8 token (64 characters). Null when Web Crypto is missing or fails. */
export async function eraseHashOf(token: string, c: CryptoLike | null = webCrypto()): Promise<string | null> {
  if (!c?.subtle || typeof c.subtle.digest !== 'function') return null;
  try {
    const digest = await c.subtle.digest('SHA-256', new TextEncoder().encode(token));
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return null; // for example, crypto.subtle exists but is blocked outside a secure context
  }
}

/** Is this a well-formed hash as the server expects it (64 lowercase hex characters)? */
export const validEraseHash = (h: unknown): h is string => typeof h === 'string' && /^[0-9a-f]{64}$/.test(h);
