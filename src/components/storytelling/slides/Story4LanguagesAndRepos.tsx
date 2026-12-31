"use client";

import type { AnnualReplayReport } from "@/lib/analytics/types";
import { LanguageDonutChart } from "@/components/charts/ReplayCharts";
import { MetricValue } from "@/components/metrics/MetricValue";
import { StatusIndicator } from "@/components/ui/StatusIndicator";

const BAR_COLORS = [
  "#9B83FF",
  "#C7F36B",
  "#FF927D",
  "#67E8F9",
  "#FBBE24",
  "#A78BFA",
];

export function Story4LanguagesAndRepos({
  report,
}: {
  report: AnnualReplayReport;
}) {
  const { languages, repositories } = report;
  const dist = languages.distribution.value;

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#9B83FF]">
          Story 04 // Your Tech DNA
        </p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-5xl">
            {languages.dominantLanguage.value ?? "Language Breakdown"}
          </h2>
          <StatusIndicator status={languages.distribution.status} />
        </div>
        <p className="text-xs text-[var(--text-secondary)]">{languages.label}</p>
      </div>

      {/* Expressive Proportional Tech DNA Strip */}
      {dist.length > 0 && (
        <div
          aria-hidden="true"
          className="flex h-3 w-full overflow-hidden rounded-full bg-white/10"
        >
          {dist.slice(0, 6).map((lang, idx) => (
            <div
              key={lang.language}
              style={{
                width: `${Math.max(2, lang.percentage)}%`,
                backgroundColor: BAR_COLORS[idx % BAR_COLORS.length],
              }}
            />
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-5 space-y-4">
          {dist.length > 0 ? (
            <>
              <LanguageDonutChart data={dist} />
              <ul className="space-y-2.5">
                {dist.slice(0, 5).map((lang, idx) => (
                  <li
                    key={lang.language}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 rounded-sm"
                        style={{
                          backgroundColor:
                            BAR_COLORS[idx % BAR_COLORS.length],
                        }}
                      />
                      <span>{lang.language}</span>
                    </span>
                    <span className="font-mono tabular-nums text-[var(--text-secondary)]">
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

        <div className="space-y-5">
          <div className="border-t border-[var(--border-strong)] pt-4 space-y-3">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
              Most Active Repositories (Indexed Commits)
            </h3>
            {repositories.mostActiveRepositories.length > 0 ? (
              <ul className="space-y-2.5">
                {repositories.mostActiveRepositories.slice(0, 5).map((repo, i) => (
                  <li
                    key={repo.repositoryFullName}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <span className="truncate font-mono text-xs text-[#F1F4EB]">
                      <span className="mr-2 text-[#9B83FF]">0{i + 1}</span>
                      {repo.repositoryFullName}
                    </span>
                    <span className="shrink-0 font-mono text-xs text-[#C7F36B]">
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

          <div className="border-t border-[var(--border-subtle)] pt-4 space-y-3">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
              Top Owned Non-Fork Repos (Current Stars)
            </h3>
            {repositories.mostStarredOwnedSnapshot.length > 0 ? (
              <ul className="space-y-2.5">
                {repositories.mostStarredOwnedSnapshot.slice(0, 4).map((repo) => (
                  <li
                    key={repo.fullName}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <span className="truncate font-mono text-xs text-[var(--text-secondary)]">
                      {repo.fullName}
                    </span>
                    <span className="shrink-0 font-mono text-xs text-[#FF927D]">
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
