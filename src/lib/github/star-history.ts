import { z } from "zod";
import {
  buildCacheKey,
  getTtlForResource,
  ReplayCacheCoordinator,
} from "@/lib/cache/replay-cache";
import { githubFetch } from "./client";
import {
  createCollectedMetric,
  type CollectedMetric,
  type DataStatus,
} from "./completeness";
import { mapStarHistoryWeekToYear } from "./normalizers/dates";
import type { NormalizedRepo } from "./normalizers/records";
import { parseLinkHeader } from "./pagination";
import {
  RateLimitManager,
  runWithConcurrency,
} from "./rate-limit-manager";

const starHistoryWeekSchema = z.object({
  week: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
  days: z.array(z.number().int().nonnegative()).length(7),
});

const starHistoryResponseSchema = z.array(starHistoryWeekSchema);

export interface RepoStarHistoryResult {
  repositoryFullName: string;
  currentStargazersSnapshot: number;
  starsAddedInYear: number | null;
  status: DataStatus;
  boundaryUncertain: boolean;
  pagesFetched: number;
  limitation?: string;
}

export interface CollectedStarHistoryData {
  totalStarsAddedInYear: number | null;
  currentOwnedNonForkStarsSnapshot: number;
  repos: RepoStarHistoryResult[];
  scannedRepos: string[];
  skippedRepos: string[];
  hasBoundaryUncertainty: boolean;
}

const MAX_DOCUMENTED_STAR_HISTORY_PAGES = 100;

async function collectSingleRepoStarHistory(
  repo: NormalizedRepo,
  targetYear: number,
  maxPages: number,
  rateLimitManager: RateLimitManager
): Promise<RepoStarHistoryResult> {
  const [owner, name] = repo.fullName.split("/");
  const boundedMaxPages = Math.min(maxPages, MAX_DOCUMENTED_STAR_HISTORY_PAGES);
  let nextUrl: string | null = `/repos/${encodeURIComponent(
    owner
  )}/${encodeURIComponent(name)}/stargazers/history?per_page=30&page=1`;

  let pagesFetched = 0;
  let starsAddedInYear = 0;
  let boundaryUncertain = false;
  let sawAnyData = false;
  const seenUrls = new Set<string>();

  while (nextUrl && pagesFetched < boundedMaxPages) {
    if (seenUrls.has(nextUrl)) {
      return {
        repositoryFullName: repo.fullName,
        currentStargazersSnapshot: repo.stargazersCount,
        starsAddedInYear: null,
        status: "incomplete",
        boundaryUncertain,
        pagesFetched,
        limitation: "Stopped star history pagination due to repeated Link URL.",
      };
    }
    seenUrls.add(nextUrl);

    const res = await githubFetch({
      pathOrUrl: nextUrl,
      schema: starHistoryResponseSchema,
      bucket: "core",
      rateLimitManager,
    });

    if (!res.ok) {
      if (res.error.kind === "pending") {
        return {
          repositoryFullName: repo.fullName,
          currentStargazersSnapshot: repo.stargazersCount,
          starsAddedInYear: null,
          status: "pending",
          boundaryUncertain: false,
          pagesFetched,
          limitation:
            "Star history computation is pending (202 Accepted); preserved current star snapshot.",
        };
      }

      const isRateLimited =
        res.error.kind === "primary_rate_limit" ||
        res.error.kind === "secondary_rate_limit";

      return {
        repositoryFullName: repo.fullName,
        currentStargazersSnapshot: repo.stargazersCount,
        starsAddedInYear: null,
        status: isRateLimited ? "rate_limited" : "unavailable",
        boundaryUncertain: false,
        pagesFetched,
        limitation: `${res.error.message} Preserved current star snapshot (${repo.stargazersCount}).`,
      };
    }

    pagesFetched += 1;
    sawAnyData = true;

    let reachedBeforeYear = false;
    for (const entry of res.data) {
      const mapped = mapStarHistoryWeekToYear(
        entry.week,
        entry.days,
        targetYear
      );
      if (mapped.overlapsYearBoundary) {
        boundaryUncertain = true;
      }
      if (mapped.hasDaysInTargetYear) {
        starsAddedInYear += mapped.starsInTargetYear;
      }
      if (mapped.isCompletelyBeforeTargetYear) {
        reachedBeforeYear = true;
        break;
      }
    }

    if (reachedBeforeYear) {
      break;
    }

    const links = parseLinkHeader(res.linkHeader);
    nextUrl = links.next;
  }

  // If we hit the page cap without reaching before targetYear, mark incomplete
  if (nextUrl && pagesFetched >= boundedMaxPages) {
    return {
      repositoryFullName: repo.fullName,
      currentStargazersSnapshot: repo.stargazersCount,
      starsAddedInYear,
      status: "incomplete",
      boundaryUncertain,
      pagesFetched,
      limitation: `Reached star history page budget (${boundedMaxPages}) before completing ${targetYear}.`,
    };
  }

  const status: DataStatus = boundaryUncertain
    ? "incomplete"
    : sawAnyData && starsAddedInYear === 0
      ? "zero"
      : "verified";

  return {
    repositoryFullName: repo.fullName,
    currentStargazersSnapshot: repo.stargazersCount,
    starsAddedInYear,
    status,
    boundaryUncertain,
    pagesFetched,
    limitation: boundaryUncertain
      ? "Week overlapping Jan 1 or Dec 31 may not align strictly with UTC boundaries."
      : undefined,
  };
}

