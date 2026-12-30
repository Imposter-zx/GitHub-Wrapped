import type { PublicYearDataset } from "@/lib/github/collect-year";
import { evaluateAchievements } from "./achievements";
import { classifyDeveloperArchetype } from "./archetypes";
import { analyzeCollaboration } from "./collaboration";
import { analyzeCommitActivity } from "./commits";
import { analyzeLanguages } from "./languages";
import { buildMethodologyRegistry } from "./methodology";
import { analyzeOverview } from "./overview";
import { analyzeRepositories } from "./repositories";
import { analyzeStarImpact } from "./star-impact";
import { buildSixStories } from "./stories";
import { annualReplayReportSchema, type AnnualReplayReport } from "./types";
import { computeOverallDataQuality } from "./utils/completeness";
import { buildCollectionWindow } from "./utils/dates";

/**
 * Pure, deterministic report generator that transforms a PublicYearDataset
 * into a validated AnnualReplayReport. Performs zero HTTP requests.
 */
export function generateAnnualReplayReport(
  dataset: PublicYearDataset,
  generatedAtIso: string = dataset.collectedAt
): AnnualReplayReport {
  const collectionWindow = buildCollectionWindow(
    dataset.year,
    dataset.collectedAt
  );

  const overview = analyzeOverview(dataset, collectionWindow);
  const commitActivity = analyzeCommitActivity(dataset, collectionWindow);
  const collaboration = analyzeCollaboration(dataset, collectionWindow);
  const repositories = analyzeRepositories(
    dataset,
    commitActivity.topRepositoriesByCommits,
    collectionWindow
  );
  const languages = analyzeLanguages(dataset, collectionWindow);
  const starImpact = analyzeStarImpact(dataset, collectionWindow);

  const achievements = evaluateAchievements({
    overview,
    commitActivity,
    collaboration,
    repositories,
    languages,
  });

  const developerArchetype = classifyDeveloperArchetype({
    overview,
    commitActivity,
    collaboration,
    repositories,
    languages,
  });

  const periodLabel =
    collectionWindow.scope === "year_to_date"
      ? `${dataset.year} Year-to-Date (${collectionWindow.startUtc} to ${collectionWindow.endUtc})`
      : `Full Year ${dataset.year} UTC`;

  const methodology = buildMethodologyRegistry({
    periodLabel,
    overview,
    commitActivity,
    collaboration,
    repositories,
    languages,
    starImpact,
  });

  const overallDataQuality = computeOverallDataQuality([
    overview.publicReposSnapshot.status,
    commitActivity.totalCommits.status,
    collaboration.pullRequestsCreated.status,
    collaboration.issuesCreated.status,
    repositories.ownedCount.status,
    languages.distribution.status,
    starImpact.starsAddedInYear.status,
  ]);

  const stories = buildSixStories({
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
  });

  const warnings = Array.from(
    new Set([
      ...overview.publicReposSnapshot.warnings,
      ...commitActivity.totalCommits.warnings,
      ...collaboration.pullRequestsCreated.warnings,
      ...repositories.ownedCount.warnings,
      ...languages.distribution.warnings,
      ...starImpact.starsAddedInYear.warnings,
    ])
  );

  const report: AnnualReplayReport = {
    reportVersion: "1.0.0",
    username: overview.username,
    displayName: overview.displayName,
    avatarUrl: overview.avatarUrl,
    profileUrl: overview.profileUrl,
    selectedYear: dataset.year,
    generatedAt: generatedAtIso,
    collectionWindow,
    periodScope: collectionWindow.scope,
    overallDataQuality,
    metrics: {
      totalCommits: commitActivity.totalCommits,
      activeDays: commitActivity.activeDaysCount,
      longestStreakDays: {
        ...commitActivity.streak,
        value: commitActivity.streak.value?.longestDays ?? null,
      },
      pullRequestsCreated: collaboration.pullRequestsCreated,
      pullRequestsMerged: collaboration.pullRequestsMerged,
      issuesCreated: collaboration.issuesCreated,
      starsAddedOwnedRepos: starImpact.starsAddedInYear,
      dominantLanguage: languages.dominantLanguage,
    },
    overview,
    commitActivity,
    collaboration,
    repositories,
    languages,
    starImpact,
    achievements,
    developerArchetype,
    stories,
    methodology,
    warnings,
  };

  return annualReplayReportSchema.parse(report);
}
