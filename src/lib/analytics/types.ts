import { z } from "zod";
import type { DataStatus } from "@/lib/github/completeness";

export const dataStatusSchema = z.enum([
  "verified",
  "zero",
  "incomplete",
  "unavailable",
  "rate_limited",
  "pending",
]);

export const metricPeriodSchema = z.object({
  year: z.number().int(),
  startUtc: z.string(),
  endUtc: z.string(),
  scope: z.enum(["full_year", "year_to_date"]),
  timezone: z.literal("UTC"),
});

export type MetricPeriod = z.infer<typeof metricPeriodSchema>;

export const metricCompletenessSchema = z.object({
  inspectedCount: z.number().int().nonnegative(),
  skippedCount: z.number().int().nonnegative(),
  paginationComplete: z.boolean(),
  rateLimitComplete: z.boolean(),
});

export function createAnalyticsMetricSchema<T extends z.ZodTypeAny>(
  valueSchema: T
) {
  return z.object({
    value: valueSchema,
    status: dataStatusSchema,
    source: z.string(),
    definition: z.string(),
    period: metricPeriodSchema,
    completeness: metricCompletenessSchema,
    limitation: z.string().nullable(),
    warnings: z.array(z.string()),
  });
}

export interface AnalyticsMetric<T> {
  value: T;
  status: DataStatus;
  source: string;
  definition: string;
  period: MetricPeriod;
  completeness: {
    inspectedCount: number;
    skippedCount: number;
    paginationComplete: boolean;
    rateLimitComplete: boolean;
  };
  limitation: string | null;
  warnings: string[];
}

export const methodologyEntrySchema = z.object({
  metricId: z.string(),
  name: z.string(),
  definition: z.string(),
  calculation: z.string(),
  dataSource: z.string(),
  timePeriod: z.string(),
  scope: z.string(),
  knownLimitations: z.string(),
  completenessState: dataStatusSchema,
});

export type MethodologyEntry = z.infer<typeof methodologyEntrySchema>;

export const achievementSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  qualificationCondition: z.string(),
  evidence: z.string(),
  relatedMetric: z.string(),
  verificationStatus: z.enum(["unlocked", "locked", "unverified"]),
});

export type Achievement = z.infer<typeof achievementSchema>;

export const developerArchetypeSchema = z.object({
  id: z.enum([
    "the-builder",
    "the-explorer",
    "the-collaborator",
    "the-consistent-coder",
    "the-specialist",
    "unavailable",
  ]),
  name: z.string(),
  description: z.string(),
  supportingEvidence: z.array(z.string()),
  relatedMetrics: z.record(z.string(), z.union([z.number(), z.string(), z.null()])),
  ruleExplanation: z.string(),
  disclaimer: z.string(),
});

export type DeveloperArchetype = z.infer<typeof developerArchetypeSchema>;

const overviewSchema = z.object({
  username: z.string(),
  displayName: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  profileUrl: z.string().nullable(),
  accountCreatedAt: z.string().nullable(),
  accountAgeYearsAtPeriodEnd: z.number().nullable(),
  accountCreatedAfterSelectedYear: z.boolean(),
  publicReposSnapshot: createAnalyticsMetricSchema(z.number().nullable()),
  followersSnapshot: createAnalyticsMetricSchema(z.number().nullable()),
  followingSnapshot: createAnalyticsMetricSchema(z.number().nullable()),
  publicOrgs: createAnalyticsMetricSchema(
    z.array(
      z.object({
        login: z.string(),
        avatarUrl: z.string(),
      })
    )
  ),
  ownedReposCreatedInYear: createAnalyticsMetricSchema(z.number().nullable()),
});

const commitActivitySchema = z.object({
  label: z.literal("Publicly Indexed Authored Commits"),
  scopeNote: z.string(),
  totalCommits: createAnalyticsMetricSchema(z.number().nullable()),
  monthlyDistribution: z.array(
    z.object({
      month: z.string(),
      monthIndex: z.number().int().min(1).max(12),
      commits: z.number().int().nonnegative(),
    })
  ),
  mostActiveMonth: z
    .object({ month: z.string(), commits: z.number().int().nonnegative() })
    .nullable(),
  leastActiveMonth: z
    .object({ month: z.string(), commits: z.number().int().nonnegative() })
    .nullable(),
  averageCommitsPerActiveMonth: z.number().nullable(),
  activeDaysCount: createAnalyticsMetricSchema(z.number().nullable()),
  weekdayDistribution: z.array(
    z.object({
      weekday: z.string(),
      weekdayIndex: z.number().int().min(0).max(6),
      commits: z.number().int().nonnegative(),
    })
  ),
  mostActiveWeekday: z
    .object({ weekday: z.string(), commits: z.number().int().nonnegative() })
    .nullable(),
  dailyActivity: z.array(
    z.object({
      date: z.string(),
      commits: z.number().int().nonnegative(),
    })
  ),
  distinctRepositoriesCount: createAnalyticsMetricSchema(z.number().nullable()),
  topRepositoriesByCommits: z.array(
    z.object({
      repositoryFullName: z.string(),
      commits: z.number().int().positive(),
    })
  ),
  streak: createAnalyticsMetricSchema(
    z
      .object({
        label: z.literal("Observed Public Commit Streak"),
        longestDays: z.number().int().nonnegative(),
        startDate: z.string().nullable(),
        endDate: z.string().nullable(),
        isLowerBound: z.boolean(),
      })
      .nullable()
  ),
});

