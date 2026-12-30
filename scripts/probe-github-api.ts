/**
 * Phase 1 Live Unauthenticated GitHub REST API Probe
 *
 * Executes actual unauthenticated HTTP requests (no Authorization header)
 * against api.github.com using API version 2026-03-10 and Accept: application/vnd.github+json.
 *
 * Probes:
 * A. Public user profile retrieval
 * B. Public repository listing (with pagination check)
 * C. Search Commits
 * D. Search Issues & Pull Requests
 * E. Repository language retrieval
 * F. Repository star history (plus pagination & error behavior)
 */

const BASE_URL = "https://api.github.com";
const API_VERSION = "2026-03-10";
const TEST_USER = "octocat";
const TEST_REPO = "octocat/Hello-World";
const STAR_TEST_REPO = "vercel/next.js";

const HEADERS: Record<string, string> = {
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": API_VERSION,
  "User-Agent": "GitHub-Replay-Phase1-Probe/0.1",
};

interface ProbeResult {
  probe: string;
  url: string;
  status: number;
  ok: boolean;
  rateLimit: {
    resource: string | null;
    limit: string | null;
    remaining: string | null;
    resetIso: string | null;
  };
  linkHeader: string | null;
  structureSummary: unknown;
}

async function runProbe(probe: string, url: string): Promise<ProbeResult> {
  const res = await fetch(url, { headers: HEADERS });
  const resetRaw = res.headers.get("x-ratelimit-reset");
  const resetIso = resetRaw
    ? new Date(Number(resetRaw) * 1000).toISOString()
    : null;

  let body: unknown = null;
  const contentType = res.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    body = await res.json();
  } else {
    body = await res.text();
  }

  let structureSummary: unknown;
  if (!res.ok) {
    structureSummary = body;
  } else if (Array.isArray(body)) {
    const first = body[0];
    structureSummary = {
      type: "array",
      length: body.length,
      firstItemKeys:
        first && typeof first === "object" ? Object.keys(first) : typeof first,
      firstItemSample: first,
    };
  } else if (body && typeof body === "object") {
    const record = body as Record<string, unknown>;
    structureSummary = {
      type: "object",
      keys: Object.keys(record),
      sample:
        "items" in record && Array.isArray(record.items)
          ? {
              total_count: record.total_count,
              incomplete_results: record.incomplete_results,
              itemsReturned: record.items.length,
              firstItemKeys:
                record.items[0] && typeof record.items[0] === "object"
                  ? Object.keys(record.items[0] as object)
                  : null,
            }
          : record,
    };
  } else {
    structureSummary = body;
  }

  return {
    probe,
    url,
    status: res.status,
    ok: res.ok,
    rateLimit: {
      resource: res.headers.get("x-ratelimit-resource"),
      limit: res.headers.get("x-ratelimit-limit"),
      remaining: res.headers.get("x-ratelimit-remaining"),
      resetIso,
    },
    linkHeader: res.headers.get("link"),
    structureSummary,
  };
}

async function main() {
  const probes: Array<[string, string]> = [
    ["A. Public user profile", `${BASE_URL}/users/${TEST_USER}`],
    [
      "B. Public repositories (per_page=5&page=1)",
      `${BASE_URL}/users/${TEST_USER}/repos?type=owner&sort=updated&per_page=5&page=1`,
    ],
    [
      "C. Search Commits (author + author-date)",
      `${BASE_URL}/search/commits?q=${encodeURIComponent(
        `author:torvalds author-date:2025-01-01..2025-12-31`
      )}&per_page=3&page=1`,
    ],
    [
      "D. Search Issues & PRs (author + is:pr + created)",
      `${BASE_URL}/search/issues?q=${encodeURIComponent(
        `author:gaearon is:pr created:2025-01-01..2025-12-31`
      )}&per_page=3&page=1`,
    ],
    [
      "E. Repository languages",
      `${BASE_URL}/repos/${TEST_REPO}/languages`,
    ],
    [
      "F1. Repository star history (vercel/next.js, per_page=5&page=1)",
      `${BASE_URL}/repos/${STAR_TEST_REPO}/stargazers/history?per_page=5&page=1`,
    ],
    [
      "F2. Repository star history (page=2 pagination check)",
      `${BASE_URL}/repos/${STAR_TEST_REPO}/stargazers/history?per_page=5&page=2`,
    ],
    [
      "G. Error behavior (non-existent user 404)",
      `${BASE_URL}/users/this-user-definitely-does-not-exist-99999999`,
    ],
  ];

  const results: ProbeResult[] = [];
  for (const [name, url] of probes) {
    const result = await runProbe(name, url);
    results.push(result);
  }

  console.log(JSON.stringify(results, null, 2));
}

main().catch((err) => {
  console.error("Probe execution failed:", err);
  process.exit(1);
});
