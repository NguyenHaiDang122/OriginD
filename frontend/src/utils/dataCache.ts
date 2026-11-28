/**
 * Lightweight, high-performance in-memory and sessionStorage cache
 * Implements SWR (Stale-While-Revalidate) pattern for instant page switching.
 */

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const memoryStore = new Map<string, CacheEntry<any>>();
const DEFAULT_TTL = 10 * 60 * 1000; // 10 minutes

export function getDataCache<T>(key: string, maxAgeMs = DEFAULT_TTL): T | null {
  // 1. Check in-memory store (fastest, 0ms)
  const memEntry = memoryStore.get(key);
  if (memEntry && Date.now() - memEntry.timestamp < maxAgeMs) {
    return memEntry.data as T;
  }

  // 2. Fallback to sessionStorage (preserves instant load across F5 refresh)
  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      const raw = sessionStorage.getItem(`cache_${key}`);
      if (raw) {
        const parsed = JSON.parse(raw) as CacheEntry<T>;
        if (parsed && Date.now() - parsed.timestamp < maxAgeMs) {
          memoryStore.set(key, parsed);
          return parsed.data;
        }
      }
    }
  } catch {
    // Ignore storage quota or parsing errors
  }

  return null;
}

export function setDataCache<T>(key: string, data: T): void {
  const entry: CacheEntry<T> = {
    data,
    timestamp: Date.now(),
  };

  memoryStore.set(key, entry);

  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      sessionStorage.setItem(`cache_${key}`, JSON.stringify(entry));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function clearDataCache(keyPrefix?: string): void {
  if (!keyPrefix) {
    memoryStore.clear();
    try {
      if (typeof window !== "undefined" && window.sessionStorage) {
        Object.keys(sessionStorage).forEach((k) => {
          if (k.startsWith("cache_")) {
            sessionStorage.removeItem(k);
          }
        });
      }
    } catch {}
    return;
  }

  // Clear specific prefix
  for (const k of memoryStore.keys()) {
    if (k.startsWith(keyPrefix)) {
      memoryStore.delete(k);
    }
  }

  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      Object.keys(sessionStorage).forEach((k) => {
        if (k.startsWith(`cache_${keyPrefix}`)) {
          sessionStorage.removeItem(k);
        }
      });
    }
  } catch {}
}
