import { z } from "zod";
import { githubFetch } from "./client";
import { createCollectedMetric, type CollectedMetric } from "./completeness";
import {
  githubOrgSchema,
  githubUserSchema,
  normalizeUser,
  type NormalizedUser,
} from "./normalizers/records";
import type { RateLimitManager } from "./rate-limit-manager";

export interface PublicOrg {
  login: string;
  id: number;
  avatarUrl: string;
  description: string | null;
}

export interface PublicProfileData {
  user: NormalizedUser | null;
  orgs: PublicOrg[];
  notFound: boolean;
}

export async function collectPublicProfile(
  username: string,
  rateLimitManager?: RateLimitManager
): Promise<CollectedMetric<PublicProfileData>> {
  const encodedUser = encodeURIComponent(username);
  const userRes = await githubFetch({
    pathOrUrl: `/users/${encodedUser}`,
    schema: githubUserSchema,
    bucket: "core",
    rateLimitManager,
  });

  if (!userRes.ok) {
    if (userRes.error.kind === "not_found") {
      return createCollectedMetric({
        value: { user: null, orgs: [], notFound: true },
        status: "unavailable",
        source: "GET /users/{username}",
        definition: "Current public GitHub user profile snapshot.",
        rateLimitComplete: true,
        limitation: `GitHub user "${username}" was not found (404).`,
      });
    }

    const isRateLimited =
      userRes.error.kind === "primary_rate_limit" ||
      userRes.error.kind === "secondary_rate_limit";

    return createCollectedMetric({
      value: { user: null, orgs: [], notFound: false },
      status: isRateLimited ? "rate_limited" : "unavailable",
      source: "GET /users/{username}",
      definition: "Current public GitHub user profile snapshot.",
      rateLimitComplete: !isRateLimited,
      limitation: userRes.error.message,
    });
  }

  const orgsRes = await githubFetch({
    pathOrUrl: `/users/${encodedUser}/orgs?per_page=100`,
    schema: z.array(githubOrgSchema),
    bucket: "core",
    rateLimitManager,
  });

  const warnings: string[] = [];
  let orgs: PublicOrg[] = [];
  let rateLimitComplete = true;

  if (orgsRes.ok) {
    orgs = orgsRes.data.map((o) => ({
      login: o.login,
      id: o.id,
      avatarUrl: o.avatar_url,
      description: o.description ?? null,
    }));
  } else {
    rateLimitComplete =
      orgsRes.error.kind !== "primary_rate_limit" &&
      orgsRes.error.kind !== "secondary_rate_limit";
    warnings.push(`Public orgs lookup incomplete: ${orgsRes.error.message}`);
  }

  return createCollectedMetric({
    value: {
      user: normalizeUser(userRes.data),
      orgs,
      notFound: false,
    },
    status: rateLimitComplete ? "verified" : "incomplete",
    source: "GET /users/{username}, GET /users/{username}/orgs",
    definition:
      "Current public GitHub user profile and public organization memberships snapshot.",
    inspectedCount: 1 + orgs.length,
    rateLimitComplete,
    warnings,
  });
}
