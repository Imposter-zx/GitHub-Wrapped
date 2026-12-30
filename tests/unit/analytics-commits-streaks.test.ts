// @vitest-environment node
import { describe, expect, it } from "vitest";
import { generateAnnualReplayReport } from "@/lib/analytics";
import { createCollectedMetric } from "@/lib/github/completeness";
import type { PublicYearDataset } from "@/lib/github/collect-year";

export function makeBaseDataset(
  overrides: Partial<PublicYearDataset> = {}
): PublicYearDataset {
  const year = overrides.year ?? 2025;
  const collectedAt = overrides.collectedAt ?? `${year}-12-31T23:59:59.000Z`;
  return {
    username: "octocat",
    year,
    collectedAt,
    cacheHit: false,
    profile: createCollectedMetric({
      value: {
        user: {
          id: 1,
          login: "octocat",
          name: "The Octocat",
          avatarUrl: "https://avatars.githubusercontent.com/u/1",
          htmlUrl: "https://github.com/octocat",
          bio: null,
          company: null,
          location: null,
          blog: null,
          publicRepos: 5,
          publicGists: 0,
          followers: 100,
          following: 5,
          createdAt: "2015-01-01T00:00:00.000Z",
        },
        orgs: [],
        notFound: false,
      },
      status: "verified",
      source: "GET /users/{username}",
      definition: "Profile",
    }),
    repositories: createCollectedMetric({
      value: { owned: [], external: [], excludedCount: 0 },
      status: "zero",
      source: "GET /users/{username}/repos",
      definition: "Repos",
    }),
    commits: createCollectedMetric({
      value: { commits: [], reportedTotalCount: 0, subdividedRangesCount: 0 },
      status: "zero",
      source: "GET /search/commits",
      definition: "Publicly Indexed Authored Commits",
    }),
    issuesAndPRs: createCollectedMetric({
      value: { prsCreated: [], prsMerged: [], issuesCreated: [] },
      status: "zero",
      source: "GET /search/issues",
      definition: "PRs and Issues",
    }),
    languages: createCollectedMetric({
      value: {
        languages: [],
        totalBytes: 0,
        inspectedRepos: [],
        skippedRepos: [],
      },
      status: "zero",
      source: "GET /repos/{owner}/{repo}/languages",
      definition: "Languages",
    }),
    starHistory: createCollectedMetric({
      value: {
        totalStarsAddedInYear: 0,
        currentOwnedNonForkStarsSnapshot: 0,
        repos: [],
        scannedRepos: [],
        skippedRepos: [],
        hasBoundaryUncertainty: false,
      },
      status: "zero",
      source: "GET /repos/{owner}/{repo}/stargazers/history",
      definition: "Stars",
    }),
    ...overrides,
  };
}

