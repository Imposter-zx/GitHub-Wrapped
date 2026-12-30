import { getServerEnv } from "./env";

export const APP_CONFIG = {
  name: "GitHub Replay",
  description:
    "Username-based public GitHub annual recap with strict data provenance.",
  github: {
    userAgent: "GitHub-Replay-App/0.1",
    acceptHeader: "application/vnd.github+json",
    minYear: 2008, // GitHub launched in 2008
    maxPerPage: 100,
    searchMaxResultsPerQuery: 1000,
    unauthenticatedPrimaryLimitPerHour: 60,
    unauthenticatedSearchLimitPerMinute: 10,
  },
  cache: {
    defaultTtlSeconds: 3600,
    maxEntriesLocalMemory: 500,
  },
} as const;

/**
 * Builds standard GitHub REST API request headers on the server.
 * Includes Authorization only when an operator-configured GITHUB_TOKEN is present.
 */
export function buildGitHubHeaders(options?: {
  includeAuth?: boolean;
}): Record<string, string> {
  const env = getServerEnv();
  const headers: Record<string, string> = {
    Accept: APP_CONFIG.github.acceptHeader,
    "X-GitHub-Api-Version": env.GITHUB_API_VERSION,
    "User-Agent": APP_CONFIG.github.userAgent,
  };

  const shouldAuth = options?.includeAuth ?? true;
  if (shouldAuth && env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${env.GITHUB_TOKEN}`;
  }

  return headers;
}
