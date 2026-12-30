// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { InMemoryCacheStore } from "@/lib/cache/memory-cache";
import {
  getTtlForResource,
  ReplayCacheCoordinator,
} from "@/lib/cache/replay-cache";
import {
  ClientThrottleGuard,
  ConcurrencySemaphore,
  replayRequestSchema,
} from "@/lib/github/abuse-protection";
import { collectPublicGitHubYear } from "@/lib/github/collect-year";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Cache expiration, TTLs, and request coalescing", () => {
  it("Q: expires entries after TTL and uses longer TTL for finalized historical years", async () => {
    expect(getTtlForResource("dataset", 2023, 2026)).toBe(86_400);
    expect(getTtlForResource("dataset", 2026, 2026)).toBe(1800);

    vi.useFakeTimers();
    try {
      const store = new InMemoryCacheStore();
      await store.set("k", "val", 10);
      expect(await store.get("k")).toBe("val");
      vi.advanceTimersByTime(10_001);
      expect(await store.get("k")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("R: coalesces concurrent in-flight requests for the same cache key", async () => {
    const coordinator = new ReplayCacheCoordinator(new InMemoryCacheStore());
    let calls = 0;
    const fetcher = async () => {
      calls += 1;
      await new Promise((r) => setTimeout(r, 20));
      return { value: { ok: true }, shouldCache: true };
    };

    const [a, b, c] = await Promise.all([
      coordinator.getOrFetch("same-key", 60, fetcher),
      coordinator.getOrFetch("same-key", 60, fetcher),
      coordinator.getOrFetch("same-key", 60, fetcher),
    ]);

    expect(calls).toBe(1);
    expect(a.value).toEqual({ ok: true });
    expect(b.value).toEqual({ ok: true });
    expect(c.value).toEqual({ ok: true });
  });
});

describe("Abuse protection and partial report collection", () => {
  it("T1: validates username/year, throttles repeated client requests, and bounds concurrency", async () => {
    expect(replayRequestSchema.safeParse({ username: "octocat", year: 2025 }).success).toBe(true);
    expect(replayRequestSchema.safeParse({ username: "-bad-", year: 2025 }).success).toBe(false);

    const throttle = new ClientThrottleGuard(2, 60_000);
    expect(throttle.check("1.2.3.4", 1000).allowed).toBe(true);
    expect(throttle.check("1.2.3.4", 2000).allowed).toBe(true);
    const blocked = throttle.check("1.2.3.4", 3000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    const sem = new ConcurrencySemaphore(1);
    const p1 = sem.tryAcquire(async () => {
      await new Promise((r) => setTimeout(r, 20));
      return "first";
    });
    const p2 = sem.tryAcquire(async () => "second");
    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1).toEqual({ acquired: true, result: "first" });
    expect(r2).toEqual({ acquired: false });
  });

  it("T2: handles partial report collection when Search API is rate-limited", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/users/octocat")) {
        return new Response(
          JSON.stringify({
            login: "octocat",
            id: 583231,
            avatar_url: "https://avatars.githubusercontent.com/u/583231",
            html_url: "https://github.com/octocat",
            public_repos: 1,
            public_gists: 0,
            followers: 10,
            following: 1,
            created_at: "2011-01-25T18:44:36Z",
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      if (url.includes("/orgs")) {
        return new Response(JSON.stringify([]), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (url.includes("/repos")) {
        return new Response(JSON.stringify([]), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      // Search endpoints hit rate limit
      return new Response("API rate limit exceeded", {
        status: 403,
        headers: {
          "x-ratelimit-resource": "search",
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": String(Math.floor(Date.now() / 1000) + 60),
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const dataset = await collectPublicGitHubYear("octocat", 2025, {
      cache: new ReplayCacheCoordinator(new InMemoryCacheStore()),
    });

    expect(dataset.profile.status).toBe("verified");
    expect(dataset.repositories.status).toBe("zero");
    expect(dataset.commits.status).toBe("rate_limited");
    expect(dataset.issuesAndPRs.status).toBe("rate_limited");
  });

  it("T3: propagates rate_limited to languages and starHistory when repositories listing is rate_limited", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/users/octocat")) {
        return new Response(
          JSON.stringify({
            login: "octocat",
            id: 583231,
            avatar_url: "https://avatars.githubusercontent.com/u/583231",
            html_url: "https://github.com/octocat",
            public_repos: 10,
            public_gists: 0,
            followers: 10,
            following: 1,
            created_at: "2011-01-25T18:44:36Z",
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      if (url.includes("/orgs")) {
        return new Response(JSON.stringify([]), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response("API rate limit exceeded", {
        status: 403,
        headers: {
          "x-ratelimit-resource": "core",
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": String(Math.floor(Date.now() / 1000) + 60),
        },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const dataset = await collectPublicGitHubYear("octocat", 2025, {
      cache: new ReplayCacheCoordinator(new InMemoryCacheStore()),
    });

    expect(dataset.repositories.status).toBe("rate_limited");
    expect(dataset.languages.status).toBe("rate_limited");
    expect(dataset.starHistory.status).toBe("rate_limited");
    expect(dataset.starHistory.value.totalStarsAddedInYear).toBeNull();
  });

  it("T4: isolates cache keys per username/year, reuses valid cached reports, and never caches rate_limited datasets", async () => {
    const cache = new ReplayCacheCoordinator(new InMemoryCacheStore());
    let shouldRateLimit = false;

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (shouldRateLimit) {
        return new Response("API rate limit exceeded", {
          status: 403,
          headers: {
            "x-ratelimit-resource": "core",
            "x-ratelimit-remaining": "0",
            "x-ratelimit-reset": String(Math.floor(Date.now() / 1000) + 60),
          },
        });
      }
      if (url.includes("/users/alice") && !url.includes("/repos") && !url.includes("/orgs")) {
        return new Response(
          JSON.stringify({
            login: "alice",
            id: 10,
            avatar_url: "https://avatars.githubusercontent.com/u/10",
            html_url: "https://github.com/alice",
            public_repos: 0,
            public_gists: 0,
            followers: 1,
            following: 0,
            created_at: "2020-01-01T00:00:00Z",
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      if (url.includes("/users/bob") && !url.includes("/repos") && !url.includes("/orgs")) {
        return new Response(
          JSON.stringify({
            login: "bob",
            id: 20,
            avatar_url: "https://avatars.githubusercontent.com/u/20",
            html_url: "https://github.com/bob",
            public_repos: 0,
            public_gists: 0,
            followers: 2,
            following: 0,
            created_at: "2020-01-01T00:00:00Z",
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      if (url.includes("/search/")) {
        return new Response(
          JSON.stringify({ total_count: 0, incomplete_results: false, items: [] }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const alice1 = await collectPublicGitHubYear("alice", 2025, { cache });
    expect(alice1.cacheHit).toBe(false);
    expect(alice1.profile.value.user?.login).toBe("alice");

    const callsAfterAlice = fetchMock.mock.calls.length;
    const alice2 = await collectPublicGitHubYear("alice", 2025, { cache });
    expect(alice2.cacheHit).toBe(true);
    expect(fetchMock.mock.calls.length).toBe(callsAfterAlice); // Zero upstream calls on cache hit

    // Different user must not receive alice's cached data
    const bob1 = await collectPublicGitHubYear("bob", 2025, { cache });
    expect(bob1.cacheHit).toBe(false);
    expect(bob1.profile.value.user?.login).toBe("bob");

    // Rate-limited user must NOT be cached
    shouldRateLimit = true;
    const rl1 = await collectPublicGitHubYear("charlie", 2025, { cache });
    expect(rl1.profile.status).toBe("rate_limited");
    const rl2 = await collectPublicGitHubYear("charlie", 2025, { cache });
    expect(rl2.cacheHit).toBe(false);
  });
});
