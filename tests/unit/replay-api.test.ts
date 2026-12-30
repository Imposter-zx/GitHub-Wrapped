// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/replay/route";
import { resolveTrustedClientKey } from "@/lib/github/abuse-protection";
import * as collector from "@/lib/github/collect-year";
import { createCollectedMetric } from "@/lib/github/completeness";
import { makeBaseDataset } from "./analytics-commits-streaks.test";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Security: trusted proxy header resolution", () => {
  it("ignores spoofable X-Forwarded-For unless trustProxyHeaders is enabled", () => {
    const headers = new Headers({
      "x-forwarded-for": "1.2.3.4, 5.6.7.8",
      "x-real-ip": "9.9.9.9",
    });
    expect(resolveTrustedClientKey(headers, { trustProxyHeaders: false })).toBe(
      "local-client"
    );
    expect(resolveTrustedClientKey(headers, { trustProxyHeaders: true })).toBe(
      "ip:9.9.9.9"
    );
  });
});

describe("POST /api/replay endpoint", () => {
  it("Y: rejects invalid username and invalid JSON with 400", async () => {
    const badUser = await POST(
      new Request("http://localhost/api/replay", {
        method: "POST",
        body: JSON.stringify({ username: "---invalid---", year: 2025 }),
      })
    );
    expect(badUser.status).toBe(400);

    const badJson = await POST(
      new Request("http://localhost/api/replay", {
        method: "POST",
        body: "{not-json",
      })
    );
    expect(badJson.status).toBe(400);
  });

  it("Z: returns 200 partial report when profile is valid but some collectors are rate_limited", async () => {
    const partialDataset = makeBaseDataset({
      username: "partialuser",
      commits: createCollectedMetric({
        value: { commits: [], reportedTotalCount: 0, subdividedRangesCount: 0 },
        status: "rate_limited",
        source: "GET /search/commits",
        definition: "Publicly Indexed Authored Commits",
        rateLimitComplete: false,
        limitation: "Search API quota exhausted",
      }),
    });
    vi.spyOn(collector, "collectPublicGitHubYear").mockResolvedValueOnce(
      partialDataset
    );

    const res = await POST(
      new Request("http://localhost/api/replay", {
        method: "POST",
        body: JSON.stringify({ username: "partialuser", year: 2025 }),
      })
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.overallDataQuality).toBe("partial");
    expect(body.metrics.totalCommits.status).toBe("rate_limited");
    expect(body.metrics.totalCommits.value).toBeNull();
  });

  it("returns 404 when GitHub user does not exist", async () => {
    const notFoundDataset = makeBaseDataset({
      username: "ghostuser999",
      profile: createCollectedMetric({
        value: { user: null, orgs: [], notFound: true },
        status: "unavailable",
        source: "GET /users/{username}",
        definition: "Profile",
      }),
    });
    vi.spyOn(collector, "collectPublicGitHubYear").mockResolvedValueOnce(
      notFoundDataset
    );

    const res = await POST(
      new Request("http://localhost/api/replay", {
        method: "POST",
        body: JSON.stringify({ username: "ghostuser999", year: 2025 }),
      })
    );
    expect(res.status).toBe(404);
    expect(res.headers.get("x-request-id")).toBeTruthy();
  });

  it("handles unexpected collector exceptions safely without leaking stack traces or tokens", async () => {
    process.env.GITHUB_TOKEN = "ghp_secret_never_leak";
    vi.spyOn(collector, "collectPublicGitHubYear").mockRejectedValueOnce(
      new Error("Internal boom ghp_secret_never_leak")
    );

    try {
      const res = await POST(
        new Request("http://localhost/api/replay", {
          method: "POST",
          body: JSON.stringify({ username: "octocat", year: 2025 }),
        })
      );
      expect(res.status).toBe(500);
      expect(res.headers.get("x-request-id")).toBeTruthy();
      const body = await res.text();
      expect(body).not.toContain("ghp_secret_never_leak");
      expect(body).not.toContain("Internal boom");
    } finally {
      delete process.env.GITHUB_TOKEN;
    }
  });
});
