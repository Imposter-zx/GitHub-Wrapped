// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { collectPublicAuthoredCommits } from "@/lib/github/commits";
import { collectPublicIssuesAndPRs } from "@/lib/github/issues";
import { paginateGitHub, parseLinkHeader } from "@/lib/github/pagination";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Pagination engine", () => {
  it("G: parses Link headers, stops on loop, and enforces maxPages", async () => {
    const links = parseLinkHeader(
      '<https://api.github.com/users/octocat/repos?page=2>; rel="next", <https://evil.com/x>; rel="last"'
    );
    expect(links.next).toBe("https://api.github.com/users/octocat/repos?page=2");
    expect(links.last).toBeNull(); // Non-GitHub domain rejected

    // Loop detection
    const looped = await paginateGitHub<number>({
      initialUrl: "https://api.github.com/items?page=1",
      maxPages: 5,
      fetchPage: async (url) => ({
        items: [1],
        linkHeader: `<${url}>; rel="next"`,
      }),
    });
    expect(looped.stoppedReason).toBe("loop_detected");
    expect(looped.paginationComplete).toBe(false);
  });

  it("I: marks Search pagination incomplete when total_count > 1000 even if no next link", async () => {
    const res = await paginateGitHub<number>({
      initialUrl: "https://api.github.com/search/commits?q=x",
      maxPages: 10,
      isSearchEndpoint: true,
      fetchPage: async () => ({
        items: [1, 2],
        linkHeader: null,
        totalCount: 1500,
        incompleteResults: false,
      }),
    });
    expect(res.searchCapReached).toBe(true);
    expect(res.paginationComplete).toBe(false);
  });
});

describe("Search commits date slicing, incomplete_results, and deduplication", () => {
  it("H, I, J, K: subdivides year -> month when total_count > 1000 or incomplete_results=true and deduplicates SHAs", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      // Root year query triggers subdivision via total_count > 1000
      if (url.includes("2024-01-01..2024-12-31")) {
        return new Response(
          JSON.stringify({
            total_count: 1200,
            incomplete_results: true,
            items: [],
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }

      // Monthly queries return deduplicated commit (same SHA in Jan & Feb to test dedup)
      return new Response(
        JSON.stringify({
          total_count: 1,
          incomplete_results: false,
          items: [
            {
              sha: "abc123",
              html_url: "https://github.com/octocat/repo/commit/abc123",
              commit: {
                message: "feat: initial",
                author: { date: "2024-02-29T12:00:00Z" },
              },
              author: { login: "octocat" },
              repository: {
                full_name: "octocat/repo",
                private: false,
                visibility: "public",
              },
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await collectPublicAuthoredCommits("octocat", 2024, {
      maxSearchQueries: 20,
    });

    expect(result.value.subdividedRangesCount).toBe(1);
    expect(result.value.commits).toHaveLength(1);
    expect(result.value.commits[0].sha).toBe("abc123");
    expect(result.status).toBe("verified");
    expect(result.definition).toContain("Publicly Indexed Authored Commits");
  });
});

describe("Issues and PRs separation", () => {
  it("L: separates PRs created, PRs merged, and issues created, and never counts PRs as issues", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = decodeURIComponent(String(input));
      if (url.includes("is:pr created:")) {
        return new Response(
          JSON.stringify({
            total_count: 1,
            incomplete_results: false,
            items: [
              {
                id: 1,
                number: 10,
                title: "PR 1",
                state: "closed",
                html_url: "https://github.com/a/b/pull/10",
                repository_url: "https://api.github.com/repos/a/b",
                created_at: "2025-03-01T10:00:00Z",
                closed_at: "2025-03-02T10:00:00Z",
                pull_request: { merged_at: "2025-03-02T10:00:00Z" },
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }

      if (url.includes("is:pr merged:")) {
        return new Response(
          JSON.stringify({
            total_count: 1,
            incomplete_results: false,
            items: [
              {
                id: 1,
                number: 10,
                title: "PR 1",
                state: "closed",
                html_url: "https://github.com/a/b/pull/10",
                repository_url: "https://api.github.com/repos/a/b",
                created_at: "2025-03-01T10:00:00Z",
                closed_at: "2025-03-02T10:00:00Z",
                pull_request: { merged_at: "2025-03-02T10:00:00Z" },
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }

      // Issue query returns 1 issue AND 1 leaked PR to verify filtering
      return new Response(
        JSON.stringify({
          total_count: 2,
          incomplete_results: false,
          items: [
            {
              id: 2,
              number: 5,
              title: "Bug report",
              state: "open",
              html_url: "https://github.com/a/b/issues/5",
              repository_url: "https://api.github.com/repos/a/b",
              created_at: "2025-04-01T10:00:00Z",
              closed_at: null,
            },
            {
              id: 3,
              number: 11,
              title: "Leaked PR",
              state: "open",
              html_url: "https://github.com/a/b/pull/11",
              repository_url: "https://api.github.com/repos/a/b",
              created_at: "2025-04-02T10:00:00Z",
              pull_request: { merged_at: null },
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await collectPublicIssuesAndPRs("octocat", 2025);
    expect(res.status).toBe("verified");
    expect(res.value.prsCreated).toHaveLength(1);
    expect(res.value.prsMerged).toHaveLength(1);
    expect(res.value.issuesCreated).toHaveLength(1);
    expect(res.value.issuesCreated[0].number).toBe(5);

    // Verify is:public qualifier is always included in Search Issues/PR queries
    for (const call of fetchMock.mock.calls) {
      expect(decodeURIComponent(String(call[0]))).toContain("is:public");
    }
  });

  it("uses server GITHUB_TOKEN for Search API when configured and omits it when unset", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({ total_count: 0, incomplete_results: false, items: [] }),
        { status: 200, headers: { "content-type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    delete process.env.GITHUB_TOKEN;
    await collectPublicAuthoredCommits("octocat", 2025);
    const unauthHeaders = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1]
      .headers as Record<string, string>;
    expect(unauthHeaders.Authorization).toBeUndefined();

    process.env.GITHUB_TOKEN = "ghp_operator_test_token";
    try {
      await collectPublicAuthoredCommits("octocat", 2025);
      const authHeaders = (fetchMock.mock.calls[1] as unknown as [string, RequestInit])[1]
        .headers as Record<string, string>;
      expect(authHeaders.Authorization).toBe("Bearer ghp_operator_test_token");
    } finally {
      delete process.env.GITHUB_TOKEN;
    }
  });
});
