"use client";

import type { AnnualReplayReport } from "@/lib/analytics/types";
import { PullRequestChart } from "@/components/charts/ReplayCharts";
import { MetricValue } from "@/components/metrics/MetricValue";

export function Story3Collaboration({
  report,
}: {
  report: AnnualReplayReport;
}) {
  const { collaboration, username } = report;
  const prsOpened = collaboration.pullRequestsCreated.value ?? 0;
  const prsMerged = collaboration.pullRequestsMerged.value ?? 0;
  const issuesOpened = collaboration.issuesCreated.value ?? 0;
  const chartAvailable =
    collaboration.pullRequestsCreated.value !== null ||
    collaboration.pullRequestsMerged.value !== null ||
    collaboration.issuesCreated.value !== null;

  const externalRepos = collaboration.externalRepositoriesWithPRs.slice(0, 5);

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#FF927D]">
          Story 03 // The Collaboration Network
        </p>
        <h2 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          Pull Requests & Issues
        </h2>
        <p className="text-xs text-[var(--text-secondary)]">
          Code is better together. PRs opened, PRs merged, and issues created
          are tracked strictly separately.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
        <div className="border-l-2 border-[#FF927D] pl-4">
          <MetricValue
            label="Public PRs Opened"
            value={collaboration.pullRequestsCreated.value}
            status={collaboration.pullRequestsCreated.status}
            size="lg"
            accentColor="#FF927D"
          />
        </div>
        <div className="border-l-2 border-[#C7F36B] pl-4">
          <MetricValue
            label="Public PRs Merged"
            value={collaboration.pullRequestsMerged.value}
            status={collaboration.pullRequestsMerged.status}
            subtext="Includes PRs opened earlier and merged this year"
            size="lg"
            accentColor="#C7F36B"
          />
        </div>
        <div className="border-l-2 border-[#9B83FF] pl-4">
          <MetricValue
            label="Public Issues Opened"
            value={collaboration.issuesCreated.value}
            status={collaboration.issuesCreated.status}
            size="lg"
            accentColor="#9B83FF"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {chartAvailable && (
          <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-4 space-y-2">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
              Opened vs. Merged Breakdown
            </h3>
            <PullRequestChart
              prsCreated={prsOpened}
              prsMerged={prsMerged}
              issuesCreated={issuesOpened}
            />
          </div>
        )}

        {/* Custom Constellation / Hub-and-Spoke Visual for Verified External PRs */}
        <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
              External Repositories Contributed To (PRs)
            </h3>
            <span className="font-mono text-[11px] text-[#FF927D]">
              {collaboration.externalRepositoriesWithPRs.length} repos
            </span>
          </div>

          {externalRepos.length > 0 ? (
            <div className="space-y-4">
              {/* Verified hub-and-spoke SVG */}
              <svg
                viewBox="0 0 360 110"
                fill="none"
                aria-hidden="true"
                className="h-24 w-full"
              >
                <circle cx="48" cy="55" r="14" fill="#FF927D" fillOpacity="0.2" stroke="#FF927D" />
                <text
                  x="48"
                  y="58"
                  textAnchor="middle"
                  fill="#F1F4EB"
                  fontSize="9"
                  fontFamily="monospace"
                >
                  @{username.slice(0, 6)}
                </text>
                {externalRepos.map((repo, i) => {
                  const y = 16 + i * 20;
                  return (
                    <g key={repo.repositoryFullName}>
                      <path
                        d={`M62 55 C 120 55, 140 ${y}, 190 ${y}`}
                        stroke="#FF927D"
                        strokeOpacity="0.45"
                        strokeWidth="1.25"
                      />
                      <circle cx="194" cy={y} r="3.5" fill="#C7F36B" />
                      <text
                        x="204"
                        y={y + 3}
                        fill="#B4BECC"
                        fontSize="10"
                        fontFamily="monospace"
                      >
                        {repo.repositoryFullName.slice(0, 26)} ({repo.count})
                      </text>
                    </g>
                  );
                })}
              </svg>

              <ul className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
                {externalRepos.map((r) => (
                  <li
                    key={r.repositoryFullName}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="truncate font-mono text-[#F1F4EB]">
                      {r.repositoryFullName}
                    </span>
                    <span className="font-mono text-[#FF927D]">
                      {r.count} PR{r.count === 1 ? "" : "s"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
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
