# GitHub Replay

Username-based public GitHub annual recap with strict data accuracy and provenance.

## Phase 1 Foundation

- **Framework:** Next.js App Router + TypeScript + Tailwind CSS
- **Validation:** Zod (`src/lib/env.ts`)
- **Health Check:** `GET /api/health`
- **Cache Abstraction:** `CacheStore` (`src/lib/cache/types.ts`) with local `InMemoryCacheStore` (`src/lib/cache/memory-cache.ts`)
- **Testing:** Vitest (unit) + Playwright (E2E)
- **Live API Probes:** `scripts/probe-github-api.ts`

## Environment Variables

Copy `.env.example` to `.env.local` if you want to customize settings.

- `GITHUB_TOKEN` *(optional, server-only)*: Operator-owned token to raise GitHub API rate limits. The app works unauthenticated without it and never asks visitors for tokens.
- `GITHUB_API_BASE_URL`: Defaults to `https://api.github.com`.
- `GITHUB_API_VERSION`: Defaults to `2026-03-10`.
- `CACHE_TTL_SECONDS`: Defaults to `3600`.

## Scripts

```bash
npm run dev          # Start Next.js dev server
npm run build        # Production build
npm run lint         # ESLint
npm run typecheck    # TypeScript check (tsc --noEmit)
npm run test:unit    # Run Vitest unit tests
npm run test:e2e     # Run Playwright E2E tests
npm run probe:github # Run live unauthenticated GitHub REST API probes
npm run test:live    # Run live integration check across real GitHub profiles
```

See [METRICS.md](./METRICS.md) for metric definitions and [docs/PRODUCTION_READINESS.md](./docs/PRODUCTION_READINESS.md) for deployment & rate-limit guidance.
