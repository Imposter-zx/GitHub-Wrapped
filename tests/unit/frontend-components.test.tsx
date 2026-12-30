import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { generateAnnualReplayReport } from "@/lib/analytics";
import {
  getSupportedYears,
  normalizeUsernameInput,
  safeHttpsUrl,
  usernameInputSchema,
} from "@/lib/api/replay-client";
import { createCollectedMetric } from "@/lib/github/completeness";
import { LandingView } from "@/components/landing/LandingView";
import { MetricValue } from "@/components/metrics/MetricValue";
import { StoryPlayer } from "@/components/storytelling/StoryPlayer";
import { Story1Identity } from "@/components/storytelling/slides/Story1Identity";
import { makeBaseDataset } from "./analytics-commits-streaks.test";

// Polyfill ResizeObserver for Recharts ResponsiveContainer in jsdom
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}
if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = ResizeObserverMock;
}

afterEach(() => {
  cleanup();
});

describe("Frontend helpers & LandingView", () => {
  it("normalizes GitHub URLs and validates usernames", () => {
    expect(normalizeUsernameInput("https://github.com/octocat/repo")).toBe(
      "octocat"
    );
    expect(normalizeUsernameInput("github.com/vercel")).toBe("vercel");
    expect(usernameInputSchema.safeParse("octocat").success).toBe(true);
    expect(usernameInputSchema.safeParse("-bad-").success).toBe(false);
    expect(getSupportedYears(2026)[0]).toBe(2026);
    expect(getSupportedYears(2026).at(-1)).toBe(2008);
  });

  it("validates username and submits valid form", () => {
    const onSubmit = vi.fn();
    render(
      <LandingView
        onSubmit={onSubmit}
        isSubmitting={false}
        serverError={null}
      />
    );

    const input = screen.getByLabelText("GitHub username");
    const submitBtn = screen.getByRole("button", { name: "Generate Replay" });

    fireEvent.change(input, { target: { value: "---invalid---" } });
    fireEvent.click(submitBtn);
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "github.com/octocat" } });
    fireEvent.click(submitBtn);
    expect(onSubmit).toHaveBeenCalledWith(
      "octocat",
      new Date().getUTCFullYear()
    );
  });
});

describe("MetricValue completeness rendering", () => {
  it("renders Unavailable instead of 0 when unavailable or rate_limited", () => {
    const { rerender } = render(
      <MetricValue label="Commits" value={null} status="unavailable" />
    );
    expect(screen.getAllByText("Unavailable").length).toBeGreaterThan(0);

    rerender(
      <MetricValue label="Commits" value={null} status="rate_limited" />
    );
    expect(screen.getAllByText("Rate limited").length).toBeGreaterThan(0);

    rerender(<MetricValue label="Commits" value={0} status="zero" />);
    expect(screen.getByText("0")).toBeTruthy();
  });
});

describe("StoryPlayer navigation & DataMethodologyDrawer", () => {
  it("navigates all 6 stories, replays to Story 1, and opens/closes methodology drawer", async () => {
    const dataset = makeBaseDataset({
      year: 2025,
      commits: createCollectedMetric({
        value: {
          commits: [
            {
              sha: "s1",
              authorLogin: "octocat",
              authorDate: "2025-05-01T12:00:00.000Z",
              message: "feat",
              repositoryFullName: "octocat/app",
              repositoryVisibility: "public",
              htmlUrl: "https://github.com/octocat/app/commit/s1",
            },
          ],
          reportedTotalCount: 1,
          subdividedRangesCount: 0,
        },
        status: "incomplete",
        source: "GET /search/commits",
        definition: "Publicly Indexed Authored Commits",
        paginationComplete: false,
      }),
    });
    const report = generateAnnualReplayReport(dataset);

    render(<StoryPlayer report={report} onExit={vi.fn()} />);

    // Story 1
    expect(screen.getByText("1 / 6")).toBeTruthy();
    // Advance through all 6 stories via Next button
    for (let step = 1; step < 6; step++) {
      fireEvent.click(screen.getByRole("button", { name: "Next story" }));
      expect(screen.getByText(`${step + 1} / 6`)).toBeTruthy();
    }

    // Story 6: open methodology drawer
    const methodBtn = await screen.findByRole("button", {
      name: /Data Methodology & Completeness/i,
    });
    fireEvent.click(methodBtn);
    expect(screen.getByRole("dialog")).toBeTruthy();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();

    // Replay returns to Story 1
    fireEvent.click(screen.getByRole("button", { name: "Replay from Story 1" }));
    expect(screen.getByText("1 / 6")).toBeTruthy();
  });

  it("handles unsafe external URLs, missing avatar, long usernames, and large metric values", () => {
    expect(safeHttpsUrl("https://github.com/octocat")).toBe(
      "https://github.com/octocat"
    );
    expect(safeHttpsUrl("javascript:alert(1)")).toBeNull();
    expect(safeHttpsUrl("http://github.com/octocat")).toBeNull();

    const longName = "a".repeat(39);
    const dataset = makeBaseDataset({ username: longName });
    dataset.profile.value.user!.login = longName;
    dataset.profile.value.user!.name = null;
    dataset.profile.value.user!.avatarUrl = "javascript:alert(1)";
    dataset.profile.value.user!.htmlUrl = "javascript:alert(1)";

    const report = generateAnnualReplayReport(dataset);
    render(<Story1Identity report={report} />);

    // Avatar URL was unsafe -> falls back to initials instead of <img>
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByText("AA")).toBeTruthy();
    // Unsafe profileUrl was stripped -> no View on GitHub link
    expect(screen.queryByText("View on GitHub")).toBeNull();

    render(
      <MetricValue
        label="Large Count"
        value={1234567}
        status="verified"
        animate={false}
      />
    );
    expect(screen.getByText("1,234,567")).toBeTruthy();
  });
});
