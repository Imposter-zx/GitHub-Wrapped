import type { AnnualReplayReport, MethodologyEntry } from "./types";

export function buildMethodologyRegistry(params: {
  periodLabel: string;
  overview: AnnualReplayReport["overview"];
  commitActivity: AnnualReplayReport["commitActivity"];
  collaboration: AnnualReplayReport["collaboration"];
  repositories: AnnualReplayReport["repositories"];
  languages: AnnualReplayReport["languages"];
  starImpact: AnnualReplayReport["starImpact"];
}): MethodologyEntry[] {
  const {
    periodLabel,
    overview,
    commitActivity,
    collaboration,
    repositories,
    languages,
    starImpact,
  } = params;

  return [
    {
      metricId: "profile_snapshot",
      name: "Current Profile Snapshot (Repos, Followers, Orgs)",
      definition:
        "Current public follower count, public repository count, and public organization memberships.",
      calculation: "Direct values from GitHub User and User Orgs REST responses.",
      dataSource: overview.publicReposSnapshot.source,
      timePeriod: "Current snapshot at collection time",
      scope: "Public profile fields only; does not reflect historical follower growth.",
      knownLimitations:
        "GitHub does not provide historical follower counts or historical repo counts.",
      completenessState: overview.publicReposSnapshot.status,
    },
    {
      metricId: "indexed_authored_commits",
      name: "Publicly Indexed Authored Commits",
      definition:
        "Publicly indexed commits authored by the target username within the UTC period.",
      calculation:
        "Search commits filtered by author and author-date, deduplicated by SHA and grouped by UTC date.",
      dataSource: commitActivity.totalCommits.source,
      timePeriod: periodLabel,
      scope:
        "Default branches of public repositories indexed by GitHub Search.",
      knownLimitations:
        "Excludes private repos, non-default branches, and queries exceeding Search API 1,000-result / rate-limit budgets.",
      completenessState: commitActivity.totalCommits.status,
    },
    {
      metricId: "observed_commit_streak",
      name: "Observed Public Commit Streak",
      definition:
        "Longest consecutive run of UTC calendar days with >= 1 publicly indexed authored commit.",
      calculation:
        "Consecutive-day scan over deduplicated UTC commit dates; reported as lower bound if commit data is incomplete.",
      dataSource: commitActivity.streak.source,
      timePeriod: periodLabel,
      scope: "Derived from Publicly Indexed Authored Commits (not GitHub's official Contribution Calendar).",
      knownLimitations:
        "Does not include private contributions, PR reviews, or non-default branch commits.",
      completenessState: commitActivity.streak.status,
    },
    {
      metricId: "pull_requests",
      name: "Public Pull Requests (Created & Merged)",
      definition:
        "Public PRs opened during the year and public PRs merged during the year, tracked separately.",
      calculation:
        "Separate GitHub Search Issues queries with is:pr created: and is:pr merged:, deduplicated by repo#number.",
      dataSource: collaboration.pullRequestsCreated.source,
      timePeriod: periodLabel,
      scope: "Public repositories only; PRs created in prior years and merged in the target year count toward merged.",
      knownLimitations:
        "Subject to Search API 1,000-result cap per query and 10 req/min unauthenticated Search limit.",
      completenessState: collaboration.pullRequestsCreated.status,
    },
    {
      metricId: "issues_created",
      name: "Public Issues Created",
      definition:
        "Public GitHub Issues (strictly excluding Pull Requests) authored in the selected UTC period.",
      calculation:
        "GitHub Search Issues query with is:issue created:, filtered to exclude pull_request items.",
      dataSource: collaboration.issuesCreated.source,
      timePeriod: periodLabel,
      scope: "Public repositories only.",
      knownLimitations:
        "Subject to Search API 1,000-result cap and rate limits.",
      completenessState: collaboration.issuesCreated.status,
    },
    {
      metricId: "owned_vs_external_repos",
      name: "Owned vs. External Public Repositories",
      definition:
        "Public repositories separated into owner-owned and external member/collaborator repositories.",
      calculation:
        "Paginated GET /users/{username}/repos?type=all filtered strictly for private === false.",
      dataSource: repositories.ownedCount.source,
      timePeriod: "Current repository list + created_at filter for new repos",
      scope: "Public repositories only.",
      knownLimitations:
        "External repository stars/forks belong to those repositories, not the user.",
      completenessState: repositories.ownedCount.status,
    },
    {
      metricId: "repo_languages",
      name: "Current Language Distribution of Inspected Public Repositories",
      definition:
        "Byte-weighted distribution of programming languages across inspected public repositories.",
      calculation:
        "Sum of language byte counts divided by total inspected bytes.",
      dataSource: languages.distribution.source,
      timePeriod: "Current default-branch snapshot",
      scope: `Inspected ${languages.distribution.completeness.inspectedCount} repositories (skipped ${languages.distribution.completeness.skippedCount}).`,
      knownLimitations:
        "Does not represent annual coding hours, lines written in the selected year, or uninspected repositories.",
      completenessState: languages.distribution.status,
    },
    {
      metricId: "owned_star_impact",
      name: "Stars Added to Inspected Owned Public Repositories",
      definition:
        "Weekly/daily star additions during the selected year across eligible owned non-fork public repositories.",
      calculation:
        "Sum of daily star counts from stargazers/history mapped to UTC dates in the selected year.",
      dataSource: starImpact.starsAddedInYear.source,
      timePeriod: periodLabel,
      scope: `Owned non-fork public repositories only (${starImpact.starsAddedInYear.completeness.inspectedCount} scanned, ${starImpact.starsAddedInYear.completeness.skippedCount} skipped).`,
      knownLimitations:
        "GitHub week/day boundaries may not align strictly with UTC around Jan 1 / Dec 31; falls back to current star snapshot when unavailable.",
      completenessState: starImpact.starsAddedInYear.status,
    },
  ];
}
