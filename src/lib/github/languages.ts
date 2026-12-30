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
import type { NormalizedRepo } from "./normalizers/records";
import {
  RateLimitManager,
  runWithConcurrency,
} from "./rate-limit-manager";

const languageMapSchema = z.record(z.string(), z.number().nonnegative());

export interface LanguageBreakdownEntry {
  language: string;
  bytes: number;
  percentage: number;
}

export interface CollectedLanguagesData {
  languages: LanguageBreakdownEntry[];
  totalBytes: number;
  inspectedRepos: string[];
  skippedRepos: string[];
}

export async function collectPublicRepoLanguages(
  repos: readonly NormalizedRepo[],
  options?: {
    maxRepos?: number;
    concurrency?: number;
    cache?: ReplayCacheCoordinator;
    rateLimitManager?: RateLimitManager;
  }
): Promise<CollectedMetric<CollectedLanguagesData>> {
  const maxRepos = options?.maxRepos ?? 15;
  const concurrency = options?.concurrency ?? 3;
  const rateLimitManager = options?.rateLimitManager ?? new RateLimitManager();

  const publicRepos = repos.filter((r) => r.visibility === "public");
  // Prioritize non-archived, non-fork, most recently pushed repos
  const prioritized = [...publicRepos].sort((a, b) => {
    if (a.isArchived !== b.isArchived) return a.isArchived ? 1 : -1;
    if (a.isFork !== b.isFork) return a.isFork ? 1 : -1;
    return (b.pushedAt ?? "").localeCompare(a.pushedAt ?? "");
  });

  const toInspect = prioritized.slice(0, maxRepos);
  const skippedRepos = prioritized.slice(maxRepos).map((r) => r.fullName);

  const totals = new Map<string, number>();
  const inspectedRepos: string[] = [];
  const warnings: string[] = [];
  let rateLimitComplete = true;

  await runWithConcurrency(toInspect, concurrency, async (repo) => {
    if (rateLimitManager.isQuotaExhausted("core")) {
      rateLimitComplete = false;
      skippedRepos.push(repo.fullName);
      return;
    }

    const fetchRepoLangs = async (): Promise<{
      value: Record<string, number> | null;
      shouldCache: boolean;
    }> => {
      const [owner, name] = repo.fullName.split("/");
      const res = await githubFetch({
        pathOrUrl: `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(
          name
        )}/languages`,
        schema: languageMapSchema,
        bucket: "core",
        rateLimitManager,
      });

      if (!res.ok) {
        if (
          res.error.kind === "primary_rate_limit" ||
          res.error.kind === "secondary_rate_limit"
        ) {
          rateLimitComplete = false;
        }
        warnings.push(`${repo.fullName}: ${res.error.message}`);
        return { value: null, shouldCache: false };
      }

      return { value: res.data, shouldCache: true };
    };

    let langMap: Record<string, number> | null = null;
    if (options?.cache) {
      const key = buildCacheKey("languages", { repo: repo.fullName });
      const ttl = getTtlForResource("languages");
      const cached = await options.cache.getOrFetch(key, ttl, fetchRepoLangs);
      langMap = cached.value;
    } else {
      const res = await fetchRepoLangs();
      langMap = res.value;
    }

    if (!langMap) {
      skippedRepos.push(repo.fullName);
      return;
    }

    inspectedRepos.push(repo.fullName);
    for (const [lang, bytes] of Object.entries(langMap)) {
      totals.set(lang, (totals.get(lang) ?? 0) + bytes);
    }
  });

  const totalBytes = Array.from(totals.values()).reduce((a, b) => a + b, 0);
  const languages: LanguageBreakdownEntry[] = Array.from(totals.entries())
    .map(([language, bytes]) => ({
      language,
      bytes,
      percentage:
        totalBytes > 0 ? Math.round((bytes / totalBytes) * 10_000) / 100 : 0,
    }))
    .sort((a, b) => b.bytes - a.bytes);

  const hasSkipped = skippedRepos.length > 0;
  let status: DataStatus;
  if (!rateLimitComplete && inspectedRepos.length === 0) {
    status = "rate_limited";
  } else if (hasSkipped || !rateLimitComplete) {
    status = "incomplete";
  } else if (totalBytes === 0) {
    status = "zero";
  } else {
    status = "verified";
  }

  return createCollectedMetric({
    value: {
      languages,
      totalBytes,
      inspectedRepos,
      skippedRepos,
    },
    status,
    source: "GET /repos/{owner}/{repo}/languages",
    definition:
      "Current language distribution of inspected public repositories (byte counts on default branches; does not represent annual coding time).",
    inspectedCount: inspectedRepos.length,
    skippedCount: skippedRepos.length,
    paginationComplete: !hasSkipped,
    rateLimitComplete,
    limitation: hasSkipped
      ? `Inspected ${inspectedRepos.length} of ${publicRepos.length} public repositories within request budget.`
      : undefined,
    warnings: Array.from(new Set(warnings)),
  });
}