const collaborationSchema = z.object({
  pullRequestsCreated: createAnalyticsMetricSchema(z.number().nullable()),
  pullRequestsMerged: createAnalyticsMetricSchema(z.number().nullable()),
  pullRequestsClosedInCreatedCohort: createAnalyticsMetricSchema(
    z.number().nullable()
  ),
  mergedRateWithinCreatedCohort: z.number().nullable(),
  repositoriesWithPRs: z.array(
    z.object({ repositoryFullName: z.string(), count: z.number().int().positive() })
  ),
  externalRepositoriesWithPRs: z.array(
    z.object({ repositoryFullName: z.string(), count: z.number().int().positive() })
  ),
  issuesCreated: createAnalyticsMetricSchema(z.number().nullable()),
  issuesClosedInCreatedCohort: createAnalyticsMetricSchema(
    z.number().nullable()
  ),
  repositoriesWithIssues: z.array(
    z.object({ repositoryFullName: z.string(), count: z.number().int().positive() })
  ),
  issuesMonthlyDistribution: z.array(
    z.object({
      month: z.string(),
      monthIndex: z.number().int().min(1).max(12),
      issues: z.number().int().nonnegative(),
    })
  ),
});

const repoSummarySchema = z.object({
  fullName: z.string(),
  htmlUrl: z.string(),
  description: z.string().nullable(),
  primaryLanguage: z.string().nullable(),
  isFork: z.boolean(),
  isArchived: z.boolean(),
  stargazersCount: z.number().int().nonnegative(),
  forksCount: z.number().int().nonnegative(),
  createdAt: z.string().nullable(),
  pushedAt: z.string().nullable(),
});

const repositoriesAnalyticsSchema = z.object({
  ownedCount: createAnalyticsMetricSchema(z.number().nullable()),
  externalCount: createAnalyticsMetricSchema(z.number().nullable()),
  ownedNonForkCreatedInYear: createAnalyticsMetricSchema(z.number().nullable()),
  mostActiveRepositories: z.array(
    z.object({
      repositoryFullName: z.string(),
      commits: z.number().int().positive(),
      isOwned: z.boolean(),
    })
  ),
  recentlyUpdatedOwned: z.array(repoSummarySchema),
  mostStarredOwnedSnapshot: z.array(repoSummarySchema),
  mostForkedOwnedSnapshot: z.array(repoSummarySchema),
});

const languagesAnalyticsSchema = z.object({
  label: z.literal("Current language distribution of inspected public repositories."),
  dominantLanguage: createAnalyticsMetricSchema(z.string().nullable()),
  totalBytes: z.number().nonnegative(),
  detectedLanguagesCount: z.number().int().nonnegative(),
  diversityIndex: z.number().nullable(),
  distribution: createAnalyticsMetricSchema(
    z.array(
      z.object({
        language: z.string(),
        bytes: z.number().nonnegative(),
        percentage: z.number().nonnegative(),
      })
    )
  ),
});

const starImpactSchema = z.object({
  label: z.literal("Stars added to inspected owned public repositories."),
  starsAddedInYear: createAnalyticsMetricSchema(z.number().nullable()),
  currentOwnedNonForkStarsSnapshot: z.number().int().nonnegative(),
  hasBoundaryUncertainty: z.boolean(),
  perRepository: z.array(
    z.object({
      repositoryFullName: z.string(),
      starsAddedInYear: z.number().nullable(),
      currentStargazersSnapshot: z.number().int().nonnegative(),
      status: dataStatusSchema,
      boundaryUncertain: z.boolean(),
      limitation: z.string().nullable(),
    })
  ),
});

