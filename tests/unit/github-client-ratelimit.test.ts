// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { githubFetch } from "@/lib/github/client";
import {
  classifyGitHubError,
  parseRateLimitHeaders,
  RateLimitManager,
} from "@/lib/github/rate-limit-manager";

const okSchema = z.object({ login: z.string() });

afterEach(() => {
  vi.restoreAllMocks();
  delete process.env.GITHUB_TOKEN;
});

describe("GitHub client, headers, token isolation, and error classification", () => {
  it("A & B: sends required Accept and X-GitHub-Api-Version headers and rejects non-GitHub URLs", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ login: "octocat" }), {
        status: 200,
        headers: {
          "content-type": "application/json",
          "x-ratelimit-resource": "core",
          "x-ratelimit-limit": "60",
          "x-ratelimit-remaining": "59",
          "x-github-request-id": "REQ-123",
        },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await githubFetch({
      pathOrUrl: "/users/octocat",
      schema: okSchema,
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.login).toBe("octocat");
      expect(res.requestId).toBe("REQ-123");
      expect(res.rateLimit.remaining).toBe(59);
    }

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Record<string, string>;
    expect(headers.Accept).toBe("application/vnd.github+json");
    expect(headers["X-GitHub-Api-Version"]).toBe("2026-03-10");

    await expect(
      githubFetch({
        pathOrUrl: "https://evil.example.com/users/octocat",
        schema: okSchema,
      })
    ).rejects.toThrow(/Refused non-GitHub API URL/);
  });

  it("C: never sends Authorization when allowAuth=false even if GITHUB_TOKEN is set", async () => {
    process.env.GITHUB_TOKEN = "ghp_secret_operator_token";
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ login: "octocat" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    await githubFetch({
      pathOrUrl: "/search/commits?q=author:octocat",
      schema: okSchema,
      bucket: "search",
      allowAuth: false,
    });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBeUndefined();
  });

  it("D & E: distinguishes 403 permission denied, primary rate limit, secondary rate limit, abuse, 404, 422, and 202", () => {
    const perm = classifyGitHubError(403, new Headers(), "Resource not accessible");
    expect(perm.kind).toBe("permission_denied");

    const primaryHeaders = new Headers({
      "x-ratelimit-resource": "core",
      "x-ratelimit-limit": "60",
      "x-ratelimit-remaining": "0",
      "x-ratelimit-reset": "1800000000",
    });
    const primary = classifyGitHubError(
      403,
      primaryHeaders,
      "API rate limit exceeded"
    );
    expect(primary.kind).toBe("primary_rate_limit");
    expect(primary.retryable).toBe(false);

    const secondaryHeaders = new Headers({ "retry-after": "2" });
    const secondary = classifyGitHubError(
      429,
      secondaryHeaders,
      "You have exceeded a secondary rate limit"
    );
    expect(secondary.kind).toBe("secondary_rate_limit");
    expect(secondary.retryable).toBe(true);
    expect(secondary.retryAfterMs).toBe(2000);

    const abuse = classifyGitHubError(
      403,
      new Headers(),
      "You have triggered an abuse detection mechanism"
    );
    expect(abuse.kind).toBe("abuse_detection");

    expect(classifyGitHubError(401, new Headers(), "").kind).toBe(
      "authentication_error"
    );
    expect(classifyGitHubError(404, new Headers(), "").kind).toBe("not_found");
    expect(classifyGitHubError(422, new Headers(), "").kind).toBe(
      "validation_error"
    );
    expect(classifyGitHubError(202, new Headers(), "").kind).toBe("pending");

    const parsed = parseRateLimitHeaders(primaryHeaders, "core", 1000);
    expect(parsed.resetAtMs).toBe(1800000000 * 1000);
  });

  it("F & S: retries transient 500 errors up to maxRetries, and skips requests when quota is exhausted", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("err", { status: 502 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ login: "octocat" }), {
          status: 200,
          headers: {
            "content-type": "application/json",
            "x-ratelimit-resource": "core",
            "x-ratelimit-remaining": "0",
            "x-ratelimit-reset": String(Math.floor(Date.now() / 1000) + 3600),
          },
        })
      );
    vi.stubGlobal("fetch", fetchMock);

    const manager = new RateLimitManager();
    const first = await githubFetch({
      pathOrUrl: "/users/octocat",
      schema: okSchema,
      rateLimitManager: manager,
    });
    expect(first.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Subsequent call should short-circuit without calling fetch
    const second = await githubFetch({
      pathOrUrl: "/users/torvalds",
      schema: okSchema,
      rateLimitManager: manager,
    });
    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.error.kind).toBe("primary_rate_limit");
    }
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
