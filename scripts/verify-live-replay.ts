/**
 * Phase 5 Live GitHub Integration Verification Script
 *
 * Tests real public GitHub accounts through the full collection + analytics pipeline
 * (same path as POST /api/replay), validates every response against annualReplayReportSchema,
 * and outputs sanitized summaries without exposing secrets or unnecessary personal data.
 *
 * Kept separate from `npm run test:unit` so ordinary unit tests do not consume GitHub API quota.
 */

import { annualReplayReportSchema, generateAnnualReplayReport } from "../src/lib/analytics";
import { collectPublicGitHubYear } from "../src/lib/github/collect-year";

const TARGETS: Array<{ username: string; year: number }> = [
  { username: "octocat", year: 2025 },
  { username: "octocat", year: 2026 }, // year-to-date
  { username: "torvalds", year: 2025 },
  { username: "sindresorhus", year: 2025 },
  { username: "tj", year: 2025 },
  { username: "vercel", year: 2025 },
];

async function main() {
  const summaries: Array<Record<string, unknown>> = [];

  for (const target of TARGETS) {
    const startMs = Date.now();
    try {
      const dataset = await collectPublicGitHubYear(
        target.username,
        target.year
      );
      const report = generateAnnualReplayReport(dataset);
      const schemaCheck = annualReplayReportSchema.safeParse(report);
      const serialized = JSON.stringify(report);

      summaries.push({
        username: report.username,
        selectedYear: report.selectedYear,
        periodScope: report.periodScope,
        reportVersion: report.reportVersion,
        schemaValid: schemaCheck.success,
        jsonBytes: serialized.length,
        durationMs: Date.now() - startMs,
        overallDataQuality: report.overallDataQuality,
        metrics: {
          commits: {
            value: report.metrics.totalCommits.value,
            status: report.metrics.totalCommits.status,
          },
          prsCreated: {
            value: report.metrics.pullRequestsCreated.value,
            status: report.metrics.pullRequestsCreated.status,
          },
          prsMerged: {
            value: report.metrics.pullRequestsMerged.value,
            status: report.metrics.pullRequestsMerged.status,
          },
          issuesCreated: {
            value: report.metrics.issuesCreated.value,
            status: report.metrics.issuesCreated.status,
          },
          dominantLanguage: {
            value: report.metrics.dominantLanguage.value,
            status: report.metrics.dominantLanguage.status,
          },
          starsAddedOwnedRepos: {
            value: report.metrics.starsAddedOwnedRepos.value,
            status: report.metrics.starsAddedOwnedRepos.status,
          },
        },
        archetype: report.developerArchetype.id,
        methodologyCount: report.methodology.length,
        warningsCount: report.warnings.length,
        storiesPresent: Object.keys(report.stories).length,
      });
    } catch (err) {
      summaries.push({
        username: target.username,
        selectedYear: target.year,
        error: err instanceof Error ? err.message : "Unknown error",
        durationMs: Date.now() - startMs,
      });
    }
  }

  console.log(JSON.stringify(summaries, null, 2));
}

main().catch((err) => {
  console.error("Live verification failed:", err);
  process.exit(1);
});
