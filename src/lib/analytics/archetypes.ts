import type { AnnualReplayReport, DeveloperArchetype } from "./types";
import { isAvailableStatus } from "./utils/completeness";

const DISCLAIMER =
  "Entertainment-oriented classification derived strictly from observed public GitHub activity; not a psychological or scientific assessment.";

export function classifyDeveloperArchetype(params: {
  overview: AnnualReplayReport["overview"];
  commitActivity: AnnualReplayReport["commitActivity"];
  collaboration: AnnualReplayReport["collaboration"];
  repositories: AnnualReplayReport["repositories"];
  languages: AnnualReplayReport["languages"];
}): DeveloperArchetype {
  const { overview, commitActivity, collaboration, repositories, languages } =
    params;

  const commitsAvailable = isAvailableStatus(commitActivity.totalCommits.status);
  const collabAvailable = isAvailableStatus(
    collaboration.pullRequestsCreated.status
  );
  const reposAvailable = isAvailableStatus(repositories.ownedCount.status);

  const totalCommits = commitActivity.totalCommits.value ?? 0;
  const activeDays = commitActivity.activeDaysCount.value ?? 0;
  const streak = commitActivity.streak.value?.longestDays ?? 0;
  const distinctCommitRepos =
    commitActivity.distinctRepositoriesCount.value ?? 0;

  const prsCreated = collaboration.pullRequestsCreated.value ?? 0;
  const externalPrRepos = collaboration.externalRepositoriesWithPRs.length;
  const ownedCreatedInYear =
    repositories.ownedNonForkCreatedInYear.value ?? 0;
  const detectedLangs = languages.detectedLanguagesCount;
  const dominantLangPct =
    languages.distribution.value[0]?.percentage ?? 0;

  const relatedMetrics = {
    totalCommits: commitActivity.totalCommits.value,
    activeDays: commitActivity.activeDaysCount.value,
    longestObservedStreak: commitActivity.streak.value?.longestDays ?? null,
    prsCreated: collaboration.pullRequestsCreated.value,
    externalPrRepos,
    ownedNonForkCreatedInYear: repositories.ownedNonForkCreatedInYear.value,
    detectedLanguagesCount: detectedLangs,
  };

  if (
    overview.accountCreatedAfterSelectedYear ||
    (!commitsAvailable && !collabAvailable && !reposAvailable) ||
    (totalCommits === 0 && prsCreated === 0 && ownedCreatedInYear === 0)
  ) {
    return {
      id: "unavailable",
      name: "Insufficient Activity for Archetype",
      description:
        "There is not enough verified public activity in the selected period to classify an archetype reliably.",
      supportingEvidence: [
        overview.accountCreatedAfterSelectedYear
          ? "Account was created after the selected year."
          : "No qualifying public commits, PRs, or new owned repositories observed.",
      ],
      relatedMetrics,
      ruleExplanation:
        "Requires observed public commits, pull requests, or owned repositories created in the selected year.",
      disclaimer: DISCLAIMER,
    };
  }

  // Rule 1: The Collaborator — strong PR/external collaboration
  if (collabAvailable && (externalPrRepos >= 2 || prsCreated >= 10)) {
    return {
      id: "the-collaborator",
      name: "The Collaborator",
      description:
        "Focused on reviewing, proposing changes, and shipping pull requests across public repositories.",
      supportingEvidence: [
        `${prsCreated} public Pull Requests created in the selected year.`,
        `${externalPrRepos} external repositories with public PR contributions.`,
      ],
      relatedMetrics,
      ruleExplanation:
        "Assigned when externalRepositoriesWithPRs >= 2 or pullRequestsCreated >= 10.",
      disclaimer: DISCLAIMER,
    };
  }

  // Rule 2: The Consistent Coder — steady daily cadence
  if (commitsAvailable && (streak >= 14 || activeDays >= 60)) {
    return {
      id: "the-consistent-coder",
      name: "The Consistent Coder",
      description:
        "Maintained a steady, recurring public commit cadence across the calendar.",
      supportingEvidence: [
        `${activeDays} active UTC commit days observed.`,
        `Longest Observed Public Commit Streak: ${streak} consecutive days.`,
      ],
      relatedMetrics,
      ruleExplanation:
        "Assigned when longestObservedStreak >= 14 days or activeDaysCount >= 60.",
      disclaimer: DISCLAIMER,
    };
  }

  // Rule 3: The Builder — shipping new owned repositories
  if (reposAvailable && ownedCreatedInYear >= 3) {
    return {
      id: "the-builder",
      name: "The Builder",
      description:
        "Frequently launches new public projects and builds owned repositories from scratch.",
      supportingEvidence: [
        `${ownedCreatedInYear} new non-fork owned public repositories created in the selected year.`,
      ],
      relatedMetrics,
      ruleExplanation:
        "Assigned when ownedNonForkCreatedInYear >= 3.",
      disclaimer: DISCLAIMER,
    };
  }

  // Rule 4: The Explorer — broad multi-repo or multi-language footprint
  if (distinctCommitRepos >= 4 || detectedLangs >= 5) {
    return {
      id: "the-explorer",
      name: "The Explorer",
      description:
        "Contributes across multiple repositories and explores a diverse set of languages.",
      supportingEvidence: [
        `${distinctCommitRepos} distinct repositories with indexed authored commits.`,
        `${detectedLangs} programming languages detected across inspected repositories.`,
      ],
      relatedMetrics,
      ruleExplanation:
        "Assigned when distinctRepositoriesCount >= 4 or detectedLanguagesCount >= 5.",
      disclaimer: DISCLAIMER,
    };
  }

  // Rule 5: The Specialist — focused depth in a primary language/project
  return {
    id: "the-specialist",
    name: "The Specialist",
    description:
      "Concentrates public engineering work on focused repositories and core technologies.",
    supportingEvidence: [
      `${totalCommits} publicly indexed authored commits across ${distinctCommitRepos} repositories.`,
      dominantLangPct > 0
        ? `Primary inspected language accounts for ${dominantLangPct}% of repository bytes.`
        : "Focused public repository footprint.",
    ],
    relatedMetrics,
    ruleExplanation:
      "Default classification when activity is present and concentrated in fewer repositories/languages.",
    disclaimer: DISCLAIMER,
  };
}
