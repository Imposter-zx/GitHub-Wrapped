import { z } from "zod";
import { toUtcIsoTimestamp } from "./dates";

export const githubUserSchema = z.object({
  login: z.string(),
  id: z.number(),
  avatar_url: z.string(),
  html_url: z.string(),
  name: z.string().nullable().optional(),
  bio: z.string().nullable().optional(),
  company: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  blog: z.string().nullable().optional(),
  public_repos: z.number().int().nonnegative(),
  public_gists: z.number().int().nonnegative(),
  followers: z.number().int().nonnegative(),
  following: z.number().int().nonnegative(),
  created_at: z.string(),
  updated_at: z.string().optional(),
});

export const githubOrgSchema = z.object({
  login: z.string(),
  id: z.number(),
  avatar_url: z.string(),
  description: z.string().nullable().optional(),
});

export const githubRepoSchema = z.object({
  id: z.number(),
  name: z.string(),
  full_name: z.string(),
  description: z.string().nullable().optional(),
  html_url: z.string(),
  private: z.boolean().optional(),
  visibility: z.string().optional(),
  fork: z.boolean(),
  archived: z.boolean().optional().default(false),
  disabled: z.boolean().optional().default(false),
  created_at: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
  pushed_at: z.string().nullable().optional(),
  language: z.string().nullable().optional(),
  default_branch: z.string().optional().default("main"),
  stargazers_count: z.number().int().nonnegative().optional().default(0),
  forks_count: z.number().int().nonnegative().optional().default(0),
  open_issues_count: z.number().int().nonnegative().optional().default(0),
  owner: z.object({
    login: z.string(),
    id: z.number().optional(),
  }),
});

export type RawGitHubRepo = z.infer<typeof githubRepoSchema>;

export interface NormalizedUser {
  id: number;
  login: string;
  name: string | null;
  avatarUrl: string;
  htmlUrl: string;
  bio: string | null;
  company: string | null;
  location: string | null;
  blog: string | null;
  publicRepos: number;
  publicGists: number;
  followers: number;
  following: number;
  createdAt: string;
}

export interface NormalizedRepo {
  id: number;
  name: string;
  fullName: string;
  ownerLogin: string;
  description: string | null;
  htmlUrl: string;
  createdAt: string | null;
  updatedAt: string | null;
  pushedAt: string | null;
  primaryLanguage: string | null;
  isFork: boolean;
  isArchived: boolean;
  defaultBranch: string;
  stargazersCount: number;
  forksCount: number;
  openIssuesCount: number;
  visibility: "public";
}

export interface NormalizedCommit {
  sha: string;
  authorLogin: string | null;
  authorDate: string;
  message: string;
  repositoryFullName: string;
  repositoryVisibility: "public";
  htmlUrl: string;
}

export interface NormalizedIssueOrPR {
  id: number;
  number: number;
  kind: "pr" | "issue";
  title: string;
  state: string;
  repositoryFullName: string;
  htmlUrl: string;
  createdAt: string;
  closedAt: string | null;
  mergedAt: string | null;
  isDraft: boolean;
}

/**
 * Strictly validates that a repository record is publicly visible.
 * Excludes private, disabled, or ambiguous visibility repositories.
 */
export function isStrictlyPublicRepo(repo: {
  private?: boolean;
  visibility?: string;
  disabled?: boolean;
}): boolean {
  if (repo.disabled === true) return false;
  if (repo.private !== false) return false;
  if (repo.visibility !== undefined && repo.visibility !== "public") {
    return false;
  }
  return true;
}

export function normalizeUser(raw: z.infer<typeof githubUserSchema>): NormalizedUser {
  return {
    id: raw.id,
    login: raw.login,
    name: raw.name ?? null,
    avatarUrl: raw.avatar_url,
    htmlUrl: raw.html_url,
    bio: raw.bio ?? null,
    company: raw.company ?? null,
    location: raw.location ?? null,
    blog: raw.blog && raw.blog.length > 0 ? raw.blog : null,
    publicRepos: raw.public_repos,
    publicGists: raw.public_gists,
    followers: raw.followers,
    following: raw.following,
    createdAt: toUtcIsoTimestamp(raw.created_at) ?? raw.created_at,
  };
}

export function normalizeRepo(raw: RawGitHubRepo): NormalizedRepo | null {
  if (!isStrictlyPublicRepo(raw)) return null;

  return {
    id: raw.id,
    name: raw.name,
    fullName: raw.full_name,
    ownerLogin: raw.owner.login,
    description: raw.description ?? null,
    htmlUrl: raw.html_url,
    createdAt: toUtcIsoTimestamp(raw.created_at),
    updatedAt: toUtcIsoTimestamp(raw.updated_at),
    pushedAt: toUtcIsoTimestamp(raw.pushed_at),
    primaryLanguage: raw.language ?? null,
    isFork: raw.fork,
    isArchived: raw.archived,
    defaultBranch: raw.default_branch,
    stargazersCount: raw.stargazers_count,
    forksCount: raw.forks_count,
    openIssuesCount: raw.open_issues_count,
    visibility: "public",
  };
}

export function extractRepoFullNameFromUrl(repositoryUrl: string): string {
  const marker = "/repos/";
  const idx = repositoryUrl.indexOf(marker);
  if (idx === -1) return repositoryUrl;
  return repositoryUrl.slice(idx + marker.length);
}
