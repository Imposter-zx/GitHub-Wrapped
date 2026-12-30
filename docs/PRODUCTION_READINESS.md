# GitHub Replay — Production Readiness Guide

## 1. Architecture Summary

- **Frontend:** Next.js App Router (`src/app/page.tsx` with `<Suspense>` + `connection()`), React 19, Tailwind CSS, Motion, Recharts, and Lucide React. `StoryPlayer` is dynamically imported (`next/dynamic`) so chart libraries are not loaded until a user generates a report.
- **Backend API:** `POST /api/replay` validates inputs via Zod (`replayRequestSchema`), enforces request size limits (`2048` bytes), applies client/target throttling and bounded concurrency, and returns `AnnualReplayReport` (`annualReplayReportSchema`).
- **Collection Engine (`src/lib/github/`):** Public-only GitHub REST API (`2026-03-10`) with `RateLimitManager`, `Link`-header pagination, recursive Search date slicing, and `CollectedMetric<T>` completeness tracking.
- **Analytics Engine (`src/lib/analytics/`):** Pure TypeScript transformers with deterministic UTC boundaries, SHA deduplication, cohort-safe PR/issue separation, and full methodology registry ([METRICS.md](../METRICS.md)).

## 2. GitHub API Authentication & Rate-Limit Strategy

- **Core REST (`users`, `orgs`, `repos`, `languages`, `stargazers/history`):**
  - Unauthenticated: **60 requests/hour per IP**.
  - With server-side operator `GITHUB_TOKEN`: **5,000 requests/hour**.
- **Search API (`GET /search/commits`, `GET /search/issues`):**
  - Unauthenticated: **10 requests/minute per IP**.
  - With server-side operator `GITHUB_TOKEN`: **30 requests/minute** (separate `search` rate-limit bucket).
- **Public-Only Guarantee with Operator `GITHUB_TOKEN`:**
  - `GET /search/issues` queries explicitly include `is:public` (`author:{username} is:pr is:public ...` and `author:{username} is:issue is:public ...`).
  - `GET /search/commits` filters every returned item with `isStrictlyPublicRepo()` (`private === false`, `disabled !== true`).
  - **Operator Requirement:** `GITHUB_TOKEN` MUST be a **public-only** token (no `repo` / private repository scopes) so `total_count` and Search pagination never reflect private repositories.
- **Error Handling:** `401 Unauthorized` is classified as `authentication_error` (non-retryable, safe message, token never logged or exposed). `403` distinguishes `permission_denied`, `primary_rate_limit`, `secondary_rate_limit`, and `abuse_detection`.

## 3. Cache & Request-Coalescing Findings

- **Isolation:** Cache keys include resource type, normalized username, repository, and year (`ghr:v1:dataset:username=...&year=...`), preventing cross-user data leakage.
- **Coalescing:** `ReplayCacheCoordinator.getOrFetch()` deduplicates concurrent in-flight requests for the same key.
- **Failure Safety:** Datasets with `rate_limited` metrics or `unavailable` core collectors (`profile`, `repositories`, `commits`, `issuesAndPRs`) are **never** cached (`shouldCache: false`).
- **TTL:** `86400s` (24h) for finalized historical years; `1800s` (30m) for current year-to-date.

## 4. Single-Instance vs. Multi-Instance Deployment

- **Single-Instance:** `InMemoryCacheStore`, `ClientThrottleGuard`, and `ConcurrencySemaphore` work out of the box.
- **Multi-Instance / Serverless:** In-memory state is **not shared** across instances. Before scaling horizontally, implement a shared `CacheStore` adapter (e.g., Redis / Upstash / Vercel KV) and distributed rate-limiting, and set `TRUST_PROXY_HEADERS=true` only behind a trusted reverse proxy.

## 5. Environment Variables

See `.env.example` (placeholder values only; never commit real secrets):

- `GITHUB_TOKEN` *(optional, server-only, public-only scope)*: Operator-owned token for higher Core (`5,000/hr`) and Search (`30/min`) limits. Never exposed to client JS, logs, or `/api/health`.
- `GITHUB_API_BASE_URL` *(default: `https://api.github.com`)*
- `GITHUB_API_VERSION` *(default: `2026-03-10`)*
- `CACHE_TTL_SECONDS` *(default: `3600`)*
- `TRUST_PROXY_HEADERS` *(optional, set `"true"` only behind a trusted reverse proxy)*.

## 6. Security & Verification Summary

- **SSRF / XSS:** Upstream URLs restricted to `https://api.github.com`; rendered external URLs/avatars validated with `safeHttpsUrl()` (`https://` only).
- **Dependencies:** `npm audit` reported `0` vulnerabilities.
- **Live Integration & Browser QA:** `octocat` (2025) passed end-to-end against live GitHub REST API; subsequent unauthenticated live checks hit the 60/hr Core and 10/min Search IP caps and returned valid partial/rate-limited reports without substituting `0`. Mocked Playwright E2E tests verified all 6 stories, keyboard navigation, 429 error states, loading state, Methodology drawer, Replay, and 6 responsive viewports (`375×812` to `1920×1080`).
