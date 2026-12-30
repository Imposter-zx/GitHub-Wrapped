# GitHub Replay — Metric Definitions & Methodology (`METRICS.md`)

All metrics in **GitHub Replay** are computed from publicly accessible GitHub REST API responses only. Every metric carries an explicit completeness state (`verified`, `zero`, `incomplete`, `unavailable`, `rate_limited`, or `pending`), source endpoint, UTC period, and known limitations.

## Timezone & Period Convention

- **Timezone:** `UTC`
- **Historical year:** `[YYYY-01-01T00:00:00.000Z, (YYYY+1)-01-01T00:00:00.000Z)` (`scope: "full_year"`)
- **Current year:** `[YYYY-01-01T00:00:00.000Z, collectedAt]` (`scope: "year_to_date"`)

---

## Metric Registry

### 1. `profile_snapshot` — Current Profile Snapshot
- **Definition:** Current public followers, following, public repository count, and public organization memberships.
- **Source:** `GET /users/{username}`, `GET /users/{username}/orgs`
- **Limitations:** Snapshot at collection time only; does not reflect historical follower growth or historical repository counts.

### 2. `indexed_authored_commits` — Publicly Indexed Authored Commits
- **Definition:** Publicly indexed commits authored by the target username within the UTC period, using `author_date` (not `committer_date`) and deduplicated by commit SHA.
- **Source:** `GET /search/commits` (unauthenticated)
- **Limitations:** Indexes commits on repository default branches only; subject to Search API 1,000-result cap per query and 10 req/min unauthenticated rate limit.

### 3. `observed_commit_streak` — Observed Public Commit Streak
- **Definition:** Longest consecutive run of UTC calendar days with at least one publicly indexed authored commit.
- **Source:** Derived from `indexed_authored_commits`
- **Limitations:** Not GitHub's official Contribution Calendar. If commit collection is `incomplete`, the streak is flagged `isLowerBound: true`.

### 4. `pull_requests` — Public Pull Requests (Created & Merged)
- **Definition:** Public PRs opened during the year (`created:`) and public PRs merged during the year (`merged:`), tracked separately and deduplicated by `repo#number`.
- **Source:** `GET /search/issues` (unauthenticated)
- **Limitations:** PRs opened in one year and merged in another are counted in their respective years. Cohort merge rate is only computed within the `prsCreated` cohort.

### 5. `issues_created` — Public Issues Created
- **Definition:** Public GitHub Issues (strictly excluding Pull Requests) authored in the selected UTC period.
- **Source:** `GET /search/issues` (unauthenticated)
- **Limitations:** Subject to Search API 1,000-result cap and rate limits.

### 6. `owned_vs_external_repos` — Owned vs. External Public Repositories
- **Definition:** Public repositories (`private === false`) separated into owner-owned and external member/collaborator repositories.
- **Source:** `GET /users/{username}/repos?type=all`
- **Limitations:** External repository stars and forks belong to those repositories, never to the profile owner.

### 7. `repo_languages` — Current language distribution of inspected public repositories.
- **Definition:** Byte-weighted distribution of programming languages across inspected public repositories.
- **Source:** `GET /repos/{owner}/{repo}/languages`
- **Limitations:** Current default-branch byte snapshot only; does not represent annual coding hours or lines written in the selected year. Marked `incomplete` if repository budget skips any eligible repos.

### 8. `owned_star_impact` — Stars added to inspected owned public repositories.
- **Definition:** Weekly/daily star additions during the selected year across eligible public, owned, **non-fork** repositories.
- **Source:** `GET /repos/{owner}/{repo}/stargazers/history`
- **Limitations:** Excludes forks. GitHub week/day boundaries may not align strictly with UTC around Jan 1 / Dec 31 (`hasBoundaryUncertainty`). Falls back to `stargazers_count` snapshot if history is unavailable, without substituting it for yearly stars gained.
