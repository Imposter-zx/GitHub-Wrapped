# GitHub Replay — Deployment Runbook (`docs/DEPLOYMENT.md`)

## 1. Supported Deployment Platform

- **Primary Target:** Vercel (Next.js App Router, Node.js serverless runtime, `vercel.json` configured with `maxDuration: 60` for `src/app/api/replay/route.ts`).
- **Alternative:** Any single-instance Node.js `24.x` (supports `>=20.9.0`) host running `npm run build && npm run start`.

## 2. Environment Variables

| Variable | Required | Scope | Default | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `GITHUB_TOKEN` | Optional | Server-only | *(unset)* | Operator-owned **public-only** GitHub token raising Core REST to `5,000/hr` and Search to `30/min` |
| `GITHUB_API_BASE_URL` | Optional | Server-only | `https://api.github.com` | Upstream GitHub REST API base URL |
| `GITHUB_API_VERSION` | Optional | Server-only | `2026-03-10` | `X-GitHub-Api-Version` header |
| `CACHE_TTL_SECONDS` | Optional | Server-only | `3600` | Default cache TTL (`60..86400`) |
| `TRUST_PROXY_HEADERS` | Optional | Server-only | `false` | Set `"true"` **only** behind a trusted reverse proxy (e.g., Vercel) |

**Secret Configuration (Vercel):** Add `GITHUB_TOKEN` in **Project Settings → Environment Variables** (Preview & Production, Server-only). Never prefix with `NEXT_PUBLIC_`.

## 3. Build & Deployment Commands

- **Build command:** `npm run build`
- **Start command (Node.js):** `npm run start`
- **Preview deployment (Vercel CLI, no production release):** `vercel`
- **Production deployment (only after explicit approval):** `vercel --prod`

## 4. Environments

### Local Development
1. Copy `.env.example` to `.env.local` (leave `GITHUB_TOKEN=` empty or set a local public-only token).
2. Run `npm ci && npm run dev`.
3. Verify `http://localhost:3000/api/health`.

### Preview Deployment
1. Deploy a preview build (`vercel`) without assigning a production domain.
2. Set `TRUST_PROXY_HEADERS=true` and optionally a public-only `GITHUB_TOKEN` in Preview env vars.
3. Run health check and smoke tests against the preview URL.

### Production Deployment
1. Confirm all CI gates pass (`typecheck`, `lint`, `test:unit`, `test:e2e`, `build`).
2. Configure `TRUST_PROXY_HEADERS=true` and a public-only `GITHUB_TOKEN` (and a shared Redis `CacheStore` adapter if multi-instance traffic is expected).
3. Deploy via `vercel --prod` only when explicitly approved.

## 5. Health Check & Post-Deployment Smoke Tests

- **Health Check:** `GET /api/health` → `200 OK` with `status: "ok"`, `liveness: "ok"`, `readiness: "ready"`, `githubMode: "authenticated" | "unauthenticated"`, and `externalGitHubCheck: "not_checked_on_liveness"`.
- **Validation Check:** `POST /api/replay` with `{ "username": "---", "year": 2025 }` → `400 Bad Request`.
- **UI Check:** Visit `/` and `/privacy`, confirm `200 OK`, zero console errors, and `X-Frame-Options: DENY`.

## 6. Rate Limits, Cache & Storage

- Without `GITHUB_TOKEN`: `60 req/hr` Core REST, `10 req/min` Search API per egress IP.
- With public-only `GITHUB_TOKEN`: `5,000 req/hr` Core REST, `30 req/min` Search API.
- Current `InMemoryCacheStore`, `ClientThrottleGuard`, and `ConcurrencySemaphore` are per-instance. Multi-instance/serverless production scale requires implementing a shared Redis/KV `CacheStore` adapter.

## 7. Logs, Troubleshooting, Rollback & Updates

- **Structured Logs:** Server emits JSON logs (`level`, `event`, `requestId`, `timestamp`, `details`) without tokens or sensitive headers. Every `/api/replay` response includes `X-Request-Id`.
- **Rollback:** In Vercel, promote the previous known-good deployment via **Deployments → Instant Rollback**.
- **Safe Updates:** Open a PR, verify `.github/workflows/ci.yml` passes all gates, deploy to Preview, run smoke checks, then promote.
