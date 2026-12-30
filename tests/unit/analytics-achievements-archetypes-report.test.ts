// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  annualReplayReportSchema,
  generateAnnualReplayReport,
} from "@/lib/analytics";
import { createCollectedMetric } from "@/lib/github/completeness";
import { makeBaseDataset } from "./analytics-commits-streaks.test";

describe("Analytics: Achievements, Archetypes, Methodology, Serialization, and Edge Cases", () => {
  it("T, U, V, W: evaluates achievements, classifies archetype, builds methodology, and serializes cleanly", () => {
    const commits = Array.from({ length: 15 }, (_, idx) => ({
      sha: `sha-${idx}`,
      authorLogin: "octocat",
      authorDate: `2025-05-${String(idx + 1).padStart(2, "0")}T12:00:00.000Z`,
      message: `commit ${idx}`,
      repositoryFullName: `octocat/repo-${idx % 3}`,
      repositoryVisibility: "public" as const,
      htmlUrl: `https://github.com/octocat/repo/commit/sha-${idx}`,
    }));

    const dataset = makeBaseDataset({
      year: 2025,
      commits: createCollectedMetric({
        value: {
          commits,
          reportedTotalCount: 15,
          subdividedRangesCount: 0,
        },
        status: "verified",
        source: "GET /search/commits",
        definition: "Publicly Indexed Authored Commits",
      }),
    });

    const report = generateAnnualReplayReport(dataset);
    expect(annualReplayReportSchema.safeParse(report).success).toBe(true);
    // 15-day streak -> Consistent Contributor unlocked & The Consistent Coder archetype
    const consistent = report.achievements.find(
      (a) => a.id === "consistent-contributor"
    );
    expect(consistent?.verificationStatus).toBe("unlocked");
    expect(report.developerArchetype.id).toBe("the-consistent-coder");
    expect(report.methodology.length).toBeGreaterThanOrEqual(8);
    expect(() => JSON.stringify(report)).not.toThrow();
  });

  it("X: labels current year as year_to_date and historical year as full_year", () => {
    const ytd = generateAnnualReplayReport(
      makeBaseDataset({
        year: 2026,
        collectedAt: "2026-12-30T20:00:00.000Z",
      })
    );
    expect(ytd.periodScope).toBe("year_to_date");

    const full = generateAnnualReplayReport(
      makeBaseDataset({
        year: 2025,
        collectedAt: "2026-12-30T20:00:00.000Z",
      })
    );
    expect(full.periodScope).toBe("full_year");
  });

  it("handles profile created after selected year without fabricating activity", () => {
    const base = makeBaseDataset({ year: 2020 });
    base.profile.value.user!.createdAt = "2023-06-01T00:00:00.000Z";

    const report = generateAnnualReplayReport(base);
    expect(report.overview.accountCreatedAfterSelectedYear).toBe(true);
    expect(report.developerArchetype.id).toBe("unavailable");
  });

  it("handles all data unavailable / limited quality cleanly", () => {
    const unavailable = makeBaseDataset({
      profile: createCollectedMetric({
        value: { user: null, orgs: [], notFound: false },
        status: "unavailable",
        source: "GET /users/{username}",
        definition: "Profile",
      }),
      repositories: createCollectedMetric({
        value: { owned: [], external: [], excludedCount: 0 },
        status: "unavailable",
        source: "GET /users/{username}/repos",
        definition: "Repos",
      }),
      commits: createCollectedMetric({
        value: { commits: [], reportedTotalCount: 0, subdividedRangesCount: 0 },
        status: "unavailable",
        source: "GET /search/commits",
        definition: "Commits",
      }),
      issuesAndPRs: createCollectedMetric({
        value: { prsCreated: [], prsMerged: [], issuesCreated: [] },
        status: "unavailable",
        source: "GET /search/issues",
        definition: "Issues",
      }),
      languages: createCollectedMetric({
        value: {
          languages: [],
          totalBytes: 0,
          inspectedRepos: [],
          skippedRepos: [],
        },
        status: "unavailable",
        source: "GET /repos/{owner}/{repo}/languages",
        definition: "Languages",
      }),
      starHistory: createCollectedMetric({
        value: {
          totalStarsAddedInYear: null,
          currentOwnedNonForkStarsSnapshot: 0,
          repos: [],
          scannedRepos: [],
          skippedRepos: [],
          hasBoundaryUncertainty: false,
        },
        status: "unavailable",
        source: "GET /repos/{owner}/{repo}/stargazers/history",
        definition: "Stars",
      }),
    });

    const report = generateAnnualReplayReport(unavailable);
    expect(report.overallDataQuality).toBe("limited");
    expect(report.developerArchetype.id).toBe("unavailable");
    expect(report.stories.story1Identity.available).toBe(false);
    expect(report.stories.story2Commits.available).toBe(false);
  });
});
