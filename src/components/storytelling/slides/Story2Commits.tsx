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
    <div className="space-y-7">
      <div className="space-y-2">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-violet-300">
          Commit & Code Activity
        </p>
        <MetricValue
          label={commitActivity.label}
          value={commitActivity.totalCommits.value}
          status={commitActivity.totalCommits.status}
          subtext={commitActivity.scopeNote}
          size="xl"
        />
      </div>

      {isAvailable ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
              <MetricValue
                label="Active UTC Days"
                value={commitActivity.activeDaysCount.value}
                status={commitActivity.activeDaysCount.status}
                size="md"
              />
            </div>

            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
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

            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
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
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Monthly Indexed Commits (UTC)
              </h3>
              <MonthlyCommitsChart
                data={commitActivity.monthlyDistribution.map((m) => ({
                  month: m.month,
                  commits: m.commits,
                }))}
              />
            </div>

            <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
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
        <div className="rounded-[var(--radius-lg)] border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-100">
          {commitActivity.totalCommits.limitation ??
            "Commit search data could not be collected for this period."}
        </div>
      )}
    </div>
  );
}
