import { InMemoryCacheStore } from "@/lib/cache/memory-cache";
import {
  buildCacheKey,
  getTtlForResource,
  ReplayCacheCoordinator,
} from "@/lib/cache/replay-cache";
import { collectPublicAuthoredCommits, type CollectedCommitsData } from "./commits";
import { createCollectedMetric, type CollectedMetric } from "./completeness";
import { collectPublicIssuesAndPRs, type CollectedIssuesAndPRsData } from "./issues";
import { collectPublicRepoLanguages, type CollectedLanguagesData } from "./languages";
import { RateLimitManager } from "./rate-limit-manager";
import { collectPublicRepositories, type CollectedRepositories } from "./repositories";
import { collectOwnedRepoStarHistory, type CollectedStarHistoryData } from "./star-history";
import { collectPublicProfile, type PublicProfileData } from "./users";

export interface PublicYearDataset {
  username: string;
  year: number;
  collectedAt: string;
  cacheHit: boolean;
  profile: CollectedMetric<PublicProfileData>;
  repositories: CollectedMetric<CollectedRepositories>;
  commits: CollectedMetric<CollectedCommitsData>;
  issuesAndPRs: CollectedMetric<CollectedIssuesAndPRsData>;
  languages: CollectedMetric<CollectedLanguagesData>;
  starHistory: CollectedMetric<CollectedStarHistoryData>;
}

const defaultCacheCoordinator = new ReplayCacheCoordinator(
  new InMemoryCacheStore()
);

/**
 * Orchestrates public-only GitHub data collection for a username + year
 * with caching, in-flight request coalescing, and rate-limit awareness.
 */
export async function collectPublicGitHubYear(
  username: string,
  year: number,
  options?: {
    cache?: ReplayCacheCoordinator;
    rateLimitManager?: RateLimitManager;
  }
): Promise<PublicYearDataset> {
  const cache = options?.cache ?? defaultCacheCoordinator;
  const rateLimitManager = options?.rateLimitManager ?? new RateLimitManager();
  const datasetKey = buildCacheKey("dataset", { username, year });
  const datasetTtl = getTtlForResource("dataset", year);

  const { value, cacheHit } = await cache.getOrFetch<PublicYearDataset>(
    datasetKey,
    datasetTtl,
    async () => {
      const profile = await collectPublicProfile(username, rateLimitManager);

      if (profile.value.notFound) {
        const emptyUnavailable = <T>(
          val: T,
          source: string,
          definition: string
        ) =>
          createCollectedMetric({
            value: val,
            status: "unavailable",
            source,
            definition,
            limitation: `Skipped because GitHub user "${username}" was not found.`,
          });

        return {
          shouldCache: true,
          value: {
            username,
            year,
            collectedAt: new Date().toISOString(),
            cacheHit: false,
            profile,
            repositories: emptyUnavailable(
              { owned: [], external: [], excludedCount: 0 },
              "GET /users/{username}/repos",
              "Public repositories"
            ),
            commits: emptyUnavailable(
              { commits: [], reportedTotalCount: 0, subdividedRangesCount: 0 },
              "GET /search/commits",
              "Publicly Indexed Authored Commits"
            ),
            issuesAndPRs: emptyUnavailable(
              { prsCreated: [], prsMerged: [], issuesCreated: [] },
              "GET /search/issues",
              "Public PRs and Issues"
            ),
            languages: emptyUnavailable(
              {
                languages: [],
                totalBytes: 0,
                inspectedRepos: [],
                skippedRepos: [],
              },
              "GET /repos/{owner}/{repo}/languages",
              "Current language distribution of inspected public repositories."
            ),
            starHistory: emptyUnavailable(
              {
                totalStarsAddedInYear: null,
                currentOwnedNonForkStarsSnapshot: 0,
                repos: [],
                scannedRepos: [],
                skippedRepos: [],
                hasBoundaryUncertainty: false,
              },
              "GET /repos/{owner}/{repo}/stargazers/history",
              "Stars added to owned non-fork public repositories."
            ),
          },
        };
      }

      const repositories = await collectPublicRepositories(username, {
        rateLimitManager,
      });

      const commits = await collectPublicAuthoredCommits(username, year, {
        rateLimitManager,
      });

      const issuesAndPRs = await collectPublicIssuesAndPRs(username, year, {
        rateLimitManager,
      });

      const reposUnavailable =
        repositories.status === "rate_limited" ||
        repositories.status === "unavailable";

      const allPublicRepos = [
        ...repositories.value.owned,
        ...repositories.value.external,
      ];

      const languages =
        reposUnavailable && allPublicRepos.length === 0
          ? createCollectedMetric<CollectedLanguagesData>({
              value: {
                languages: [],
                totalBytes: 0,
                inspectedRepos: [],
                skippedRepos: [],
              },
              status: repositories.status,
              source: "GET /repos/{owner}/{repo}/languages",
              definition:
                "Current language distribution of inspected public repositories (byte counts on default branches; does not represent annual coding time).",
              rateLimitComplete: repositories.rateLimitComplete,
              paginationComplete: false,
              limitation:
                "Skipped language inspection because public repository listing was unavailable or rate-limited.",
            })
          : await collectPublicRepoLanguages(allPublicRepos, {
              cache,
              rateLimitManager,
            });

      const starHistory =
        reposUnavailable && repositories.value.owned.length === 0
          ? createCollectedMetric<CollectedStarHistoryData>({
              value: {
                totalStarsAddedInYear: null,
                currentOwnedNonForkStarsSnapshot: 0,
                repos: [],
                scannedRepos: [],
                skippedRepos: [],
                hasBoundaryUncertainty: false,
              },
              status: repositories.status,
              source: "GET /repos/{owner}/{repo}/stargazers/history",
              definition:
                "Stars added to eligible public, owned, non-fork repositories during the selected year (weekly/daily deltas, not personal developer stars).",
              rateLimitComplete: repositories.rateLimitComplete,
              paginationComplete: false,
              limitation:
                "Skipped star history inspection because public repository listing was unavailable or rate-limited.",
            })
          : await collectOwnedRepoStarHistory(repositories.value.owned, year, {
              cache,
              rateLimitManager,
            });

      const hasRateLimitFailure = [
        profile,
        repositories,
        commits,
        issuesAndPRs,
        languages,
        starHistory,
      ].some((m) => m.status === "rate_limited");

      const hasCoreUnavailable = [
        profile,
        repositories,
        commits,
        issuesAndPRs,
      ].some((m) => m.status === "unavailable");

      return {
        // Avoid caching rate-limited or transiently unavailable core datasets
        shouldCache: !hasRateLimitFailure && !hasCoreUnavailable,
        value: {
          username,
          year,
          collectedAt: new Date().toISOString(),
          cacheHit: false,
          profile,
          repositories,
          commits,
          issuesAndPRs,
          languages,
          starHistory,
        },
      };
    }
  );

  return {
    ...value,
    cacheHit,
  };
}
