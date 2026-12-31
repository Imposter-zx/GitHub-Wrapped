"use client";

import type { AnnualReplayReport } from "@/lib/analytics/types";
import {
  MonthlyCommitsChart,
  WeekdayCommitsChart,
} from "@/components/charts/ReplayCharts";
import { MetricValue } from "@/components/metrics/MetricValue";

export function Story2Commits({ report }: { report: AnnualReplayReport }) {
  const { commitActivity } = report;
  const isAvailable =
    commitActivity.totalCommits.status === "verified" ||
    commitActivity.totalCommits.status === "zero" ||
    commitActivity.totalCommits.status === "incomplete";

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#C7F36B]">
          Story 02 // The Commit Trail
        </p>
        <p className="text-sm text-[var(--text-secondary)]">
          Your year, one commit at a time.
        </p>
      </div>

      {/* Hero Counter */}
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <MetricValue
          label={commitActivity.label}
          value={commitActivity.totalCommits.value}
          status={commitActivity.totalCommits.status}
          subtext={commitActivity.scopeNote}
          size="xl"
          accentColor="#C7F36B"
        />
      </div>

      {isAvailable ? (
        <>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            <div className="border-l border-[var(--border-subtle)] pl-4">
              <MetricValue
                label="Active UTC Days"
                value={commitActivity.activeDaysCount.value}
                status={commitActivity.activeDaysCount.status}
                size="md"
              />
            </div>

            <div className="border-l border-[var(--border-subtle)] pl-4">
              <MetricValue
                label="Most Active Month"
                value={
                  commitActivity.mostActiveMonth
                    ? `${commitActivity.mostActiveMonth.month} (${commitActivity.mostActiveMonth.commits})`
                    : "None"
                }
                status={commitActivity.totalCommits.status}
                animate={false}
                size="md"
              />
            </div>

            <div className="border-l border-[var(--border-subtle)] pl-4">
              <MetricValue
                label={
                  commitActivity.streak.value?.isLowerBound
                    ? "Observed Streak (Lower Bound)"
                    : "Observed Public Commit Streak"
                }
                value={
                  commitActivity.streak.value
                    ? `${commitActivity.streak.value.longestDays} days`
                    : null
                }
                status={commitActivity.streak.status}
                animate={false}
                size="md"
                accentColor="#67E8F9"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-4 space-y-2">
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Monthly Indexed Commits (UTC)
              </h3>
              <MonthlyCommitsChart
                data={commitActivity.monthlyDistribution.map((m) => ({
                  month: m.month,
                  commits: m.commits,
                }))}
              />
            </div>

            <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-4 space-y-2">
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Weekday Rhythm (UTC)
              </h3>
              <WeekdayCommitsChart
                data={commitActivity.weekdayDistribution.map((w) => ({
                  weekday: w.weekday,
                  commits: w.commits,
                }))}
              />
            </div>
          </div>
        </>
      ) : (
        <div className="border-l-2 border-[#FF927D] bg-[#FF927D]/10 p-5 text-sm text-[#ffd2c9]">
          {commitActivity.totalCommits.limitation ??
            "Commit search data could not be collected for this period."}
        </div>
      )}
    </div>
  );
}
