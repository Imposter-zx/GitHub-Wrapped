import type { PublicYearDataset } from "@/lib/github/collect-year";
import type { NormalizedRepo } from "@/lib/github/normalizers/records";
import type { AnnualReplayReport, MetricPeriod } from "./types";
import { isAvailableStatus, toAnalyticsMetric } from "./utils/completeness";
import { isTimestampInWindow } from "./utils/dates";

function toRepoSummary(r: NormalizedRepo) {
  return {
    fullName: r.fullName,
    htmlUrl: r.htmlUrl,
    description: r.description,
    primaryLanguage: r.primaryLanguage,
    isFork: r.isFork,
    isArchived: r.isArchived,
    stargazersCount: r.stargazersCount,
    forksCount: r.forksCount,
    createdAt: r.createdAt,
    pushedAt: r.pushedAt,
  };
}

export function analyzeRepositories(
  dataset: PublicYearDataset,
  commitTopRepos: ReadonlyArray<{ repositoryFullName: string; commits: number }>,
  period: MetricPeriod
): AnnualReplayReport["repositories"] {
  const { repositories: collected } = dataset;
  const available = isAvailableStatus(collected.status);
  const owned = collected.value.owned;
  const external = collected.value.external;
  const ownedNames = new Set(owned.map((r) => r.fullName.toLowerCase()));

  const ownedNonForkCreatedInYear = owned.filter(
    (r) => !r.isFork && isTimestampInWindow(r.createdAt, period)
  ).length;

  const mostActiveRepositories = commitTopRepos.map((item) => ({
    repositoryFullName: item.repositoryFullName,
    commits: item.commits,
    isOwned: ownedNames.has(item.repositoryFullName.toLowerCase()),
  }));

  const recentlyUpdatedOwned = [...owned]
    .sort((a, b) => (b.pushedAt ?? "").localeCompare(a.pushedAt ?? ""))
    .slice(0, 5)
    .map(toRepoSummary);

  const mostStarredOwnedSnapshot = [...owned]
    .filter((r) => !r.isFork)
    .sort((a, b) => b.stargazersCount - a.stargazersCount)
    .slice(0, 5)
    .map(toRepoSummary);

  const mostForkedOwnedSnapshot = [...owned]
    .filter((r) => !r.isFork)
    .sort((a, b) => b.forksCount - a.forksCount)
    .slice(0, 5)
    .map(toRepoSummary);

  const countStatus = (n: number) =>
    !available
      ? collected.status
      : n === 0 && collected.status !== "incomplete"
        ? "zero"
        : collected.status;

  return {
    ownedCount: toAnalyticsMetric(
      collected,
      available ? owned.length : null,
      period,
      {
        status: countStatus(owned.length),
        definition: "Public repositories owned by the target username.",
      }
    ),
    externalCount: toAnalyticsMetric(
      collected,
      available ? external.length : null,
      period,
      {
        status: countStatus(external.length),
        definition:
          "External public repositories where the target username is a public member/collaborator.",
      }
    ),
    ownedNonForkCreatedInYear: toAnalyticsMetric(
      collected,
      available ? ownedNonForkCreatedInYear : null,
      period,
      {
        status: countStatus(ownedNonForkCreatedInYear),
        definition:
          "Owned non-fork public repositories created during the selected UTC period.",
      }
    ),
    mostActiveRepositories,
    recentlyUpdatedOwned,
    mostStarredOwnedSnapshot,
    mostForkedOwnedSnapshot,
  };
}
