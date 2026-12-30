"use client";

import type { AnnualReplayReport } from "@/lib/analytics/types";
import { PullRequestChart } from "@/components/charts/ReplayCharts";
import { MetricValue } from "@/components/metrics/MetricValue";

export function Story3Collaboration({
  report,
}: {
  report: AnnualReplayReport;
}) {
  const { collaboration } = report;
  const prsOpened = collaboration.pullRequestsCreated.value ?? 0;
  const prsMerged = collaboration.pullRequestsMerged.value ?? 0;
  const issuesOpened = collaboration.issuesCreated.value ?? 0;
  const chartAvailable =
    collaboration.pullRequestsCreated.value !== null ||
    collaboration.pullRequestsMerged.value !== null ||
    collaboration.issuesCreated.value !== null;

  return (
    <div className="space-y-7">
      <div className="space-y-1">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-300">
          Open-Source Collaboration
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-white sm:text-4xl">
          Pull Requests & Issues
        </h2>
        <p className="text-xs text-[var(--text-muted)]">
          PRs opened, PRs merged, and issues created are tracked separately.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5">
          <MetricValue
            label="Public PRs Opened"
            value={collaboration.pullRequestsCreated.value}
            status={collaboration.pullRequestsCreated.status}
            size="lg"
          />
        </div>
        <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5">
          <MetricValue
            label="Public PRs Merged"
            value={collaboration.pullRequestsMerged.value}
            status={collaboration.pullRequestsMerged.status}
            subtext="Includes PRs opened earlier and merged this year"
            size="lg"
          />
        </div>
        <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5">
          <MetricValue
            label="Public Issues Opened"
            value={collaboration.issuesCreated.value}
            status={collaboration.issuesCreated.status}
            size="lg"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {chartAvailable && (
          <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Opened vs. Merged Breakdown
            </h3>
            <PullRequestChart
              prsCreated={prsOpened}
              prsMerged={prsMerged}
              issuesCreated={issuesOpened}
            />
          </div>
        )}

        <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            External Repositories Contributed To (PRs)
          </h3>
          {collaboration.externalRepositoriesWithPRs.length > 0 ? (
            <ul className="space-y-2">
              {collaboration.externalRepositoriesWithPRs.slice(0, 5).map((r) => (
                <li
                  key={r.repositoryFullName}
                  className="flex items-center justify-between text-sm"
                >
                  <span className="truncate font-mono text-xs text-violet-200">
                    {r.repositoryFullName}
                  </span>
                  <span className="text-xs text-[var(--text-secondary)]">
                    {r.count} PR{r.count === 1 ? "" : "s"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[var(--text-secondary)]">
              No external repository pull requests observed in the collected
              dataset.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
