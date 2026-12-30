export interface ParsedLinkHeader {
  next: string | null;
  last: string | null;
  prev: string | null;
  first: string | null;
}

const ALLOWED_GITHUB_API_ORIGIN = "https://api.github.com";

export function isAllowedGitHubApiUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.origin === ALLOWED_GITHUB_API_ORIGIN
    );
  } catch {
    return false;
  }
}

/**
 * Parses GitHub's RFC 8288 Link header and validates that all links
 * remain on https://api.github.com.
 */
export function parseLinkHeader(header: string | null): ParsedLinkHeader {
  const result: ParsedLinkHeader = {
    next: null,
    last: null,
    prev: null,
    first: null,
  };

  if (!header) return result;

  const parts = header.split(",");
  for (const part of parts) {
    const match = part.match(/<([^>]+)>\s*;\s*rel="([^"]+)"/);
    if (!match) continue;
    const [, url, rel] = match;
    if (!isAllowedGitHubApiUrl(url)) continue;

    if (rel === "next" || rel === "last" || rel === "prev" || rel === "first") {
      result[rel] = url;
    }
  }

  return result;
}

export interface PaginatePageResult<TItem> {
  items: TItem[];
  linkHeader: string | null;
  totalCount?: number;
  incompleteResults?: boolean;
  rateLimited?: boolean;
  error?: string;
}

export interface PaginateOptions<TItem> {
  initialUrl: string;
  maxPages: number;
  isSearchEndpoint?: boolean;
  searchMaxResults?: number;
  fetchPage: (url: string, pageIndex: number) => Promise<PaginatePageResult<TItem>>;
}

export interface PaginatedCollection<TItem> {
  items: TItem[];
  pagesFetched: number;
  paginationComplete: boolean;
  rateLimitComplete: boolean;
  searchCapReached: boolean;
  incompleteResults: boolean;
  stoppedReason:
    | "exhausted"
    | "max_pages"
    | "loop_detected"
    | "rate_limited"
    | "search_cap"
    | "error";
  warnings: string[];
}

/**
 * Reusable GitHub Link-header pagination engine with loop detection,
 * configurable max pages, early termination, and Search API 1,000-result cap awareness.
 */
export async function paginateGitHub<TItem>(
  options: PaginateOptions<TItem>
): Promise<PaginatedCollection<TItem>> {
  const {
    initialUrl,
    maxPages,
    isSearchEndpoint = false,
    searchMaxResults = 1000,
    fetchPage,
  } = options;

  const items: TItem[] = [];
  const seenUrls = new Set<string>();
  const warnings: string[] = [];

  let currentUrl: string | null = initialUrl;
  let pagesFetched = 0;
  let incompleteResults = false;
  let rateLimitComplete = true;
  let searchCapReached = false;
  let stoppedReason: PaginatedCollection<TItem>["stoppedReason"] = "exhausted";

  while (currentUrl) {
    if (seenUrls.has(currentUrl)) {
      stoppedReason = "loop_detected";
      warnings.push("Pagination stopped due to repeated Link header URL.");
      break;
    }

    if (pagesFetched >= maxPages) {
      stoppedReason = "max_pages";
      warnings.push(`Pagination stopped after reaching maxPages (${maxPages}).`);
      break;
    }

    seenUrls.add(currentUrl);
    const pageResult = await fetchPage(currentUrl, pagesFetched + 1);

    if (pageResult.rateLimited) {
      rateLimitComplete = false;
      stoppedReason = "rate_limited";
      warnings.push(
        pageResult.error ?? "Pagination stopped early due to GitHub rate limit."
      );
      break;
    }

    if (pageResult.error) {
      stoppedReason = "error";
      warnings.push(pageResult.error);
      break;
    }

    pagesFetched += 1;
    items.push(...pageResult.items);

    if (pageResult.incompleteResults) {
      incompleteResults = true;
      warnings.push("GitHub Search API reported incomplete_results=true.");
    }

    if (
      isSearchEndpoint &&
      typeof pageResult.totalCount === "number" &&
      pageResult.totalCount > searchMaxResults
    ) {
      searchCapReached = true;
    }

    const links = parseLinkHeader(pageResult.linkHeader);
    if (!links.next) {
      stoppedReason = searchCapReached ? "search_cap" : "exhausted";
      break;
    }

    currentUrl = links.next;
  }

  const paginationComplete =
    stoppedReason === "exhausted" && !searchCapReached && !incompleteResults;

  return {
    items,
    pagesFetched,
    paginationComplete,
    rateLimitComplete,
    searchCapReached,
    incompleteResults,
    stoppedReason,
    warnings,
  };
}
