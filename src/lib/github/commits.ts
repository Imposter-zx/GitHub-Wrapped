import { z } from "zod";
import { githubFetch } from "./client";
import {
  createCollectedMetric,
  type CollectedMetric,
  type DataStatus,
} from "./completeness";
import {
  getYearDateRange,
  subdivideDateRange,
  toUtcIsoTimestamp,
  type DateRange,
} from "./normalizers/dates";
import {
  isStrictlyPublicRepo,
  type NormalizedCommit,
} from "./normalizers/records";
import { paginateGitHub } from "./pagination";
import type { RateLimitManager } from "./rate-limit-manager";

const searchCommitItemSchema = z.object({
  sha: z.string(),
  html_url: z.string(),
  commit: z.object({
    message: z.string(),
    author: z.object({
      date: z.string(),
      name: z.string().optional(),
    }),
  }),
  author: z
    .object({
      login: z.string(),
    })
    .nullable()
    .optional(),
  repository: z.object({
    full_name: z.string(),
    private: z.boolean().optional(),
    visibility: z.string().optional(),
    disabled: z.boolean().optional(),
  }),
});

const searchCommitsResponseSchema = z.object({
  total_count: z.number().int().nonnegative(),
  incomplete_results: z.boolean(),
  items: z.array(searchCommitItemSchema),
});

export interface CollectedCommitsData {
  commits: NormalizedCommit[];
  reportedTotalCount: number;
  subdividedRangesCount: number;
}

export async function collectPublicAuthoredCommits(
  username: string,
  year: number,
  options?: {
    maxPagesPerQuery?: number;
    maxSearchQueries?: number;
    rateLimitManager?: RateLimitManager;
  }
): Promise<CollectedMetric<CollectedCommitsData>> {
  const maxPagesPerQuery = options?.maxPagesPerQuery ?? 10;
  const maxSearchQueries = options?.maxSearchQueries ?? 20;

  const deduped = new Map<string, NormalizedCommit>();
  const warnings: string[] = [];
  let queriesExecuted = 0;
  let subdividedRangesCount = 0;
  let reportedTotalCount = 0;
  let excludedRepoCount = 0;
  let allPaginationComplete = true;
  let allRateLimitComplete = true;
  let hadIncompleteResults = false;

  async function collectRange(range: DateRange, isRoot: boolean): Promise<void> {
    if (queriesExecuted >= maxSearchQueries) {
      allPaginationComplete = false;
      warnings.push(
        `Stopped commit search subdivision after reaching maxSearchQueries (${maxSearchQueries}).`
      );
      return;
    }

    queriesExecuted += 1;
    const q = `author:${username} author-date:${range.start}..${range.end}`;
    const initialUrl = `/search/commits?q=${encodeURIComponent(q)}&per_page=100&page=1`;

    let rangeTotalCount = 0;
    let rangeIncomplete = false;
    let rangeRateLimited = false;

    const paginated = await paginateGitHub({
      initialUrl,
      maxPages: maxPagesPerQuery,
      isSearchEndpoint: true,
      fetchPage: async (url) => {
        const res = await githubFetch({
          pathOrUrl: url,
          schema: searchCommitsResponseSchema,
          bucket: "search",
          allowAuth: true,
          rateLimitManager: options?.rateLimitManager,
        });

        if (!res.ok) {
          const rateLimited =
            res.error.kind === "primary_rate_limit" ||
            res.error.kind === "secondary_rate_limit";
          if (rateLimited) rangeRateLimited = true;
          return {
            items: [],
            linkHeader: null,
            rateLimited,
            error: res.error.message,
          };
        }

        rangeTotalCount = res.data.total_count;
        if (res.data.incomplete_results) {
          rangeIncomplete = true;
        }

        return {
          items: res.data.items,
          linkHeader: res.linkHeader,
          totalCount: res.data.total_count,
          incompleteResults: res.data.incomplete_results,
        };
      },
    });

    if (isRoot) {
      reportedTotalCount = rangeTotalCount;
    }

    if (rangeRateLimited || !paginated.rateLimitComplete) {
      allRateLimitComplete = false;
      allPaginationComplete = false;
      warnings.push(...paginated.warnings);
      return;
    }

    const needsSubdivision =
      paginated.searchCapReached || rangeIncomplete || paginated.incompleteResults;

    if (needsSubdivision) {
      const subRanges = subdivideDateRange(range);
      if (subRanges && queriesExecuted < maxSearchQueries) {
        subdividedRangesCount += 1;
        for (const sub of subRanges) {
          if (queriesExecuted >= maxSearchQueries || !allRateLimitComplete) {
            allPaginationComplete = false;
            break;
          }
          await collectRange(sub, false);
        }
        return;
      }

      // Cannot subdivide further (e.g., single day or budget reached)
      allPaginationComplete = false;
      if (rangeIncomplete || paginated.incompleteResults) {
        hadIncompleteResults = true;
      }
      warnings.push(
        `Range ${range.start}..${range.end} could not be completely collected (total_count=${rangeTotalCount}, incomplete_results=${rangeIncomplete}).`
      );
    } else if (!paginated.paginationComplete) {
      allPaginationComplete = false;
      warnings.push(...paginated.warnings);
    }

    for (const item of paginated.items) {
      if (!isStrictlyPublicRepo(item.repository)) {
        excludedRepoCount += 1;
        continue;
      }
      if (!deduped.has(item.sha)) {
        deduped.set(item.sha, {
          sha: item.sha,
          authorLogin: item.author?.login ?? null,
          authorDate:
            toUtcIsoTimestamp(item.commit.author.date) ?? item.commit.author.date,
          message: item.commit.message,
          repositoryFullName: item.repository.full_name,
          repositoryVisibility: "public",
          htmlUrl: item.html_url,
        });
      }
    }
  }

  await collectRange(getYearDateRange(year), true);

  const commits = Array.from(deduped.values());
  let status: DataStatus;
  if (!allRateLimitComplete && commits.length === 0) {
    status = "rate_limited";
  } else if (
    !allPaginationComplete ||
    !allRateLimitComplete ||
    hadIncompleteResults
  ) {
    status = "incomplete";
  } else if (commits.length === 0) {
    status = "zero";
  } else {
    status = "verified";
  }

  return createCollectedMetric({
    value: {
      commits,
      reportedTotalCount,
      subdividedRangesCount,
    },
    status,
    source: "GET /search/commits",
    definition:
      "Publicly Indexed Authored Commits on repository default branches for the selected year, filtered by author and author-date.",
    inspectedCount: commits.length,
    skippedCount: excludedRepoCount,
    paginationComplete: allPaginationComplete,
    rateLimitComplete: allRateLimitComplete,
    limitation:
      "GitHub Search Commits indexes commits on repository default branches only and caps each query at 1,000 results.",
    warnings: Array.from(new Set(warnings)),
  });
}
