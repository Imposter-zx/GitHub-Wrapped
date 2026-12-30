import { APP_CONFIG } from "@/lib/config";
import type { CacheEntry, CacheStore } from "./types";

/**
 * Bounded in-memory LRU/TTL cache for local development and single-instance testing.
 * Not sufficient on its own for multi-instance production deployments.
 */
export class InMemoryCacheStore implements CacheStore {
  private readonly store = new Map<string, CacheEntry<unknown>>();
  private readonly maxEntries: number;
  private readonly defaultTtlSeconds: number;

  constructor(options?: {
    maxEntries?: number;
    defaultTtlSeconds?: number;
  }) {
    this.maxEntries =
      options?.maxEntries ?? APP_CONFIG.cache.maxEntriesLocalMemory;
    this.defaultTtlSeconds =
      options?.defaultTtlSeconds ?? APP_CONFIG.cache.defaultTtlSeconds;
  }

  async get<T>(key: string): Promise<T | null> {
    const entry = this.store.get(key);
    if (!entry) return null;

    if (Date.now() >= entry.expiresAt) {
      this.store.delete(key);
      return null;
    }

    // Refresh insertion order for LRU eviction
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value as T;
  }

  async set<T>(
    key: string,
    value: T,
    ttlSeconds = this.defaultTtlSeconds
  ): Promise<void> {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }

    const now = Date.now();
    this.store.set(key, {
      value,
      createdAt: now,
      expiresAt: now + ttlSeconds * 1000,
    });
  }

  async delete(key: string): Promise<void> {
    this.store.delete(key);
  }

  async has(key: string): Promise<boolean> {
    return (await this.get(key)) !== null;
  }
}
