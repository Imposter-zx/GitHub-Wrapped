"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import type { AnnualReplayReport } from "@/lib/analytics/types";
import { safeHttpsUrl } from "@/lib/api/replay-client";
import { MetricValue } from "@/components/metrics/MetricValue";

export function Story1Identity({ report }: { report: AnnualReplayReport }) {
  const { overview, stories, developerArchetype } = report;
  const s1 = stories.story1Identity;
  const [avatarFailed, setAvatarFailed] = useState(false);

  const safeAvatarUrl = !avatarFailed ? safeHttpsUrl(s1.avatarUrl) : null;
  const safeProfileUrl = safeHttpsUrl(s1.profileUrl);

  return (
    <div className="space-y-9">
      <div className="space-y-2">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#9B83FF]">
          Story 01 // Identity
        </p>
        <p className="text-sm text-[var(--text-secondary)]">
          Who were you in code this year?
        </p>
      </div>

      {/* Editorial Identity Poster */}
      <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-[auto_1fr]">
        {/* Artistic Orbital Avatar Frame */}
        <div className="relative flex h-28 w-28 shrink-0 items-center justify-center sm:h-32 sm:w-32">
          <svg
            viewBox="0 0 128 128"
            fill="none"
            aria-hidden="true"
            className="absolute inset-0 h-full w-full"
          >
            <circle
              cx="64"
              cy="64"
              r="61"
              stroke="#9B83FF"
              strokeOpacity="0.4"
              strokeDasharray="6 5"
            />
            <circle cx="108" cy="22" r="3.5" fill="#C7F36B" />
          </svg>

          {safeAvatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={safeAvatarUrl}
              alt={`${s1.username} GitHub avatar`}
              width={96}
              height={96}
              onError={() => setAvatarFailed(true)}
              className="relative h-24 w-24 rounded-full border border-white/15 object-cover"
            />
          ) : (
            <div className="relative flex h-24 w-24 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-2xl font-bold text-[#9B83FF]">
              {s1.username.slice(0, 2).toUpperCase()}
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-3">
          <div className="inline-flex items-center gap-2 border-l-2 border-[#9B83FF] pl-3 font-mono text-xs text-[var(--text-secondary)]">
            <span className="text-[#F1F4EB] font-semibold">
              {s1.selectedYear} Replay
            </span>
            <span>•</span>
            <span>
              {s1.periodScope === "year_to_date"
                ? "Year-to-date UTC"
                : "Full year UTC"}
            </span>
          </div>

          <h2 className="break-words text-4xl font-extrabold tracking-[-0.03em] text-[var(--text-primary)] sm:text-6xl">
            {s1.displayName ?? `@${s1.username}`}
          </h2>

          <div className="flex flex-wrap items-center gap-4 text-sm">
            <span className="break-all font-mono text-[#9B83FF]">
              @{s1.username}
            </span>
            {developerArchetype.id !== "unavailable" && (
              <span className="font-mono text-xs text-[#C7F36B]">
                [{developerArchetype.name}]
              </span>
            )}
            {safeProfileUrl && (
              <a
                href={safeProfileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-xs text-[var(--text-muted)] hover:text-white"
              >
                <span>View on GitHub</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>

      {s1.accountCreatedAfterSelectedYear && (
        <div className="border-l-2 border-[#FBBE24] bg-[#FBBE24]/10 p-4 text-sm text-[#fde68a]">
          This account was created after {s1.selectedYear}, so no historical
          activity exists for that year.
        </div>
      )}

      {/* Asymmetric Telemetry Strip */}
      <div className="grid grid-cols-1 gap-6 border-t border-[var(--border-subtle)] pt-7 sm:grid-cols-3">
        <div className="border-l border-[var(--border-subtle)] pl-4">
          <MetricValue
            label="Account Age (at period end)"
            value={
              s1.accountAgeYearsAtPeriodEnd !== null
                ? `${s1.accountAgeYearsAtPeriodEnd} yrs`
                : null
            }
            status={
              s1.accountAgeYearsAtPeriodEnd !== null ? "verified" : "unavailable"
            }
            subtext={
              s1.accountCreatedAt
                ? `Joined ${s1.accountCreatedAt.slice(0, 10)}`
                : null
            }
            animate={false}
            size="md"
          />
        </div>

        <div className="border-l border-[var(--border-subtle)] pl-4">
          <MetricValue
            label="Public Repos (Current Snapshot)"
            value={overview.publicReposSnapshot.value}
            status={overview.publicReposSnapshot.status}
            subtext="Current profile snapshot"
            size="md"
            accentColor="#9B83FF"
          />
        </div>

        <div className="border-l border-[var(--border-subtle)] pl-4">
          <MetricValue
            label="Followers (Current Snapshot)"
            value={overview.followersSnapshot.value}
            status={overview.followersSnapshot.status}
            subtext="Current snapshot, not yearly growth"
            size="md"
            accentColor="#C7F36B"
          />
        </div>
      </div>

      {overview.publicOrgs.value.length > 0 && (
        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
            Public Organizations ({overview.publicOrgs.value.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {overview.publicOrgs.value.slice(0, 8).map((org) => (
              <span
                key={org.login}
                className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1 font-mono text-xs text-[var(--text-secondary)]"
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
