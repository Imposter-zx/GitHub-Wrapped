import { z } from "zod";
import { APP_CONFIG, buildGitHubHeaders } from "@/lib/config";
import { getServerEnv } from "@/lib/env";
import { isAllowedGitHubApiUrl } from "./pagination";
import {
  classifyGitHubError,
  type ClassifiedGitHubError,
  type RateLimitBucket,
  RateLimitManager,
  type RateLimitSnapshot,
} from "./rate-limit-manager";

export interface GitHubRequestOptions<T> {
  /** Relative API path (e.g. "/users/octocat") or validated Link URL */
  pathOrUrl: string;
  schema: z.ZodType<T>;
  bucket?: RateLimitBucket;
  /** Must be false for Search API endpoints to guarantee public-only search results */
  allowAuth?: boolean;
  timeoutMs?: number;
  rateLimitManager?: RateLimitManager;
}

export type GitHubClientResult<T> =
  | {
      ok: true;
      status: number;
      data: T;
      linkHeader: string | null;
      requestId: string | null;
      rateLimit: RateLimitSnapshot;
    }
  | {
      ok: false;
      error: ClassifiedGitHubError;
      requestId: string | null;
    };

const DEFAULT_TIMEOUT_MS = 10_000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function resolveGitHubUrl(pathOrUrl: string): string {
  const env = getServerEnv();
  if (pathOrUrl.startsWith("https://")) {
    if (!isAllowedGitHubApiUrl(pathOrUrl)) {
      throw new Error(
        "Refused non-GitHub API URL. Only https://api.github.com is permitted."
      );
    }
    return pathOrUrl;
  }

  if (!pathOrUrl.startsWith("/")) {
    throw new Error("GitHub API path must start with '/'.");
  }

  const base = env.GITHUB_API_BASE_URL.replace(/\/+$/, "");
  return `${base}${pathOrUrl}`;
}

/**
 * Centralized, server-only typed GitHub REST client.
 * Never exposes tokens, enforces URL allowlisting, validates responses with Zod,
 * and handles retries/rate limits cleanly.
 */
export async function githubFetch<T>(
  options: GitHubRequestOptions<T>
): Promise<GitHubClientResult<T>> {
  const {
    pathOrUrl,
    schema,
    bucket = "core",
    allowAuth = true,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    rateLimitManager = new RateLimitManager(),
  } = options;

  const url = resolveGitHubUrl(pathOrUrl);

  if (rateLimitManager.isQuotaExhausted(bucket)) {
    return {
      ok: false,
      requestId: null,
      error: {
        kind: "primary_rate_limit",
        status: 429,
        message: `Skipped request because ${bucket} quota is exhausted.`,
        retryable: false,
        retryAfterMs: null,
        rateLimit: rateLimitManager.getSnapshot(bucket),
      },
    };
  }

  const headers = buildGitHubHeaders({ includeAuth: allowAuth });
  const maxRetries = rateLimitManager.maxRetries;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method: "GET",
        headers,
        signal: controller.signal,
        cache: "no-store",
      });
      clearTimeout(timer);

      const requestId = response.headers.get("x-github-request-id");
      const rateLimit = rateLimitManager.recordHeaders(
        response.headers,
        bucket
      );

      if (response.status === 202) {
        return {
          ok: false,
          requestId,
          error: classifyGitHubError(
            202,
            response.headers,
            "Accepted",
            bucket
          ),
        };
      }

      if (!response.ok) {
        const bodyText = await response.text().catch(() => "");
        const classified = classifyGitHubError(
          response.status,
          response.headers,
          bodyText,
          bucket
        );

        if (classified.retryable && attempt < maxRetries) {
          await sleep(
            rateLimitManager.computeBackoffMs(attempt, classified.retryAfterMs)
          );
          continue;
        }

        return { ok: false, requestId, error: classified };
      }

      const json: unknown = await response.json();
      const parsed = schema.safeParse(json);
      if (!parsed.success) {
        return {
          ok: false,
          requestId,
          error: {
            kind: "invalid_response",
            status: response.status,
            message: `GitHub response validation failed: ${parsed.error.issues
              .slice(0, 3)
              .map((i) => `${i.path.join(".")}: ${i.message}`)
              .join("; ")}`,
            retryable: false,
            retryAfterMs: null,
            rateLimit,
          },
        };
      }

      return {
        ok: true,
        status: response.status,
        data: parsed.data,
        linkHeader: response.headers.get("link"),
        requestId,
        rateLimit,
      };
    } catch (err) {
      clearTimeout(timer);
      const isAbort =
        err instanceof Error && err.name === "AbortError";

      if (attempt < maxRetries) {
        await sleep(rateLimitManager.computeBackoffMs(attempt));
        continue;
      }

      return {
        ok: false,
        requestId: null,
        error: {
          kind: isAbort ? "timeout" : "network_error",
          status: 0,
          message: isAbort
            ? `GitHub API request timed out after ${timeoutMs}ms.`
            : "Network error communicating with GitHub API.",
          retryable: false,
          retryAfterMs: null,
          rateLimit: rateLimitManager.getSnapshot(bucket),
        },
      };
    }
  }

  return {
    ok: false,
    requestId: null,
    error: {
      kind: "unavailable",
      status: 0,
      message: `${APP_CONFIG.name} GitHub client exhausted retry attempts.`,
      retryable: false,
      retryAfterMs: null,
      rateLimit: rateLimitManager.getSnapshot(bucket),
    },
  };
}
