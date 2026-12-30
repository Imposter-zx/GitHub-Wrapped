import type { DataStatus } from "@/lib/github/completeness";
import type { Achievement, AnnualReplayReport } from "./types";
import { isAvailableStatus } from "./utils/completeness";

function isCompleteStatus(status: DataStatus): boolean {
  return status === "verified" || status === "zero";
}

function evaluateCountThreshold(
  value: number | null,
  status: DataStatus,
  threshold: number
): "unlocked" | "locked" | "unverified" {
  if (!isAvailableStatus(status) || value === null) {
    return "unverified";
  }
  if (value >= threshold) {
    return "unlocked";
  }
  // If data is incomplete and below threshold, missing data could change the result
  return isCompleteStatus(status) ? "locked" : "unverified";
}

export function evaluateAchievements(params: {
  overview: AnnualReplayReport["overview"];
  commitActivity: AnnualReplayReport["commitActivity"];
  collaboration: AnnualReplayReport["collaboration"];
  repositories: AnnualReplayReport["repositories"];
  languages: AnnualReplayReport["languages"];
}): Achievement[] {
  const { overview, commitActivity, collaboration, repositories, languages } =
    params;

  const ownedCount = repositories.ownedCount.value;
  const ownedStatus = repositories.ownedCount.status;

  const createdInYear = repositories.ownedNonForkCreatedInYear.value;
  const createdStatus = repositories.ownedNonForkCreatedInYear.status;

  const commitsStatus = commitActivity.totalCommits.status;

  const activeDays = commitActivity.activeDaysCount.value;
  const streakDays = commitActivity.streak.value?.longestDays ?? null;

  const langsCount = languages.detectedLanguagesCount;
  const langsStatus = languages.distribution.status;

  const prsCreated = collaboration.pullRequestsCreated.value;
  const prStatus = collaboration.pullRequestsCreated.status;

  const issuesCreated = collaboration.issuesCreated.value;
  const issueStatus = collaboration.issuesCreated.status;

  const externalPrRepos = collaboration.externalRepositoriesWithPRs.length;
  const distinctCommitRepos = commitActivity.distinctRepositoriesCount.value;

  const achievements: Achievement[] = [
    {
      id: "first-public-repo",
      title: "First Public Repository",
      description: "Published at least 1 owned public repository on GitHub.",
      qualificationCondition: "ownedPublicRepositories >= 1",
      evidence:
        ownedCount !== null
          ? `${ownedCount} owned public repositories observed.`
          : "Repository data unavailable.",
      relatedMetric: "repositories.ownedCount",
      verificationStatus: evaluateCountThreshold(ownedCount, ownedStatus, 1),
    },
    {
      id: "repository-builder",
      title: "Repository Builder",
      description:
        "Created at least 3 new non-fork public repositories during the selected year.",
      qualificationCondition: "ownedNonForkCreatedInYear >= 3",
      evidence:
        createdInYear !== null
          ? `${createdInYear} non-fork owned repositories created in period.`
          : "Repository creation data unavailable.",
      relatedMetric: "repositories.ownedNonForkCreatedInYear",
      verificationStatus: evaluateCountThreshold(
        createdInYear,
        createdStatus,
        3
      ),
    },
    {
      id: "open-source-explorer",
      title: "Open Source Explorer",
      description:
        "Opened at least 1 public Pull Request in an external repository.",
      qualificationCondition: "externalRepositoriesWithPRs >= 1",
      evidence: isAvailableStatus(prStatus)
        ? `${externalPrRepos} external repositories with public PRs.`
        : "Pull request data unavailable.",
      relatedMetric: "collaboration.externalRepositoriesWithPRs",
      verificationStatus: evaluateCountThreshold(
        isAvailableStatus(prStatus) ? externalPrRepos : null,
        prStatus,
        1
      ),
    },
    {
      id: "consistent-contributor",
      title: "Consistent Contributor",
      description:
        "Recorded at least 30 active UTC days or a 7-day Observed Public Commit Streak.",
      qualificationCondition:
        "activeDaysCount >= 30 OR longestObservedStreak >= 7",
      evidence:
        activeDays !== null && streakDays !== null
          ? `${activeDays} active UTC days; longest observed streak ${streakDays} days.`
          : "Commit rhythm data unavailable.",
      relatedMetric: "commitActivity.streak",
      verificationStatus:
        !isAvailableStatus(commitsStatus) ||
        activeDays === null ||
        streakDays === null
          ? "unverified"
          : activeDays >= 30 || streakDays >= 7
            ? "unlocked"
            : isCompleteStatus(commitsStatus)
              ? "locked"
              : "unverified",
    },
    {
      id: "language-explorer",
      title: "Language Explorer",
      description:
        "Inspected public repositories span at least 4 programming languages.",
      qualificationCondition: "detectedLanguagesCount >= 4",
      evidence: isAvailableStatus(langsStatus)
        ? `${langsCount} languages detected across inspected repositories.`
        : "Language data unavailable.",
      relatedMetric: "languages.detectedLanguagesCount",
      verificationStatus: evaluateCountThreshold(
        isAvailableStatus(langsStatus) ? langsCount : null,
        langsStatus,
        4
      ),
    },
    {
      id: "pr-contributor",
      title: "Pull Request Contributor",
      description:
        "Created at least 5 public Pull Requests during the selected year.",
      qualificationCondition: "pullRequestsCreated >= 5",
      evidence:
        prsCreated !== null
          ? `${prsCreated} public Pull Requests created in period.`
          : "Pull request data unavailable.",
      relatedMetric: "collaboration.pullRequestsCreated",
      verificationStatus: evaluateCountThreshold(prsCreated, prStatus, 5),
    },
    {
      id: "issue-reporter",
      title: "Issue Reporter",
      description:
        "Opened at least 3 public Issues during the selected year.",
      qualificationCondition: "issuesCreated >= 3",
      evidence:
        issuesCreated !== null
          ? `${issuesCreated} public Issues created in period.`
          : "Issue data unavailable.",
      relatedMetric: "collaboration.issuesCreated",
      verificationStatus: evaluateCountThreshold(
        issuesCreated,
        issueStatus,
        3
      ),
    },
    {
      id: "collaboration-contributor",
      title: "Collaboration Contributor",
      description:
        "Combined at least 5 public Pull Requests and Issues across repositories.",
      qualificationCondition: "(pullRequestsCreated + issuesCreated) >= 5",
      evidence:
        prsCreated !== null && issuesCreated !== null
          ? `${prsCreated} PRs + ${issuesCreated} Issues = ${
              prsCreated + issuesCreated
            } collaboration items.`
          : "Collaboration data unavailable.",
      relatedMetric: "collaboration",
      verificationStatus:
        !isAvailableStatus(prStatus) ||
        !isAvailableStatus(issueStatus) ||
        prsCreated === null ||
        issuesCreated === null
          ? "unverified"
          : prsCreated + issuesCreated >= 5
            ? "unlocked"
            : isCompleteStatus(prStatus) && isCompleteStatus(issueStatus)
              ? "locked"
              : "unverified",
    },
    {
      id: "multi-project-contributor",
      title: "Multiple Projects Contributor",
      description:
        "Authored publicly indexed commits across at least 3 distinct repositories.",
      qualificationCondition: "distinctRepositoriesCount >= 3",
      evidence:
        distinctCommitRepos !== null
          ? `${distinctCommitRepos} distinct repositories with indexed authored commits.`
          : "Commit repository data unavailable.",
      relatedMetric: "commitActivity.distinctRepositoriesCount",
      verificationStatus: evaluateCountThreshold(
        distinctCommitRepos,
        commitsStatus,
        3
      ),
    },
  ];

  // If account was created after selected year, no historical achievements can be unlocked
  if (overview.accountCreatedAfterSelectedYear) {
    return achievements.map((a) => ({
      ...a,
      verificationStatus:
        a.id === "first-public-repo" ? a.verificationStatus : "locked",
      evidence:
        a.id === "first-public-repo"
          ? a.evidence
          : "Account was created after the selected year.",
    }));
  }

  return achievements;
}
