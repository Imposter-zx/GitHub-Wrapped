import type { PublicYearDataset } from "@/lib/github/collect-year";
import type { AnnualReplayReport, MetricPeriod } from "./types";
import { isAvailableStatus, toAnalyticsMetric } from "./utils/completeness";
import {
  getUtcMonthIndex,
  isTimestampInWindow,
  MONTH_NAMES,
} from "./utils/dates";

function rankReposByItems(
  items: ReadonlyArray<{ repositoryFullName: string }>
): Array<{ repositoryFullName: string; count: number }> {
  const counts = new Map<string, number>();
  for (const item of items) {
    counts.set(
      item.repositoryFullName,
      (counts.get(item.repositoryFullName) ?? 0) + 1
    );
  }
  return Array.from(counts.entries())
    .map(([repositoryFullName, count]) => ({ repositoryFullName, count }))
    .sort((a, b) => b.count - a.count);
}

export function analyzeCollaboration(
  dataset: PublicYearDataset,
  period: MetricPeriod
): AnnualReplayReport["collaboration"] {
  const { issuesAndPRs: collected } = dataset;
  const available = isAvailableStatus(collected.status);
  const ownedSet = new Set(
    dataset.repositories.value.owned.map((r) => r.fullName.toLowerCase())
  );

  // Deduplicate by repositoryFullName#number and verify UTC year boundaries
  const prsCreated = collected.value.prsCreated.filter(
    (pr) => pr.kind === "pr" && isTimestampInWindow(pr.createdAt, period)
  );
  const prsMerged = collected.value.prsMerged.filter(
    (pr) =>
      pr.kind === "pr" &&
      (pr.mergedAt
        ? isTimestampInWindow(pr.mergedAt, period)
        : isTimestampInWindow(pr.closedAt, period))
  );
  const issuesCreated = collected.value.issuesCreated.filter(
    (issue) =>
      issue.kind === "issue" && isTimestampInWindow(issue.createdAt, period)
  );

  const prsClosedInCreatedCohort = prsCreated.filter((pr) =>
    isTimestampInWindow(pr.closedAt, period)
  );
  const mergedInCreatedCohort = prsCreated.filter(
    (pr) => pr.mergedAt !== null
  );

  // Cohort-compatible merge rate: only computed against prsCreated
  const mergedRateWithinCreatedCohort =
    available && prsCreated.length > 0
      ? Math.round((mergedInCreatedCohort.length / prsCreated.length) * 1000) /
        10
      : null;

  const issuesClosedInCreatedCohort = issuesCreated.filter((i) =>
    isTimestampInWindow(i.closedAt, period)
  );

  const allPRsForRepoMap = new Map<string, { repositoryFullName: string }>();
  for (const pr of [...prsCreated, ...prsMerged]) {
    allPRsForRepoMap.set(`${pr.repositoryFullName}#${pr.number}`, pr);
  }
  const uniquePRs = Array.from(allPRsForRepoMap.values());
  const repositoriesWithPRs = rankReposByItems(uniquePRs);
  const externalRepositoriesWithPRs = repositoriesWithPRs.filter(
    (r) => !ownedSet.has(r.repositoryFullName.toLowerCase())
  );

  const repositoriesWithIssues = rankReposByItems(issuesCreated);

  const issueMonths = new Array<number>(12).fill(0);
  for (const issue of issuesCreated) {
    const idx = getUtcMonthIndex(issue.createdAt);
    if (idx !== null) issueMonths[idx] += 1;
  }
  const issuesMonthlyDistribution = MONTH_NAMES.map((month, idx) => ({
    month,
    monthIndex: idx + 1,
    issues: issueMonths[idx],
  }));

  const statusForCount = (count: number) =>
    !available
      ? collected.status
      : count === 0 && collected.status !== "incomplete"
        ? "zero"
        : collected.status;

  return {
    pullRequestsCreated: toAnalyticsMetric(
      collected,
      available ? prsCreated.length : null,
      period,
      {
        status: statusForCount(prsCreated.length),
        definition:
          "Public Pull Requests authored by the user with created_at in the selected UTC period.",
      }
    ),
    pullRequestsMerged: toAnalyticsMetric(
      collected,
      available ? prsMerged.length : null,
      period,
      {
        status: statusForCount(prsMerged.length),
        definition:
          "Public Pull Requests authored by the user with merged_at in the selected UTC period (may include PRs opened in earlier years).",
      }
    ),
    pullRequestsClosedInCreatedCohort: toAnalyticsMetric(
      collected,
      available ? prsClosedInCreatedCohort.length : null,
      period,
      {
        status: statusForCount(prsClosedInCreatedCohort.length),
        definition:
          "Pull Requests created in the selected year that were also closed in the selected year.",
      }
    ),
    mergedRateWithinCreatedCohort,
    repositoriesWithPRs,
    externalRepositoriesWithPRs,
    issuesCreated: toAnalyticsMetric(
      collected,
      available ? issuesCreated.length : null,
      period,
      {
        status: statusForCount(issuesCreated.length),
        definition:
          "Public Issues (excluding Pull Requests) authored by the user with created_at in the selected UTC period.",
      }
    ),
    issuesClosedInCreatedCohort: toAnalyticsMetric(
      collected,
      available ? issuesClosedInCreatedCohort.length : null,
      period,
      {
        status: statusForCount(issuesClosedInCreatedCohort.length),
        definition:
          "Public Issues created in the selected year that were also closed in the selected year.",
      }
    ),
    repositoriesWithIssues,
    issuesMonthlyDistribution,
  };
}
