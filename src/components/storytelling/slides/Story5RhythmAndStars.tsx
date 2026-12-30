"use client";

import type { AnnualReplayReport } from "@/lib/analytics/types";
import { DailyActivityHeatmap } from "@/components/charts/ReplayCharts";
import { MetricValue } from "@/components/metrics/MetricValue";

export function Story5RhythmAndStars({
  report,
}: {
  report: AnnualReplayReport;
}) {
  const { commitActivity, starImpact, selectedYear } = report;

  return (
    <div className="space-y-7">
      <div className="space-y-1">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber-300">
          Rhythm & Star Impact
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-white sm:text-4xl">
          Consistency & Repository Stars
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5">
          <MetricValue
            label="Observed Public Commit Streak"
            value={
              commitActivity.streak.value
                ? `${commitActivity.streak.value.longestDays} days`
                : null
            }
            status={commitActivity.streak.status}
            subtext={
              commitActivity.streak.value?.isLowerBound
                ? "Reported as lower bound due to incomplete commit search."
                : commitActivity.streak.value?.startDate
                  ? `${commitActivity.streak.value.startDate} → ${commitActivity.streak.value.endDate}`
                  : null
            }
            animate={false}
            size="lg"
          />
        </div>

        <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5">
          <MetricValue
            label={starImpact.label}
            value={starImpact.starsAddedInYear.value}
            status={starImpact.starsAddedInYear.status}
            subtext={`Current owned non-fork snapshot: ${starImpact.currentOwnedNonForkStarsSnapshot.toLocaleString(
              "en-US"
            )} total stars.${
              starImpact.hasBoundaryUncertainty
                ? " Includes week overlapping Jan 1/Dec 31 UTC."
                : ""
            }`}
            size="lg"
          />
        </div>
      </div>

      <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5">
        <DailyActivityHeatmap
          dailyActivity={commitActivity.dailyActivity}
          year={selectedYear}
        />
      </div>
    </div>
  );
}
