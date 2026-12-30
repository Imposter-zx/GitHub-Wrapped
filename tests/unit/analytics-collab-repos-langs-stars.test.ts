// @vitest-environment node
import { describe, expect, it } from "vitest";
import { generateAnnualReplayReport } from "@/lib/analytics";
import { createCollectedMetric } from "@/lib/github/completeness";
import { makeBaseDataset } from "./analytics-commits-streaks.test";

describe("Analytics: PRs, Issues, Repositories, Languages, and Star Impact", () => {
  it("L & M: separates PR created vs merged years and strictly excludes PRs from issues", () => {
    const dataset = makeBaseDataset({
      year: 2025,
      issuesAndPRs: createCollectedMetric({
        value: {
          prsCreated: [
            {
              id: 1,
              number: 10,
              kind: "pr",
              title: "Opened in 2025",
              state: "open",
              repositoryFullName: "vercel/next.js",
              htmlUrl: "https://github.com/vercel/next.js/pull/10",
              createdAt: "2025-06-01T00:00:00.000Z",
              closedAt: null,
              mergedAt: null,
              isDraft: false,
            },
          ],
          prsMerged: [
            // Opened in 2024, merged in 2025 -> counts toward 2025 prsMerged
            {
              id: 2,
              number: 99,
              kind: "pr",
              title: "Opened 2024 merged 2025",
              state: "closed",
              repositoryFullName: "vercel/next.js",
              htmlUrl: "https://github.com/vercel/next.js/pull/99",
              createdAt: "2024-12-20T00:00:00.000Z",
              closedAt: "2025-01-05T00:00:00.000Z",
              mergedAt: "2025-01-05T00:00:00.000Z",
              isDraft: false,
            },
          ],
          issuesCreated: [
            {
              id: 3,
              number: 5,
              kind: "issue",
              title: "Bug",
              state: "closed",
              repositoryFullName: "octocat/app",
              htmlUrl: "https://github.com/octocat/app/issues/5",
              createdAt: "2025-03-10T00:00:00.000Z",
              closedAt: "2025-03-11T00:00:00.000Z",
              mergedAt: null,
              isDraft: false,
            },
          ],
        },
        status: "verified",
        source: "GET /search/issues",
        definition: "PRs and Issues",
      }),
    });

    const report = generateAnnualReplayReport(dataset);
    expect(report.collaboration.pullRequestsCreated.value).toBe(1);
    expect(report.collaboration.pullRequestsMerged.value).toBe(1);
    // Cohort merge rate only inspects prsCreated (0 of 1 merged)
    expect(report.collaboration.mergedRateWithinCreatedCohort).toBe(0);
    expect(report.collaboration.issuesCreated.value).toBe(1);
    expect(report.collaboration.externalRepositoriesWithPRs).toEqual([
      { repositoryFullName: "vercel/next.js", count: 2 },
    ]);
  });

  it("N & O: separates owned vs external repos and excludes forks from owned non-fork metrics", () => {
    const dataset = makeBaseDataset({
      year: 2025,
      repositories: createCollectedMetric({
        value: {
          owned: [
            {
              id: 1,
              name: "own",
              fullName: "octocat/own",
              ownerLogin: "octocat",
              description: null,
              htmlUrl: "https://github.com/octocat/own",
              createdAt: "2025-02-01T00:00:00.000Z",
              updatedAt: "2025-02-02T00:00:00.000Z",
              pushedAt: "2025-02-02T00:00:00.000Z",
              primaryLanguage: "TypeScript",
              isFork: false,
              isArchived: false,
              defaultBranch: "main",
              stargazersCount: 20,
              forksCount: 3,
              openIssuesCount: 0,
              visibility: "public",
            },
            {
              id: 2,
              name: "forked",
              fullName: "octocat/forked",
              ownerLogin: "octocat",
              description: null,
              htmlUrl: "https://github.com/octocat/forked",
              createdAt: "2025-03-01T00:00:00.000Z",
              updatedAt: "2025-03-02T00:00:00.000Z",
              pushedAt: "2025-03-02T00:00:00.000Z",
              primaryLanguage: "Go",
              isFork: true,
              isArchived: false,
              defaultBranch: "main",
              stargazersCount: 500,
              forksCount: 100,
              openIssuesCount: 0,
              visibility: "public",
            },
          ],
          external: [
            {
              id: 3,
              name: "next.js",
              fullName: "vercel/next.js",
              ownerLogin: "vercel",
              description: null,
              htmlUrl: "https://github.com/vercel/next.js",
              createdAt: "2016-01-01T00:00:00.000Z",
              updatedAt: "2025-05-01T00:00:00.000Z",
              pushedAt: "2025-05-01T00:00:00.000Z",
              primaryLanguage: "TypeScript",
              isFork: false,
              isArchived: false,
              defaultBranch: "canary",
              stargazersCount: 120000,
              forksCount: 25000,
              openIssuesCount: 1000,
              visibility: "public",
            },
          ],
          excludedCount: 0,
        },
        status: "verified",
        source: "GET /users/{username}/repos",
        definition: "Repos",
      }),
    });

    const report = generateAnnualReplayReport(dataset);
    expect(report.repositories.ownedCount.value).toBe(2);
    expect(report.repositories.externalCount.value).toBe(1);
    expect(report.repositories.ownedNonForkCreatedInYear.value).toBe(1);
    expect(report.repositories.mostStarredOwnedSnapshot).toHaveLength(1);
    expect(report.repositories.mostStarredOwnedSnapshot[0].fullName).toBe(
      "octocat/own"
    );
  });

  it("P, Q, R, S: preserves weighted language bytes, incomplete language budget, and star boundary uncertainty", () => {
    const dataset = makeBaseDataset({
      languages: createCollectedMetric({
        value: {
          languages: [
            { language: "TypeScript", bytes: 9000, percentage: 90 },
            { language: "Rust", bytes: 1000, percentage: 10 },
          ],
          totalBytes: 10000,
          inspectedRepos: ["octocat/a"],
          skippedRepos: ["octocat/b"],
        },
        status: "incomplete",
        source: "GET /repos/{owner}/{repo}/languages",
        definition: "Languages",
        inspectedCount: 1,
        skippedCount: 1,
        paginationComplete: false,
      }),
      starHistory: createCollectedMetric({
        value: {
          totalStarsAddedInYear: 42,
          currentOwnedNonForkStarsSnapshot: 200,
          repos: [
            {
              repositoryFullName: "octocat/a",
              currentStargazersSnapshot: 200,
              starsAddedInYear: 42,
              status: "incomplete",
              boundaryUncertain: true,
              pagesFetched: 1,
              limitation: "Boundary overlap",
            },
          ],
          scannedRepos: ["octocat/a"],
          skippedRepos: [],
          hasBoundaryUncertainty: true,
        },
        status: "incomplete",
        source: "GET /repos/{owner}/{repo}/stargazers/history",
        definition: "Stars",
      }),
    });

    const report = generateAnnualReplayReport(dataset);
    expect(report.languages.label).toBe(
      "Current language distribution of inspected public repositories."
    );
    expect(report.languages.dominantLanguage.value).toBe("TypeScript");
    expect(report.languages.distribution.status).toBe("incomplete");
    expect(report.languages.distribution.completeness.skippedCount).toBe(1);

    expect(report.starImpact.label).toBe(
      "Stars added to inspected owned public repositories."
    );
    expect(report.starImpact.starsAddedInYear.value).toBe(42);
    expect(report.starImpact.hasBoundaryUncertainty).toBe(true);
    expect(report.starImpact.starsAddedInYear.status).toBe("incomplete");
  });
});
