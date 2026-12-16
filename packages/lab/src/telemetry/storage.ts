/** Minimal key-value storage (localStorage-compatible), so the logic is testable without a browser. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function memoryStorage(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

/**
 * Browser storage wrapped in try/catch. Storage can be blocked (private
 * browsing, site data off); the lab then keeps working with in-memory storage
 * for the current visit.
 */
export function safeStorage(kind: 'local' | 'session' = 'local'): KeyValueStorage {
  const fallback = memoryStorage();
  const store = (): Storage => (kind === 'local' ? window.localStorage : window.sessionStorage);
  const attempt = <T>(fn: () => T, otherwise: () => T): T => {
    try {
      return fn();
    } catch {
      return otherwise();
    }
  };
  return {
    getItem: (k) => attempt(() => store().getItem(k), () => fallback.getItem(k)),
    setItem: (k, v) => attempt(() => store().setItem(k, v), () => fallback.setItem(k, v)),
    removeItem: (k) => attempt(() => store().removeItem(k), () => fallback.removeItem(k)),
  };
}