export async function collectOwnedRepoStarHistory(
  ownedRepos: readonly NormalizedRepo[],
  targetYear: number,
  options?: {
    maxRepos?: number;
    maxPagesPerRepo?: number;
    concurrency?: number;
    cache?: ReplayCacheCoordinator;
    rateLimitManager?: RateLimitManager;
  }
): Promise<CollectedMetric<CollectedStarHistoryData>> {
  const maxRepos = options?.maxRepos ?? 10;
  const maxPagesPerRepo = options?.maxPagesPerRepo ?? 10;
  const concurrency = options?.concurrency ?? 2;
  const rateLimitManager = options?.rateLimitManager ?? new RateLimitManager();

  // Strictly public, owned, non-fork repositories
  const eligible = ownedRepos
    .filter((r) => r.visibility === "public" && !r.isFork)
    .sort((a, b) => b.stargazersCount - a.stargazersCount);

  const currentOwnedNonForkStarsSnapshot = eligible.reduce(
    (sum, r) => sum + r.stargazersCount,
    0
  );

  const toScan = eligible.slice(0, maxRepos);
  const skippedRepos = eligible.slice(maxRepos).map((r) => r.fullName);

  const repoResults = await runWithConcurrency(
    toScan,
    concurrency,
    async (repo) => {
      if (repo.stargazersCount === 0) {
        return {
          repositoryFullName: repo.fullName,
          currentStargazersSnapshot: 0,
          starsAddedInYear: 0,
          status: "zero" as DataStatus,
          boundaryUncertain: false,
          pagesFetched: 0,
        };
      }

      const fetchHistory = async () => {
        const result = await collectSingleRepoStarHistory(
          repo,
          targetYear,
          maxPagesPerRepo,
          rateLimitManager
        );
        return {
          value: result,
          shouldCache:
            result.status === "verified" ||
            result.status === "zero" ||
            result.status === "incomplete",
        };
      };

      if (options?.cache) {
        const key = buildCacheKey("star_history", {
          repo: repo.fullName,
          year: targetYear,
        });
        const ttl = getTtlForResource("star_history", targetYear);
        const cached = await options.cache.getOrFetch(key, ttl, fetchHistory);
        return cached.value;
      }

      const res = await fetchHistory();
      return res.value;
    }
  );

  const scannedRepos = repoResults.map((r) => r.repositoryFullName);
  const hasBoundaryUncertainty = repoResults.some((r) => r.boundaryUncertain);
  const hasUnavailable = repoResults.some(
    (r) =>
      r.status === "unavailable" ||
      r.status === "rate_limited" ||
      r.status === "pending"
  );
  const hasIncomplete =
    skippedRepos.length > 0 ||
    repoResults.some((r) => r.status === "incomplete") ||
    hasBoundaryUncertainty;

  const validSums = repoResults
    .map((r) => r.starsAddedInYear)
    .filter((v): v is number => v !== null);

  const totalStarsAddedInYear =
    validSums.length > 0
      ? validSums.reduce((sum, v) => sum + v, 0)
      : eligible.length === 0
        ? 0
        : null;

  let status: DataStatus;
  if (repoResults.some((r) => r.status === "rate_limited") && validSums.length === 0) {
    status = "rate_limited";
  } else if (totalStarsAddedInYear === null && hasUnavailable) {
    status = "unavailable";
  } else if (hasIncomplete || hasUnavailable) {
    status = "incomplete";
  } else if (totalStarsAddedInYear === 0) {
    status = "zero";
  } else {
    status = "verified";
  }

  const warnings = repoResults
    .map((r) => (r.limitation ? `${r.repositoryFullName}: ${r.limitation}` : null))
    .filter((w): w is string => w !== null);

  if (skippedRepos.length > 0) {
    warnings.push(
      `Skipped ${skippedRepos.length} owned non-fork repositories due to scan budget (${maxRepos}).`
    );
  }

  return createCollectedMetric({
    value: {
      totalStarsAddedInYear,
      currentOwnedNonForkStarsSnapshot,
      repos: repoResults,
      scannedRepos,
      skippedRepos,
      hasBoundaryUncertainty,
    },
    status,
    source: "GET /repos/{owner}/{repo}/stargazers/history",
    definition:
      "Stars added to eligible public, owned, non-fork repositories during the selected year (weekly/daily deltas, not personal developer stars).",
    inspectedCount: scannedRepos.length,
    skippedCount: skippedRepos.length,
    paginationComplete: !hasIncomplete,
    rateLimitComplete: !repoResults.some((r) => r.status === "rate_limited"),
    limitation: warnings.length > 0 ? warnings.join(" ") : undefined,
    warnings,
  });
}
