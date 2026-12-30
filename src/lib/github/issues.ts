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
  extractRepoFullNameFromUrl,
  type NormalizedIssueOrPR,
} from "./normalizers/records";
import { paginateGitHub } from "./pagination";
import type { RateLimitManager } from "./rate-limit-manager";

const searchIssueItemSchema = z.object({
  id: z.number(),
  number: z.number(),
  title: z.string(),
  state: z.string(),
  html_url: z.string(),
  repository_url: z.string(),
  created_at: z.string(),
  closed_at: z.string().nullable().optional(),
  draft: z.boolean().optional(),
  pull_request: z
    .object({
      merged_at: z.string().nullable().optional(),
    })
    .optional(),
});

const searchIssuesResponseSchema = z.object({
  total_count: z.number().int().nonnegative(),
  incomplete_results: z.boolean(),
  items: z.array(searchIssueItemSchema),
});

export interface CollectedIssuesAndPRsData {
  prsCreated: NormalizedIssueOrPR[];
  prsMerged: NormalizedIssueOrPR[];
  issuesCreated: NormalizedIssueOrPR[];
}

async function runSearchIssuesQuery(
  queryBuilder: (range: DateRange) => string,
  kind: "pr" | "issue",
  year: number,
  options?: {
    maxPagesPerQuery?: number;
    maxSearchQueries?: number;
    rateLimitManager?: RateLimitManager;
  }
): Promise<{
  items: NormalizedIssueOrPR[];
  paginationComplete: boolean;
  rateLimitComplete: boolean;
  warnings: string[];
}> {
  const maxPagesPerQuery = options?.maxPagesPerQuery ?? 10;
  const maxSearchQueries = options?.maxSearchQueries ?? 15;
  const deduped = new Map<string, NormalizedIssueOrPR>();
  const warnings: string[] = [];
  let queriesExecuted = 0;
  let paginationComplete = true;
  let rateLimitComplete = true;

  async function collectRange(range: DateRange): Promise<void> {
    if (queriesExecuted >= maxSearchQueries) {
      paginationComplete = false;
      warnings.push(
        `Stopped ${kind} search subdivision after maxSearchQueries (${maxSearchQueries}).`
      );
      return;
    }

    queriesExecuted += 1;
    const q = queryBuilder(range);
    const initialUrl = `/search/issues?q=${encodeURIComponent(q)}&per_page=100&page=1`;

    let rangeIncomplete = false;
    let rangeRateLimited = false;

    const paginated = await paginateGitHub({
      initialUrl,
      maxPages: maxPagesPerQuery,
      isSearchEndpoint: true,
      fetchPage: async (url) => {
        const res = await githubFetch({
          pathOrUrl: url,
          schema: searchIssuesResponseSchema,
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

        if (res.data.incomplete_results) rangeIncomplete = true;
        return {
          items: res.data.items,
          linkHeader: res.linkHeader,
          totalCount: res.data.total_count,
          incompleteResults: res.data.incomplete_results,
        };
      },
    });

    if (rangeRateLimited || !paginated.rateLimitComplete) {
      rateLimitComplete = false;
      paginationComplete = false;
      warnings.push(...paginated.warnings);
      return;
    }

    if (
      paginated.searchCapReached ||
      rangeIncomplete ||
      paginated.incompleteResults
    ) {
      const subRanges = subdivideDateRange(range);
      if (subRanges && queriesExecuted < maxSearchQueries) {
        for (const sub of subRanges) {
          if (queriesExecuted >= maxSearchQueries || !rateLimitComplete) {
            paginationComplete = false;
            break;
          }
          await collectRange(sub);
        }
        return;
      }

      paginationComplete = false;
      warnings.push(
        `Search query for ${kind} in ${range.start}..${range.end} was incomplete or hit the 1,000-result cap.`
      );
    } else if (!paginated.paginationComplete) {
      paginationComplete = false;
      warnings.push(...paginated.warnings);
    }

    for (const raw of paginated.items) {
      // Never count PRs as issues
      const isPR = raw.pull_request !== undefined;
      if (kind === "issue" && isPR) continue;
      if (kind === "pr" && !isPR) continue;

      const repoFullName = extractRepoFullNameFromUrl(raw.repository_url);
      const dedupeKey = `${repoFullName}#${raw.number}`;
      if (!deduped.has(dedupeKey)) {
        deduped.set(dedupeKey, {
          id: raw.id,
          number: raw.number,
          kind,
          title: raw.title,
          state: raw.state,
          repositoryFullName: repoFullName,
          htmlUrl: raw.html_url,
          createdAt: toUtcIsoTimestamp(raw.created_at) ?? raw.created_at,
          closedAt: toUtcIsoTimestamp(raw.closed_at),
          mergedAt: toUtcIsoTimestamp(raw.pull_request?.merged_at),
          isDraft: raw.draft ?? false,
        });
      }
    }
  }

  await collectRange(getYearDateRange(year));

  return {
    items: Array.from(deduped.values()),
    paginationComplete,
    rateLimitComplete,
    warnings: Array.from(new Set(warnings)),
  };
}

export async function collectPublicIssuesAndPRs(
  username: string,
  year: number,
  options?: {
    maxPagesPerQuery?: number;
    maxSearchQueriesPerKind?: number;
    rateLimitManager?: RateLimitManager;
  }
): Promise<CollectedMetric<CollectedIssuesAndPRsData>> {
  const sharedOpts = {
    maxPagesPerQuery: options?.maxPagesPerQuery,
    maxSearchQueries: options?.maxSearchQueriesPerKind,
    rateLimitManager: options?.rateLimitManager,
  };

  // Run sequentially to respect Search API rate limits; is:public guarantees public-only results
  const prsCreated = await runSearchIssuesQuery(
    (r) => `author:${username} is:pr is:public created:${r.start}..${r.end}`,
    "pr",
    year,
    sharedOpts
  );
  const prsMerged = await runSearchIssuesQuery(
    (r) => `author:${username} is:pr is:public merged:${r.start}..${r.end}`,
    "pr",
    year,
    sharedOpts
  );
  const issuesCreated = await runSearchIssuesQuery(
    (r) => `author:${username} is:issue is:public created:${r.start}..${r.end}`,
    "issue",
    year,
    sharedOpts
  );

  const paginationComplete =
    prsCreated.paginationComplete &&
    prsMerged.paginationComplete &&
    issuesCreated.paginationComplete;
  const rateLimitComplete =
    prsCreated.rateLimitComplete &&
    prsMerged.rateLimitComplete &&
    issuesCreated.rateLimitComplete;

  const totalItems =
    prsCreated.items.length +
    prsMerged.items.length +
    issuesCreated.items.length;

  let status: DataStatus;
  if (!rateLimitComplete && totalItems === 0) {
    status = "rate_limited";
  } else if (!paginationComplete || !rateLimitComplete) {
    status = "incomplete";
  } else if (totalItems === 0) {
    status = "zero";
  } else {
    status = "verified";
  }

  const warnings = Array.from(
    new Set([
      ...prsCreated.warnings,
      ...prsMerged.warnings,
      ...issuesCreated.warnings,
    ])
  );

  return createCollectedMetric({
    value: {
      prsCreated: prsCreated.items,
      prsMerged: prsMerged.items,
      issuesCreated: issuesCreated.items,
    },
    status,
    source: "GET /search/issues",
    definition:
      "Public Pull Requests created, Pull Requests merged, and Issues created by the target username in the selected year, kept strictly separate.",
    inspectedCount: totalItems,
    paginationComplete,
    rateLimitComplete,
    limitation:
      warnings.length > 0 ? warnings.join(" ") : undefined,
    warnings,
  });
}
