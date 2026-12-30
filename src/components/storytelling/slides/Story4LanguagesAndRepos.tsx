"use client";

import type { AnnualReplayReport } from "@/lib/analytics/types";
import { LanguageDonutChart } from "@/components/charts/ReplayCharts";
import { MetricValue } from "@/components/metrics/MetricValue";
import { StatusIndicator } from "@/components/ui/StatusIndicator";

export function Story4LanguagesAndRepos({
  report,
}: {
  report: AnnualReplayReport;
}) {
  const { languages, repositories } = report;
  const dist = languages.distribution.value;

  return (
    <div className="space-y-7">
      <div className="space-y-1">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-emerald-300">
          Languages & Top Repositories
        </p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-4xl">
            {languages.dominantLanguage.value ?? "Language Breakdown"}
          </h2>
          <StatusIndicator status={languages.distribution.status} />
        </div>
        <p className="text-xs text-[var(--text-secondary)]">{languages.label}</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 space-y-4">
          {dist.length > 0 ? (
            <>
              <LanguageDonutChart data={dist} />
              <ul className="space-y-2">
                {dist.slice(0, 5).map((lang) => (
                  <li
                    key={lang.language}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="font-medium text-white">
                      {lang.language}
                    </span>
                    <span className="font-mono text-[var(--text-secondary)]">
                      {lang.percentage}% ({lang.bytes.toLocaleString("en-US")}{" "}
                      bytes)
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <MetricValue
              label="Detected Languages"
              value={null}
              status={languages.distribution.status}
              size="md"
            />
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Most Active Repositories (Indexed Commits)
            </h3>
            {repositories.mostActiveRepositories.length > 0 ? (
              <ul className="space-y-2">
                {repositories.mostActiveRepositories.slice(0, 5).map((repo) => (
                  <li
                    key={repo.repositoryFullName}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <span className="truncate font-mono text-xs text-violet-200">
                      {repo.repositoryFullName}
                    </span>
                    <span className="shrink-0 text-xs text-[var(--text-secondary)]">
                      {repo.commits} commits
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[var(--text-secondary)]">
                No indexed repository commit rankings available.
              </p>
            )}
          </div>

          <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Top Owned Non-Fork Repos (Current Stars)
            </h3>
            {repositories.mostStarredOwnedSnapshot.length > 0 ? (
              <ul className="space-y-2">
                {repositories.mostStarredOwnedSnapshot.slice(0, 4).map((repo) => (
                  <li
                    key={repo.fullName}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <span className="truncate font-mono text-xs text-zinc-200">
                      {repo.fullName}
                    </span>
                    <span className="shrink-0 text-xs text-amber-300">
                      ★ {repo.stargazersCount.toLocaleString("en-US")}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[var(--text-secondary)]">
                No owned non-fork public repositories found.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
