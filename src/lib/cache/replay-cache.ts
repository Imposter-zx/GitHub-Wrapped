import type { CacheStore } from "./types";

export type CacheResourceType =
  | "profile"
  | "repos"
  | "languages"
  | "commits"
  | "issues"
  | "star_history"
  | "dataset";

/**
 * Returns differentiated TTLs: shorter for changing current-year data,
 * longer for finalized historical years.
 */
export function getTtlForResource(
  resource: CacheResourceType,
  year?: number,
  currentYear: number = new Date().getUTCFullYear()
): number {
  const isHistoricalYear = year !== undefined && year < currentYear;

  switch (resource) {
    case "profile":
      return 900; // 15 min
    case "repos":
      return 1800; // 30 min
    case "languages":
      return 21_600; // 6 hours (current repo snapshot)
    case "commits":
    case "issues":
    case "star_history":
    case "dataset":
      return isHistoricalYear ? 86_400 : 1800; // 24h for past years, 30m for current year
  }
}

export function buildCacheKey(
  resource: CacheResourceType,
  parts: Record<string, string | number | undefined>
): string {
  const serialized = Object.entries(parts)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${String(v).toLowerCase()}`)
    .join("&");
  return `ghr:v1:${resource}:${serialized}`;
}

/**
 * Coordinates CacheStore lookups with in-flight request coalescing
 * so concurrent requests for the same key share one upstream execution.
 */
export class ReplayCacheCoordinator {
  private readonly inFlight = new Map<string, Promise<unknown>>();

  constructor(private readonly store: CacheStore) {}

  async getOrFetch<T>(
    key: string,
    ttlSeconds: number,
    fetcher: () => Promise<{ value: T; shouldCache?: boolean }>
  ): Promise<{ value: T; cacheHit: boolean }> {
    const cached = await this.store.get<T>(key);
    if (cached !== null) {
      return { value: cached, cacheHit: true };
    }

    const existingPromise = this.inFlight.get(key) as
      | Promise<T>
      | undefined;
    if (existingPromise) {
      const value = await existingPromise;
      return { value, cacheHit: false };
    }

    const pending = (async () => {
      try {
        const result = await fetcher();
        if (result.shouldCache !== false) {
          await this.store.set(key, result.value, ttlSeconds);
        }
        return result.value;
      } finally {
        this.inFlight.delete(key);
      }
    })();

    this.inFlight.set(key, pending);
    const value = await pending;
    return { value, cacheHit: false };
  }

  async invalidate(key: string): Promise<void> {
    await this.store.delete(key);
  }
}
