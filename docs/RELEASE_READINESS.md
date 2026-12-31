# GitHub Replay — Release Readiness Report (`docs/RELEASE_READINESS.md`)

| Area | Status | Notes / Reason |
| :--- | :--- | :--- |
| **A. Architecture Readiness** | **PASS** | Next.js App Router, pure analytics layer, Zod boundaries, default Node.js runtime + `vercel.json` `maxDuration: 60` on `POST /api/replay`. |
| **B. Deployment Platform & Compatibility** | **PASS** | Vercel-ready (`vercel.json`) and compatible with Node.js `>=20.9` (`next start`). |
| **C. Environment & Secret Management** | **PASS** | `GITHUB_TOKEN` is server-only, never `NEXT_PUBLIC_`, never logged or returned by `/api/health`; `.env.example` has placeholders only. |
| **D. GitHub API Authentication** | **WARNING** | App works unauthenticated (`60/hr` Core, `10/min` Search) and supports public-only `GITHUB_TOKEN` (`5,000/hr` Core, `30/min` Search). No `GITHUB_TOKEN` is configured in the local test environment. |
| **E. Cache & Distributed Rate Limiting** | **WARNING** | Single-instance `InMemoryCacheStore`, request coalescing, and `ClientThrottleGuard` are verified. Multi-instance serverless deployments require a shared Redis/KV adapter for global cache/throttling. |
| **F. Security Assessment** | **PASS** | SSRF allowlist (`https://api.github.com`), `safeHttpsUrl()`, `TRUST_PROXY_HEADERS` guard, 2048B body cap, security headers (`nosniff`, `DENY`, `Referrer-Policy`, `Permissions-Policy`), safe 500 handler, `0` npm vulnerabilities. |
| **G. Observability** | **PASS** | Structured JSON logs (`logServerEvent`), `X-Request-Id` correlation header, `/api/health` distinguishing liveness/readiness from external GitHub checks. |
| **H. CI/CD** | **PASS** | `.github/workflows/ci.yml` runs `npm ci`, `typecheck`, `lint`, `test:unit`, `playwright install`, `test:e2e`, and `build` without needing a live `GITHUB_TOKEN`. |
| **I. SEO & Metadata** | **PASS** | Title, description, Open Graph, Twitter metadata, `robots.ts`, and `sitemap.ts` configured without inventing a production domain. |
| **J. Privacy & Transparency** | **WARNING** | `/privacy` page accurately documents public-only collection, caching TTLs, and no tracking; formal legal review has not been performed. |
| **K. Performance** | **PASS** | `StoryPlayer` + `recharts` dynamically imported via `next/dynamic`; `next build` succeeds cleanly. |
| **L. Automated Test Results** | **PASS** | `typecheck`, `lint`, `test:unit`, `test:e2e`, `build`, and `npm audit` all pass with exit code `0`. Note: `eslint-config-next@16.5.3` bundles `eslint-plugin-import`, `eslint-plugin-jsx-a11y`, and `eslint-plugin-react` with peer ranges up to `eslint@^9`, which emits `ERESOLVE` peer warnings during `npm install` against `eslint@10.17.0` (`eslint-config-next` itself declares `>=9.0.0` and `eslint@9.39.5` is EOL/deprecated). |
| **M. Production-Browser QA** | **PASS (Mocked) / NOT TESTED (Live)** | Verified against `next start` + Playwright with deterministic fixtures; live-API browser QA is blocked in this environment by absence of `GITHUB_TOKEN`. |
| **N. Outstanding Blockers** | **WARNING** | Configure an operator public-only `GITHUB_TOKEN` (and shared Redis/KV cache for multi-instance production) before public launch. |
