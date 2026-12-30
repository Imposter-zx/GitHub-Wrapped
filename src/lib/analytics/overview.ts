import type { PublicYearDataset } from "@/lib/github/collect-year";
import type { AnnualReplayReport, MetricPeriod } from "./types";
import { toAnalyticsMetric } from "./utils/completeness";
import { isTimestampInWindow } from "./utils/dates";

export function analyzeOverview(
  dataset: PublicYearDataset,
  period: MetricPeriod
): AnnualReplayReport["overview"] {
  const { profile, repositories } = dataset;
  const user = profile.value.user;

  const accountCreatedAt = user?.createdAt ?? null;
  let accountAgeYearsAtPeriodEnd: number | null = null;
  let accountCreatedAfterSelectedYear = false;

  if (accountCreatedAt) {
    const createdMs = Date.parse(accountCreatedAt);
    const periodEndMs = Date.parse(period.endUtc);
    const yearStartMs = Date.parse(period.startUtc);

    if (!Number.isNaN(createdMs)) {
      if (createdMs >= Date.parse(`${period.year + 1}-01-01T00:00:00.000Z`)) {
        accountCreatedAfterSelectedYear = true;
        accountAgeYearsAtPeriodEnd = 0;
      } else {
        const diffYears =
          Math.max(0, periodEndMs - createdMs) / (365.2425 * 86_400_000);
        accountAgeYearsAtPeriodEnd = Math.round(diffYears * 10) / 10;
      }
      void yearStartMs;
    }
  }

  const ownedCreatedInYear = repositories.value.owned.filter((r) =>
    isTimestampInWindow(r.createdAt, period)
  ).length;

  const repoMetricAvailable =
    repositories.status === "verified" ||
    repositories.status === "zero" ||
    repositories.status === "incomplete";

  return {
    username: user?.login ?? dataset.username,
    displayName: user?.name ?? null,
    avatarUrl: user?.avatarUrl ?? null,
    profileUrl: user?.htmlUrl ?? null,
    accountCreatedAt,
    accountAgeYearsAtPeriodEnd,
    accountCreatedAfterSelectedYear,
    publicReposSnapshot: toAnalyticsMetric(
      profile,
      user ? user.publicRepos : null,
      period,
      {
        status: user
          ? user.publicRepos === 0
            ? "zero"
            : profile.status
          : profile.status,
        definition:
          "Current snapshot of public repositories owned by the profile (does not represent historical count in the selected year).",
      }
    ),
    followersSnapshot: toAnalyticsMetric(
      profile,
      user ? user.followers : null,
      period,
      {
        status: user
          ? user.followers === 0
            ? "zero"
            : profile.status
          : profile.status,
        definition:
          "Current snapshot of GitHub followers (does not represent historical follower growth).",
      }
    ),
    followingSnapshot: toAnalyticsMetric(
      profile,
      user ? user.following : null,
      period,
      {
        status: user
          ? user.following === 0
            ? "zero"
            : profile.status
          : profile.status,
        definition: "Current snapshot of accounts followed.",
      }
    ),
    publicOrgs: toAnalyticsMetric(
      profile,
      profile.value.orgs.map((o) => ({
        login: o.login,
        avatarUrl: o.avatarUrl,
      })),
      period,
      {
        status: user
          ? profile.value.orgs.length === 0 && profile.rateLimitComplete
            ? "zero"
            : profile.status
          : profile.status,
        definition: "Current public organization memberships for the profile.",
      }
    ),
    ownedReposCreatedInYear: toAnalyticsMetric(
      repositories,
      repoMetricAvailable ? ownedCreatedInYear : null,
      period,
      {
        status: !repoMetricAvailable
          ? repositories.status
          : ownedCreatedInYear === 0 && repositories.status !== "incomplete"
            ? "zero"
            : repositories.status === "incomplete"
              ? "incomplete"
              : "verified",
        definition:
          "Public repositories owned by the target account whose created_at falls within the selected UTC period.",
      }
    ),
  };
}
