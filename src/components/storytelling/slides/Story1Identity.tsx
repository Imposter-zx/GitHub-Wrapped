"use client";

import { useState } from "react";
import { ExternalLink, FolderGit2, Users } from "lucide-react";
import type { AnnualReplayReport } from "@/lib/analytics/types";
import { safeHttpsUrl } from "@/lib/api/replay-client";
import { MetricValue } from "@/components/metrics/MetricValue";

export function Story1Identity({ report }: { report: AnnualReplayReport }) {
  const { overview, stories } = report;
  const s1 = stories.story1Identity;
  const [avatarFailed, setAvatarFailed] = useState(false);

  const safeAvatarUrl = !avatarFailed ? safeHttpsUrl(s1.avatarUrl) : null;
  const safeProfileUrl = safeHttpsUrl(s1.profileUrl);

  return (
    <div className="space-y-8">
      <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
        {safeAvatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={safeAvatarUrl}
            alt={`${s1.username} GitHub avatar`}
            width={96}
            height={96}
            onError={() => setAvatarFailed(true)}
            className="h-20 w-20 shrink-0 rounded-full border-2 border-violet-400/50 object-cover shadow-[0_0_32px_rgba(139,92,246,0.3)] sm:h-24 sm:w-24"
          />
        ) : (
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-2xl font-bold text-violet-300 sm:h-24 sm:w-24">
            {s1.username.slice(0, 2).toUpperCase()}
          </div>
        )}

        <div className="min-w-0 space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-200">
            <span>{s1.selectedYear} Replay</span>
            <span>•</span>
            <span>
              {s1.periodScope === "year_to_date" ? "Year-to-date UTC" : "Full year UTC"}
            </span>
          </div>

          <h2 className="break-words text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            {s1.displayName ?? `@${s1.username}`}
          </h2>

          <div className="flex flex-wrap items-center gap-3 text-sm text-[var(--text-secondary)]">
            <span className="break-all font-mono text-violet-300">
              @{s1.username}
            </span>
            {safeProfileUrl && (
              <a
                href={safeProfileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-white"
              >
                <span>View on GitHub</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>

      {s1.accountCreatedAfterSelectedYear && (
        <div className="rounded-[var(--radius-md)] border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-100">
          This account was created after {s1.selectedYear}, so no historical
          activity exists for that year.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5">
          <MetricValue
            label="Account Age (at period end)"
            value={
              s1.accountAgeYearsAtPeriodEnd !== null
                ? `${s1.accountAgeYearsAtPeriodEnd} yrs`
                : null
            }
            status={s1.accountAgeYearsAtPeriodEnd !== null ? "verified" : "unavailable"}
            subtext={
              s1.accountCreatedAt
                ? `Joined ${s1.accountCreatedAt.slice(0, 10)}`
                : null
            }
            animate={false}
            size="md"
          />
        </div>

        <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5">
          <div className="flex items-start justify-between">
            <MetricValue
              label="Public Repos (Current Snapshot)"
              value={overview.publicReposSnapshot.value}
              status={overview.publicReposSnapshot.status}
              subtext="Current profile snapshot"
              size="md"
            />
            <FolderGit2 className="h-4 w-4 text-violet-400" aria-hidden="true" />
          </div>
        </div>

        <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5">
          <div className="flex items-start justify-between">
            <MetricValue
              label="Followers (Current Snapshot)"
              value={overview.followersSnapshot.value}
              status={overview.followersSnapshot.status}
              subtext="Current snapshot, not yearly growth"
              size="md"
            />
            <Users className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          </div>
        </div>
      </div>

      {overview.publicOrgs.value.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
            Public Organizations ({overview.publicOrgs.value.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {overview.publicOrgs.value.slice(0, 8).map((org) => (
              <span
                key={org.login}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 text-xs text-[var(--text-secondary)]"
              >
                {org.login}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
