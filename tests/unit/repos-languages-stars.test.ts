// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { collectPublicRepoLanguages } from "@/lib/github/languages";
import {
  daysInYear,
  isLeapYear,
  mapStarHistoryWeekToYear,
} from "@/lib/github/normalizers/dates";
import type { NormalizedRepo } from "@/lib/github/normalizers/records";
import { collectPublicRepositories } from "@/lib/github/repositories";
import { collectOwnedRepoStarHistory } from "@/lib/github/star-history";

afterEach(() => {
  vi.restoreAllMocks();
});

const makeRepo = (overrides: Partial<NormalizedRepo> = {}): NormalizedRepo => ({
  id: 1,
  name: "app",
  fullName: "octocat/app",
  ownerLogin: "octocat",
  description: null,
  htmlUrl: "https://github.com/octocat/app",
  createdAt: "2022-01-01T00:00:00.000Z",
  updatedAt: "2025-06-01T00:00:00.000Z",
  pushedAt: "2025-06-01T00:00:00.000Z",
  primaryLanguage: "TypeScript",
  isFork: false,
  isArchived: false,
  defaultBranch: "main",
  stargazersCount: 50,
  forksCount: 5,
  openIssuesCount: 1,
  visibility: "public",
  ...overrides,
});

describe("Public repository filtering", () => {
  it("M: excludes private/ambiguous repos and separates owned vs external repos", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify([
          {
            id: 1,
            name: "own-public",
            full_name: "octocat/own-public",
            html_url: "https://github.com/octocat/own-public",
            private: false,
            visibility: "public",
            fork: false,
            owner: { login: "octocat" },
          },
          {
            id: 2,
            name: "secret-repo",
            full_name: "octocat/secret-repo",
            html_url: "https://github.com/octocat/secret-repo",
            private: true,
            visibility: "private",
            fork: false,
            owner: { login: "octocat" },
          },
          {
            id: 3,
            name: "org-public",
            full_name: "vercel/org-public",
            html_url: "https://github.com/vercel/org-public",
            private: false,
            visibility: "public",
            fork: false,
            owner: { login: "vercel" },
          },
        ]),
        { status: 200, headers: { "content-type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await collectPublicRepositories("octocat");
    expect(res.status).toBe("verified");
    expect(res.value.owned).toHaveLength(1);
    expect(res.value.external).toHaveLength(1);
    expect(res.value.excludedCount).toBe(1);
  });
});

describe("Language aggregation", () => {
  it("N: aggregates bytes within repo budget and marks incomplete when repos are skipped", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ TypeScript: 800, CSS: 200 }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const repos = [
      makeRepo({ id: 1, fullName: "octocat/r1" }),
      makeRepo({ id: 2, fullName: "octocat/r2" }),
    ];

    const res = await collectPublicRepoLanguages(repos, { maxRepos: 1 });
    expect(res.status).toBe("incomplete");
    expect(res.value.inspectedRepos).toEqual(["octocat/r1"]);
    expect(res.value.skippedRepos).toEqual(["octocat/r2"]);
    expect(res.value.languages[0]).toEqual({
      language: "TypeScript",
      bytes: 800,
      percentage: 80,
    });
  });
});

describe("Star history weekly/daily calculations, New Year boundary, and leap years", () => {
  it("P: handles leap years and New Year boundary overlap uncertainty", () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(daysInYear(2024)).toBe(366);
    expect(isLeapYear(2025)).toBe(false);
    expect(daysInYear(2025)).toBe(365);

    // 2024-12-29 (Sunday) -> Sun(29), Mon(30), Tue(31) are 2024; Wed(1)..Sat(4) are 2025
    const unixSunday = Math.floor(Date.UTC(2024, 11, 29) / 1000);
    const mapped2025 = mapStarHistoryWeekToYear(
      unixSunday,
      [10, 10, 10, 5, 5, 5, 5],
      2025
    );
    expect(mapped2025.overlapsYearBoundary).toBe(true);
    expect(mapped2025.starsInTargetYear).toBe(20); // 4 days * 5
  });

  it("O: excludes forks, sums daily year values, and falls back to snapshot on 403/404", async () => {
    const weekIn2025 = Math.floor(Date.UTC(2025, 5, 1) / 1000); // 2025-06-01 Sunday
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("octocat/owned-main")) {
        return new Response(
          JSON.stringify([{ week: weekIn2025, total: 7, days: [1, 1, 1, 1, 1, 1, 1] }]),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      return new Response("Forbidden", { status: 403 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const ownedRepos = [
      makeRepo({ id: 1, fullName: "octocat/owned-main", isFork: false, stargazersCount: 25 }),
      makeRepo({ id: 2, fullName: "octocat/forked-repo", isFork: true, stargazersCount: 999 }),
      makeRepo({ id: 3, fullName: "octocat/restricted-repo", isFork: false, stargazersCount: 40 }),
    ];

    const res = await collectOwnedRepoStarHistory(ownedRepos, 2025);
    // Forked repo (999 stars) must be excluded from owned-repo snapshot & scans
    expect(res.value.currentOwnedNonForkStarsSnapshot).toBe(65);
    expect(res.value.scannedRepos).toEqual([
      "octocat/restricted-repo",
      "octocat/owned-main",
    ]);
    expect(res.value.totalStarsAddedInYear).toBe(7);
    expect(res.status).toBe("incomplete"); // because restricted-repo returned 403
  });
});
