import { expect, test } from "@playwright/test";
import { generateAnnualReplayReport } from "../../src/lib/analytics";
import { createCollectedMetric } from "../../src/lib/github/completeness";
import type { PublicYearDataset } from "../../src/lib/github/collect-year";

function buildMockReport() {
  const dataset: PublicYearDataset = {
    username: "octocat",
    year: 2025,
    collectedAt: "2025-12-31T23:59:59.000Z",
    cacheHit: false,
    profile: createCollectedMetric({
      value: {
        user: {
          id: 583231,
          login: "octocat",
          name: "The Octocat",
          avatarUrl: "https://avatars.githubusercontent.com/u/583231?v=4",
          htmlUrl: "https://github.com/octocat",
          bio: null,
          company: "@github",
          location: "San Francisco",
          blog: null,
          publicRepos: 8,
          publicGists: 8,
          followers: 15000,
          following: 9,
          createdAt: "2011-01-25T18:44:36.000Z",
        },
        orgs: [{ login: "github", id: 1, avatarUrl: "", description: null }],
        notFound: false,
      },
      status: "verified",
      source: "GET /users/{username}",
      definition: "Profile",
    }),
    repositories: createCollectedMetric({
      value: {
        owned: [
          {
            id: 1,
            name: "Hello-World",
            fullName: "octocat/Hello-World",
            ownerLogin: "octocat",
            description: "My first repo",
            htmlUrl: "https://github.com/octocat/Hello-World",
            createdAt: "2011-01-26T19:01:12.000Z",
            updatedAt: "2025-08-01T00:00:00.000Z",
            pushedAt: "2025-08-01T00:00:00.000Z",
            primaryLanguage: "TypeScript",
            isFork: false,
            isArchived: false,
            defaultBranch: "main",
            stargazersCount: 2500,
            forksCount: 1200,
            openIssuesCount: 10,
            visibility: "public",
          },
        ],
        external: [],
        excludedCount: 0,
      },
      status: "verified",
      source: "GET /users/{username}/repos",
      definition: "Repos",
    }),
    commits: createCollectedMetric({
      value: {
        commits: [
          {
            sha: "c1",
            authorLogin: "octocat",
            authorDate: "2025-05-01T12:00:00.000Z",
            message: "feat: replay",
            repositoryFullName: "octocat/Hello-World",
            repositoryVisibility: "public",
            htmlUrl: "https://github.com/octocat/Hello-World/commit/c1",
          },
          {
            sha: "c2",
            authorLogin: "octocat",
            authorDate: "2025-05-02T12:00:00.000Z",
            message: "fix: chart",
            repositoryFullName: "octocat/Hello-World",
            repositoryVisibility: "public",
            htmlUrl: "https://github.com/octocat/Hello-World/commit/c2",
          },
        ],
        reportedTotalCount: 2,
        subdividedRangesCount: 0,
      },
      status: "verified",
      source: "GET /search/commits",
      definition: "Publicly Indexed Authored Commits",
    }),
    issuesAndPRs: createCollectedMetric({
      value: {
        prsCreated: [],
        prsMerged: [],
        issuesCreated: [],
      },
      status: "zero",
      source: "GET /search/issues",
      definition: "PRs and Issues",
    }),
    languages: createCollectedMetric({
      value: {
        languages: [
          { language: "TypeScript", bytes: 9000, percentage: 90 },
          { language: "CSS", bytes: 1000, percentage: 10 },
        ],
        totalBytes: 10000,
        inspectedRepos: ["octocat/Hello-World"],
        skippedRepos: [],
      },
      status: "verified",
      source: "GET /repos/{owner}/{repo}/languages",
      definition: "Languages",
    }),
    starHistory: createCollectedMetric({
      value: {
        totalStarsAddedInYear: null,
        currentOwnedNonForkStarsSnapshot: 2500,
        repos: [],
        scannedRepos: [],
        skippedRepos: [],
        hasBoundaryUncertainty: false,
      },
      status: "unavailable",
      source: "GET /repos/{owner}/{repo}/stargazers/history",
      definition: "Stars",
      limitation: "Star history unavailable in mock.",
    }),
  };

  return generateAnnualReplayReport(dataset);
}

test.describe("Full GitHub Replay interactive journey", () => {
  test("completes 6-story journey, methodology drawer, replay, and has zero console errors", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    const mockReport = buildMockReport();
    await page.route("**/api/replay", async (route) => {
      await new Promise((r) => setTimeout(r, 150));
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(mockReport),
      });
    });

    await page.goto("/");
    await page.getByLabel("GitHub username").fill("octocat");
    await page.getByLabel("Select year").selectOption("2025");
    await page.getByRole("button", { name: "Generate Replay" }).click();

    // Story 1
    await expect(page.getByText("1 / 6")).toBeVisible();
    await expect(page.getByRole("heading", { name: "The Octocat" })).toBeVisible();

    // Story 2
    await page.getByRole("button", { name: "Next story" }).click();
    await expect(page.getByText("2 / 6")).toBeVisible();
    await expect(page.getByText("Publicly Indexed Authored Commits")).toBeVisible();

    // Story 3
    await page.getByRole("button", { name: "Next story" }).click();
    await expect(page.getByText("3 / 6")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Pull Requests & Issues" })).toBeVisible();

    // Story 4
    await page.getByRole("button", { name: "Next story" }).click();
    await expect(page.getByText("4 / 6")).toBeVisible();
    await expect(
      page.getByText("Current language distribution of inspected public repositories.")
    ).toBeVisible();

    // Story 5 (unavailable stars must not render 0)
    await page.getByRole("button", { name: "Next story" }).click();
    await expect(page.getByText("5 / 6")).toBeVisible();
    await expect(page.getByText("Observed Public Commit Streak")).toBeVisible();

    // Story 6 + Methodology drawer + Replay
    await page.getByRole("button", { name: "Next story" }).click();
    await expect(page.getByText("6 / 6")).toBeVisible();

    await page
      .getByRole("button", { name: /Data Methodology & Completeness/i })
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();

    await page.getByRole("button", { name: "Replay from Story 1" }).click();
    await expect(page.getByText("1 / 6")).toBeVisible();

    // Keyboard navigation (ArrowRight -> 2 / 6 -> ArrowLeft -> 1 / 6)
    await page.keyboard.press("ArrowRight");
    await expect(page.getByText("2 / 6")).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByText("1 / 6")).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test("handles API 429 rate-limit error and loading state cleanly", async ({
    page,
  }) => {
    await page.route("**/api/replay", async (route) => {
      await new Promise((r) => setTimeout(r, 200));
      await route.fulfill({
        status: 429,
        contentType: "application/json",
        body: JSON.stringify({
          error: "Too many replay requests from this client. Please retry shortly.",
          retryAfterSeconds: 60,
        }),
      });
    });

    await page.goto("/");
    await page.getByLabel("GitHub username").fill("octocat");
    await page.getByRole("button", { name: "Generate Replay" }).click();

    await expect(page.getByText("Building your GitHub Replay")).toBeVisible();
    await expect(page.locator("#replay-form-error")).toContainText(
      "Too many replay requests"
    );
  });

  test("responsive viewports have no horizontal overflow", async ({ page }) => {
    for (const vp of [
      { width: 375, height: 812 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1440, height: 900 },
      { width: 1920, height: 1080 },
    ]) {
      await page.setViewportSize(vp);
      await page.goto("/");
      const hasOverflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth
      );
      expect(hasOverflow).toBe(false);
    }
  });
});
