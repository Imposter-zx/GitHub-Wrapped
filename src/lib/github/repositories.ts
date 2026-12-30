import { z } from "zod";
import { githubFetch } from "./client";
import {
  createCollectedMetric,
  type CollectedMetric,
  type DataStatus,
} from "./completeness";
import {
  githubRepoSchema,
  normalizeRepo,
  type NormalizedRepo,
} from "./normalizers/records";
import { paginateGitHub } from "./pagination";
import type { RateLimitManager } from "./rate-limit-manager";

export interface CollectedRepositories {
  owned: NormalizedRepo[];
  external: NormalizedRepo[];
  excludedCount: number;
}

const repoListSchema = z.array(githubRepoSchema);

export async function collectPublicRepositories(
  username: string,
  options?: {
    maxPages?: number;
    rateLimitManager?: RateLimitManager;
  }
): Promise<CollectedMetric<CollectedRepositories>> {
  const maxPages = options?.maxPages ?? 10;
  const encodedUser = encodeURIComponent(username);
  const initialUrl = `/users/${encodedUser}/repos?type=all&sort=updated&direction=desc&per_page=100&page=1`;

  const paginated = await paginateGitHub({
    initialUrl,
    maxPages,
    fetchPage: async (url) => {
      const res = await githubFetch({
        pathOrUrl: url,
        schema: repoListSchema,
        bucket: "core",
        rateLimitManager: options?.rateLimitManager,
      });

      if (!res.ok) {
        const rateLimited =
          res.error.kind === "primary_rate_limit" ||
          res.error.kind === "secondary_rate_limit";
        return {
          items: [],
          linkHeader: null,
          rateLimited,
          error: res.error.message,
        };
      }

      return {
        items: res.data,
        linkHeader: res.linkHeader,
      };
    },
  });

  const seenIds = new Set<number>();
  const owned: NormalizedRepo[] = [];
  const external: NormalizedRepo[] = [];
  let excludedCount = 0;
  const targetLower = username.toLowerCase();

  for (const raw of paginated.items) {
    if (seenIds.has(raw.id)) continue;
    seenIds.add(raw.id);

    const normalized = normalizeRepo(raw);
    if (!normalized) {
      excludedCount += 1;
      continue;
    }

    if (normalized.ownerLogin.toLowerCase() === targetLower) {
      owned.push(normalized);
    } else {
      external.push(normalized);
    }
  }

  const totalValid = owned.length + external.length;
  let status: DataStatus;
  if (!paginated.rateLimitComplete && totalValid === 0) {
    status = "rate_limited";
  } else if (!paginated.paginationComplete || !paginated.rateLimitComplete) {
    status = "incomplete";
  } else if (totalValid === 0) {
    status = "zero";
  } else {
    status = "verified";
  }

  return createCollectedMetric({
    value: { owned, external, excludedCount },
    status,
    source: "GET /users/{username}/repos?type=all",
    definition:
      "Public repositories visible to the target account, separated into owned repositories and external member/collaborator repositories.",
    inspectedCount: totalValid,
    skippedCount: excludedCount,
    paginationComplete: paginated.paginationComplete,
    rateLimitComplete: paginated.rateLimitComplete,
    limitation:
      paginated.warnings.length > 0 ? paginated.warnings.join(" ") : undefined,
    warnings: [
      ...(excludedCount > 0
        ? [`Excluded ${excludedCount} non-public or disabled repositories.`]
        : []),
      ...paginated.warnings,
    ],
  });
}