describe("Analytics: commits, UTC boundaries, leap years, and streaks", () => {
  it("A, B, C: distinguishes verified zero from unavailable and rate_limited without substituting 0", () => {
    const zeroDataset = makeBaseDataset();
    const zeroReport = generateAnnualReplayReport(zeroDataset);
    expect(zeroReport.metrics.totalCommits.status).toBe("zero");
    expect(zeroReport.metrics.totalCommits.value).toBe(0);

    const rateLimitedDataset = makeBaseDataset({
      commits: createCollectedMetric({
        value: { commits: [], reportedTotalCount: 0, subdividedRangesCount: 0 },
        status: "rate_limited",
        source: "GET /search/commits",
        definition: "Publicly Indexed Authored Commits",
        rateLimitComplete: false,
        limitation: "Search rate limit exceeded",
      }),
    });
    const rlReport = generateAnnualReplayReport(rateLimitedDataset);
    expect(rlReport.metrics.totalCommits.status).toBe("rate_limited");
    expect(rlReport.metrics.totalCommits.value).toBeNull();
    expect(rlReport.commitActivity.streak.value).toBeNull();
  });

  it("D, E, F, G, H, I, J: handles leap year Feb 29, UTC boundaries, SHA dedup, and observed streaks", () => {
    const dataset = makeBaseDataset({
      year: 2024,
      collectedAt: "2025-01-05T00:00:00.000Z",
      commits: createCollectedMetric({
        value: {
          reportedTotalCount: 5,
          subdividedRangesCount: 0,
          commits: [
            // Duplicate SHA should count once
            {
              sha: "sha1",
              authorLogin: "octocat",
              authorDate: "2024-02-28T23:59:59.000Z",
              message: "day 1",
              repositoryFullName: "octocat/app",
              repositoryVisibility: "public",
              htmlUrl: "https://github.com/octocat/app/commit/sha1",
            },
            {
              sha: "sha1",
              authorLogin: "octocat",
              authorDate: "2024-02-28T23:59:59.000Z",
              message: "day 1 dup",
              repositoryFullName: "octocat/app",
              repositoryVisibility: "public",
              htmlUrl: "https://github.com/octocat/app/commit/sha1",
            },
            // Leap day!
            {
              sha: "sha2",
              authorLogin: "octocat",
              authorDate: "2024-02-29T12:00:00.000Z",
              message: "leap day",
              repositoryFullName: "octocat/app",
              repositoryVisibility: "public",
              htmlUrl: "https://github.com/octocat/app/commit/sha2",
            },
            // March 1 -> 3-day consecutive streak across Feb 28 -> Feb 29 -> Mar 1
            {
              sha: "sha3",
              authorLogin: "octocat",
              authorDate: "2024-03-01T00:00:00.000Z",
              message: "mar 1",
              repositoryFullName: "octocat/app",
              repositoryVisibility: "public",
              htmlUrl: "https://github.com/octocat/app/commit/sha3",
            },
            // Outside 2024 UTC window (must be excluded)
            {
              sha: "sha4",
              authorLogin: "octocat",
              authorDate: "2025-01-01T00:00:00.000Z",
              message: "next year",
              repositoryFullName: "octocat/app",
              repositoryVisibility: "public",
              htmlUrl: "https://github.com/octocat/app/commit/sha4",
            },
          ],
        },
        status: "verified",
        source: "GET /search/commits",
        definition: "Publicly Indexed Authored Commits",
      }),
    });

    const report = generateAnnualReplayReport(dataset);
    expect(report.commitActivity.totalCommits.value).toBe(3);
    expect(report.commitActivity.activeDaysCount.value).toBe(3);
    expect(report.commitActivity.monthlyDistribution[1].commits).toBe(2); // Feb
    expect(report.commitActivity.monthlyDistribution[2].commits).toBe(1); // Mar
    expect(report.commitActivity.streak.value).toEqual({
      label: "Observed Public Commit Streak",
      longestDays: 3,
      startDate: "2024-02-28",
      endDate: "2024-03-01",
      isLowerBound: false,
    });
  });

  it("K: marks incomplete streak as an observed lower bound", () => {
    const dataset = makeBaseDataset({
      commits: createCollectedMetric({
        value: {
          reportedTotalCount: 1500,
          subdividedRangesCount: 1,
          commits: [
            {
              sha: "s1",
              authorLogin: "octocat",
              authorDate: "2025-01-01T10:00:00.000Z",
              message: "jan 1",
              repositoryFullName: "octocat/app",
              repositoryVisibility: "public",
              htmlUrl: "https://github.com/octocat/app/commit/s1",
            },
          ],
        },
        status: "incomplete",
        source: "GET /search/commits",
        definition: "Publicly Indexed Authored Commits",
        paginationComplete: false,
      }),
    });

    const report = generateAnnualReplayReport(dataset);
    expect(report.commitActivity.totalCommits.status).toBe("incomplete");
    expect(report.commitActivity.streak.status).toBe("incomplete");
    expect(report.commitActivity.streak.value?.isLowerBound).toBe(true);
  });
});
