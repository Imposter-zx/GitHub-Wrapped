export type RateLimitBucket = "core" | "search" | "other";

export type GitHubErrorKind =
  | "authentication_error"
  | "primary_rate_limit"
  | "secondary_rate_limit"
  | "abuse_detection"
  | "permission_denied"
  | "not_found"
  | "validation_error"
  | "pending"
  | "transient_server_error"
  | "timeout"
  | "network_error"
  | "invalid_response"
  | "unavailable";

export interface RateLimitSnapshot {
  resource: RateLimitBucket;
  limit: number | null;
  remaining: number | null;
  resetAtMs: number | null;
  retryAfterSeconds: number | null;
  updatedAtMs: number;
}

export interface ClassifiedGitHubError {
  kind: GitHubErrorKind;
  status: number;
  message: string;
  retryable: boolean;
  retryAfterMs: number | null;
  rateLimit: RateLimitSnapshot | null;
}

const DEFAULT_MAX_RETRIES = 2;
const DEFAULT_BASE_BACKOFF_MS = 400;
const MAX_RETRY_AFTER_MS = 5_000;

function parseOptionalInt(value: string | null): number | null {
  if (!value) return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeResource(raw: string | null): RateLimitBucket {
  if (raw === "core") return "core";
  if (raw === "search") return "search";
  return "other";
}

export function parseRateLimitHeaders(
  headers: Headers,
  fallbackBucket: RateLimitBucket = "core",
  nowMs: number = Date.now()
): RateLimitSnapshot {
  const resourceHeader = headers.get("x-ratelimit-resource");
  const resource = resourceHeader
    ? normalizeResource(resourceHeader)
    : fallbackBucket;
  const limit = parseOptionalInt(headers.get("x-ratelimit-limit"));
  const remaining = parseOptionalInt(headers.get("x-ratelimit-remaining"));
  const resetSeconds = parseOptionalInt(headers.get("x-ratelimit-reset"));
  const retryAfterSeconds = parseOptionalInt(headers.get("retry-after"));

  return {
    resource,
    limit,
    remaining,
    resetAtMs: resetSeconds !== null ? resetSeconds * 1000 : null,
    retryAfterSeconds,
    updatedAtMs: nowMs,
  };
}

/**
 * Classifies GitHub HTTP errors without conflating all 403 responses with rate limits.
 */
export function classifyGitHubError(
  status: number,
  headers: Headers,
  bodyText: string,
  fallbackBucket: RateLimitBucket = "core",
  nowMs: number = Date.now()
): ClassifiedGitHubError {
  const rateLimit = parseRateLimitHeaders(headers, fallbackBucket, nowMs);
  const lower = bodyText.toLowerCase();

  if (status === 202) {
    return {
      kind: "pending",
      status,
      message: "GitHub resource computation is pending (202 Accepted).",
      retryable: false,
      retryAfterMs: null,
      rateLimit,
    };
  }

  if (status === 401) {
    return {
      kind: "authentication_error",
      status,
      message: "GitHub API authentication failed (401). Verify server GITHUB_TOKEN.",
      retryable: false,
      retryAfterMs: null,
      rateLimit,
    };
  }

  if (status === 404) {
    return {
      kind: "not_found",
      status,
      message: "Requested GitHub resource was not found.",
      retryable: false,
      retryAfterMs: null,
      rateLimit,
    };
  }

  if (status === 422) {
    return {
      kind: "validation_error",
      status,
      message: "GitHub API rejected query or pagination parameters (422).",
      retryable: false,
      retryAfterMs: null,
      rateLimit,
    };
  }

  if (status === 403 || status === 429) {
    const retryAfterMs =
      rateLimit.retryAfterSeconds !== null
        ? rateLimit.retryAfterSeconds * 1000
        : null;

    if (
      lower.includes("secondary rate limit") ||
      (status === 429 && rateLimit.remaining !== 0)
    ) {
      return {
        kind: "secondary_rate_limit",
        status,
        message: "GitHub secondary rate limit triggered.",
        retryable: retryAfterMs !== null && retryAfterMs <= MAX_RETRY_AFTER_MS,
        retryAfterMs,
        rateLimit,
      };
    }

    if (lower.includes("abuse detection")) {
      return {
        kind: "abuse_detection",
        status,
        message: "GitHub abuse detection mechanism triggered.",
        retryable: false,
        retryAfterMs,
        rateLimit,
      };
    }

    if (
      rateLimit.remaining === 0 ||
      lower.includes("api rate limit exceeded") ||
      status === 429
    ) {
      return {
        kind: "primary_rate_limit",
        status,
        message: `GitHub ${rateLimit.resource} primary rate limit exhausted.`,
        retryable: false,
        retryAfterMs,
        rateLimit,
      };
    }

    if (status === 403) {
      return {
        kind: "permission_denied",
        status,
        message: "Access forbidden by GitHub API (403).",
        retryable: false,
        retryAfterMs: null,
        rateLimit,
      };
    }
  }

  if (status >= 500 && status <= 599) {
    return {
      kind: "transient_server_error",
      status,
      message: `GitHub server error (${status}).`,
      retryable: true,
      retryAfterMs: null,
      rateLimit,
    };
  }

  return {
    kind: "unavailable",
    status,
    message: `Unexpected GitHub API status (${status}).`,
    retryable: false,
    retryAfterMs: null,
    rateLimit,
  };
}

export class RateLimitManager {
  private readonly buckets: Record<RateLimitBucket, RateLimitSnapshot | null> =
    {
      core: null,
      search: null,
      other: null,
    };
  private secondaryCooldownUntilMs = 0;

  recordHeaders(
    headers: Headers,
    fallbackBucket: RateLimitBucket = "core",
    nowMs: number = Date.now()
  ): RateLimitSnapshot {
    const snapshot = parseRateLimitHeaders(headers, fallbackBucket, nowMs);
    if (
      snapshot.limit !== null ||
      snapshot.remaining !== null ||
      snapshot.resetAtMs !== null
    ) {
      this.buckets[snapshot.resource] = snapshot;
    }
    if (snapshot.retryAfterSeconds !== null) {
      const until = nowMs + snapshot.retryAfterSeconds * 1000;
      if (until > this.secondaryCooldownUntilMs) {
        this.secondaryCooldownUntilMs = until;
      }
    }
    return snapshot;
  }

  getSnapshot(bucket: RateLimitBucket): RateLimitSnapshot | null {
    return this.buckets[bucket];
  }

  isQuotaExhausted(
    bucket: RateLimitBucket,
    reserveBuffer = 0,
    nowMs: number = Date.now()
  ): boolean {
    if (nowMs < this.secondaryCooldownUntilMs) {
      return true;
    }
    const snap = this.buckets[bucket];
    if (!snap || snap.remaining === null) return false;
    if (snap.resetAtMs !== null && nowMs >= snap.resetAtMs) {
      return false;
    }
    return snap.remaining <= reserveBuffer;
  }

  getSecondsUntilReset(
    bucket: RateLimitBucket,
    nowMs: number = Date.now()
  ): number | null {
    const snap = this.buckets[bucket];
    if (!snap?.resetAtMs) return null;
    return Math.max(0, Math.ceil((snap.resetAtMs - nowMs) / 1000));
  }

  computeBackoffMs(
    attempt: number,
    retryAfterMs: number | null = null
  ): number {
    if (retryAfterMs !== null && retryAfterMs > 0) {
      return Math.min(retryAfterMs, MAX_RETRY_AFTER_MS);
    }
    return Math.min(DEFAULT_BASE_BACKOFF_MS * 2 ** attempt, MAX_RETRY_AFTER_MS);
  }

  get maxRetries(): number {
    return DEFAULT_MAX_RETRIES;
  }
}

/**
 * Runs async tasks with a strict upper bound on concurrent executions.
 */
export async function runWithConcurrency<T, R>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const limit = Math.max(1, Math.floor(concurrency));
  const results: R[] = new Array(items.length);
  let nextIndex = 0;

  async function runWorker() {
    while (nextIndex < items.length) {
      const current = nextIndex++;
      results[current] = await worker(items[current], current);
    }
  }

  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    () => runWorker()
  );
  await Promise.all(workers);
  return results;
}
