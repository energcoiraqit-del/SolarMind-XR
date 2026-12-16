/** Minimal key-value storage interface (localStorage-compatible), so the logic is testable without a browser. */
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
 * localStorage wrapped in try/catch. Storage can be unavailable (private
 * browsing, blocked site data); the app then keeps working with in-memory
 * storage for the current visit.
 */
export function safeStorage(): KeyValueStorage {
  const fallback = memoryStorage();
  const attempt = <T>(fn: () => T, otherwise: () => T): T => {
    try {
      return fn();
    } catch {
      return otherwise();
    }
  };
  return {
    getItem: (k) => attempt(() => localStorage.getItem(k), () => fallback.getItem(k)),
    setItem: (k, v) => attempt(() => localStorage.setItem(k, v), () => fallback.setItem(k, v)),
    removeItem: (k) => attempt(() => localStorage.removeItem(k), () => fallback.removeItem(k)),
  };
}
