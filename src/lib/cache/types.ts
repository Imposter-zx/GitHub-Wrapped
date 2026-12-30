export interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  createdAt: number;
}

/**
 * Modular cache interface so local in-memory caching can be swapped
 * for a shared store (e.g. Redis / Vercel KV) in multi-instance deployments
 * without modifying callers or the analytics engine.
 */
export interface CacheStore {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlSeconds?: number): Promise<void>;
  delete(key: string): Promise<void>;
  has(key: string): Promise<boolean>;
}
