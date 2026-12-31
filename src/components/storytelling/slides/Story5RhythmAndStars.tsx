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
    <div className="space-y-8">
      <div className="space-y-2">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#C7F36B]">
          Story 05 // Rhythm & Stars
        </p>
        <h2 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          Your coding rhythm left a signal.
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="border-l-2 border-[#C7F36B] pl-5">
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
            accentColor="#C7F36B"
          />
        </div>

        <div className="border-l-2 border-[#FF927D] pl-5">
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
            accentColor="#FF927D"
          />
        </div>
      </div>

      <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-5">
        <DailyActivityHeatmap
          dailyActivity={commitActivity.dailyActivity}
          year={selectedYear}
        />
      </div>
    </div>
  );
}
