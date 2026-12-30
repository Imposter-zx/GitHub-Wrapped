import type { AnnualReplayReport } from "./types";
import { isAvailableStatus } from "./utils/completeness";

export function buildSixStories(params: {
  overallDataQuality: AnnualReplayReport["overallDataQuality"];
  overview: AnnualReplayReport["overview"];
  commitActivity: AnnualReplayReport["commitActivity"];
  collaboration: AnnualReplayReport["collaboration"];
  repositories: AnnualReplayReport["repositories"];
  languages: AnnualReplayReport["languages"];
  starImpact: AnnualReplayReport["starImpact"];
  achievements: AnnualReplayReport["achievements"];
  developerArchetype: AnnualReplayReport["developerArchetype"];
  methodology: AnnualReplayReport["methodology"];
}): AnnualReplayReport["stories"] {
  const {
    overallDataQuality,
    overview,
    commitActivity,
    collaboration,
    repositories,
    languages,
    starImpact,
    achievements,
    developerArchetype,
    methodology,
  } = params;

  const highlights: string[] = [];
  if (
    isAvailableStatus(commitActivity.totalCommits.status) &&
    commitActivity.totalCommits.value !== null
  ) {
    highlights.push(
      `${commitActivity.totalCommits.value} publicly indexed authored commits`
    );
  }
  if (
    isAvailableStatus(collaboration.pullRequestsMerged.status) &&
    collaboration.pullRequestsMerged.value !== null
  ) {
    highlights.push(
      `${collaboration.pullRequestsMerged.value} public Pull Requests merged`
    );
  }
  if (languages.dominantLanguage.value) {
    highlights.push(
      `Top inspected repo language: ${languages.dominantLanguage.value}`
    );
  }
  if (
    isAvailableStatus(starImpact.starsAddedInYear.status) &&
    starImpact.starsAddedInYear.value !== null
  ) {
    highlights.push(
      `${starImpact.starsAddedInYear.value} stars added to inspected owned repos`
    );
  }

  const incompleteOrUnavailableMetrics = methodology
    .filter(
      (m) =>
        m.completenessState !== "verified" && m.completenessState !== "zero"
    )
    .map((m) => `${m.name} (${m.completenessState})`);

  return {
    story1Identity: {
      available: isAvailableStatus(overview.publicReposSnapshot.status),
      username: overview.username,
      displayName: overview.displayName,
      avatarUrl: overview.avatarUrl,
      profileUrl: overview.profileUrl,
      selectedYear: overview.publicReposSnapshot.period.year,
      periodScope: overview.publicReposSnapshot.period.scope,
      accountCreatedAt: overview.accountCreatedAt,
      accountAgeYearsAtPeriodEnd: overview.accountAgeYearsAtPeriodEnd,
      accountCreatedAfterSelectedYear: overview.accountCreatedAfterSelectedYear,
      publicReposSnapshot: overview.publicReposSnapshot.value,
      followersSnapshot: overview.followersSnapshot.value,
      publicOrgsCount: isAvailableStatus(overview.publicOrgs.status)
        ? overview.publicOrgs.value.length
        : null,
    },
    story2Commits: {
      available: isAvailableStatus(commitActivity.totalCommits.status),
      label: commitActivity.label,
      totalCommits: commitActivity.totalCommits.value,
      status: commitActivity.totalCommits.status,
      mostActiveMonth: commitActivity.mostActiveMonth,
      mostActiveWeekday: commitActivity.mostActiveWeekday,
      monthlyDistribution: commitActivity.monthlyDistribution.map((m) => ({
        month: m.month,
        commits: m.commits,
      })),
      limitation: commitActivity.totalCommits.limitation,
    },
    story3Collaboration: {
      available:
        isAvailableStatus(collaboration.pullRequestsCreated.status) ||
        isAvailableStatus(collaboration.issuesCreated.status),
      prsCreated: collaboration.pullRequestsCreated.value,
      prsMerged: collaboration.pullRequestsMerged.value,
      issuesCreated: collaboration.issuesCreated.value,
      externalPrReposCount: collaboration.externalRepositoriesWithPRs.length,
      topExternalPrRepos: collaboration.externalRepositoriesWithPRs.slice(0, 5),
      status: collaboration.pullRequestsCreated.status,
    },
    story4LanguagesAndRepos: {
      available:
        isAvailableStatus(languages.distribution.status) ||
        isAvailableStatus(repositories.ownedCount.status),
      languageLabel: languages.label,
      dominantLanguage: languages.dominantLanguage.value,
      topLanguages: languages.distribution.value.slice(0, 6),
      mostActiveRepositories: repositories.mostActiveRepositories.slice(0, 5),
      mostStarredOwnedSnapshot: repositories.mostStarredOwnedSnapshot.slice(
        0,
        5
      ),
    },
    story5RhythmAndStars: {
      available:
        isAvailableStatus(commitActivity.streak.status) ||
        isAvailableStatus(starImpact.starsAddedInYear.status),
      streakLabel: "Observed Public Commit Streak",
      longestStreakDays: commitActivity.streak.value?.longestDays ?? null,
      streakIsLowerBound: commitActivity.streak.value?.isLowerBound ?? false,
      activeDaysCount: commitActivity.activeDaysCount.value,
      dailyActivity: commitActivity.dailyActivity,
      starLabel: starImpact.label,
      starsAddedInYear: starImpact.starsAddedInYear.value,
      starStatus: starImpact.starsAddedInYear.status,
      currentOwnedNonForkStarsSnapshot:
        starImpact.currentOwnedNonForkStarsSnapshot,
      warnings: starImpact.starsAddedInYear.warnings,
    },
    story6Summary: {
      overallDataQuality,
      highlights,
      achievementsUnlockedCount: achievements.filter(
        (a) => a.verificationStatus === "unlocked"
      ).length,
      archetypeName: developerArchetype.name,
      incompleteOrUnavailableMetrics,
      methodologyCount: methodology.length,
    },
  };
}