export const annualReplayReportSchema = z.object({
  reportVersion: z.literal("1.0.0"),
  username: z.string(),
  displayName: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  profileUrl: z.string().nullable(),
  selectedYear: z.number().int(),
  generatedAt: z.string(),
  collectionWindow: metricPeriodSchema,
  periodScope: z.enum(["full_year", "year_to_date"]),
  overallDataQuality: z.enum(["complete", "partial", "limited"]),
  metrics: z.object({
    totalCommits: createAnalyticsMetricSchema(z.number().nullable()),
    activeDays: createAnalyticsMetricSchema(z.number().nullable()),
    longestStreakDays: createAnalyticsMetricSchema(z.number().nullable()),
    pullRequestsCreated: createAnalyticsMetricSchema(z.number().nullable()),
    pullRequestsMerged: createAnalyticsMetricSchema(z.number().nullable()),
    issuesCreated: createAnalyticsMetricSchema(z.number().nullable()),
    starsAddedOwnedRepos: createAnalyticsMetricSchema(z.number().nullable()),
    dominantLanguage: createAnalyticsMetricSchema(z.string().nullable()),
  }),
  overview: overviewSchema,
  commitActivity: commitActivitySchema,
  collaboration: collaborationSchema,
  repositories: repositoriesAnalyticsSchema,
  languages: languagesAnalyticsSchema,
  starImpact: starImpactSchema,
  achievements: z.array(achievementSchema),
  developerArchetype: developerArchetypeSchema,
  stories: z.object({
    story1Identity: z.object({
      available: z.boolean(),
      username: z.string(),
      displayName: z.string().nullable(),
      avatarUrl: z.string().nullable(),
      profileUrl: z.string().nullable(),
      selectedYear: z.number().int(),
      periodScope: z.enum(["full_year", "year_to_date"]),
      accountCreatedAt: z.string().nullable(),
      accountAgeYearsAtPeriodEnd: z.number().nullable(),
      accountCreatedAfterSelectedYear: z.boolean(),
      publicReposSnapshot: z.number().nullable(),
      followersSnapshot: z.number().nullable(),
      publicOrgsCount: z.number().nullable(),
    }),
    story2Commits: z.object({
      available: z.boolean(),
      label: z.string(),
      totalCommits: z.number().nullable(),
      status: dataStatusSchema,
      mostActiveMonth: z
        .object({ month: z.string(), commits: z.number() })
        .nullable(),
      mostActiveWeekday: z
        .object({ weekday: z.string(), commits: z.number() })
        .nullable(),
      monthlyDistribution: z.array(
        z.object({ month: z.string(), commits: z.number() })
      ),
      limitation: z.string().nullable(),
    }),
    story3Collaboration: z.object({
      available: z.boolean(),
      prsCreated: z.number().nullable(),
      prsMerged: z.number().nullable(),
      issuesCreated: z.number().nullable(),
      externalPrReposCount: z.number(),
      topExternalPrRepos: z.array(
        z.object({ repositoryFullName: z.string(), count: z.number() })
      ),
      status: dataStatusSchema,
    }),
    story4LanguagesAndRepos: z.object({
      available: z.boolean(),
      languageLabel: z.string(),
      dominantLanguage: z.string().nullable(),
      topLanguages: z.array(
        z.object({
          language: z.string(),
          bytes: z.number(),
          percentage: z.number(),
        })
      ),
      mostActiveRepositories: z.array(
        z.object({
          repositoryFullName: z.string(),
          commits: z.number(),
          isOwned: z.boolean(),
        })
      ),
      mostStarredOwnedSnapshot: z.array(repoSummarySchema),
    }),
    story5RhythmAndStars: z.object({
      available: z.boolean(),
      streakLabel: z.string(),
      longestStreakDays: z.number().nullable(),
      streakIsLowerBound: z.boolean(),
      activeDaysCount: z.number().nullable(),
      dailyActivity: z.array(
        z.object({ date: z.string(), commits: z.number() })
      ),
      starLabel: z.string(),
      starsAddedInYear: z.number().nullable(),
      starStatus: dataStatusSchema,
      currentOwnedNonForkStarsSnapshot: z.number(),
      warnings: z.array(z.string()),
    }),
    story6Summary: z.object({
      overallDataQuality: z.enum(["complete", "partial", "limited"]),
      highlights: z.array(z.string()),
      achievementsUnlockedCount: z.number().int().nonnegative(),
      archetypeName: z.string(),
      incompleteOrUnavailableMetrics: z.array(z.string()),
      methodologyCount: z.number().int().nonnegative(),
    }),
  }),
  methodology: z.array(methodologyEntrySchema),
  warnings: z.array(z.string()),
});

export type AnnualReplayReport = z.infer<typeof annualReplayReportSchema>;
