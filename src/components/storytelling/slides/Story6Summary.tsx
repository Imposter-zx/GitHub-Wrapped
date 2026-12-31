"use client";

import { Award, BookOpen, RotateCcw } from "lucide-react";
import type { AnnualReplayReport } from "@/lib/analytics/types";
import { Button } from "@/components/ui/Button";
import { StatusIndicator } from "@/components/ui/StatusIndicator";
import { SignalMark } from "@/components/visual/SignalMark";

interface Story6SummaryProps {
  report: AnnualReplayReport;
  onReplay: () => void;
  onOpenMethodology: () => void;
}

export function Story6Summary({
  report,
  onReplay,
  onOpenMethodology,
}: Story6SummaryProps) {
  const {
    username,
    selectedYear,
    overallDataQuality,
    developerArchetype,
    achievements,
    stories,
  } = report;
  const unlocked = achievements.filter(
    (a) => a.verificationStatus === "unlocked"
  );

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#C7F36B]">
          Story 06 // The Final Replay
        </p>
        <p className="text-sm text-[var(--text-secondary)]">
          This was your year.
        </p>
      </div>

      {/* Cinematic Summary Poster */}
      <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border-strong)] bg-[radial-gradient(ellipse_at_top_right,rgba(199,243,107,0.12),transparent_50%),radial-gradient(ellipse_at_bottom_left,rgba(155,131,255,0.14),transparent_55%),#0B1017] p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
          <div className="flex items-center gap-3 min-w-0">
            <SignalMark className="h-9 w-9 shrink-0" />
            <div className="min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#C7F36B]">
                GitHub Replay • {selectedYear}
              </p>
              <h2 className="mt-0.5 break-all text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
                @{username}
              </h2>
            </div>
          </div>

          <span className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-1 font-mono text-xs capitalize text-[var(--text-secondary)]">
            Quality: {overallDataQuality}
          </span>
        </div>

        {/* Archetype Spotlight */}
        <div className="border-l-2 border-[#9B83FF] pl-4 space-y-1.5">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#9B83FF]">
            Developer Archetype
          </p>
          <p className="text-xl font-bold text-[var(--text-primary)]">
            {developerArchetype.name}
          </p>
          <p className="text-sm text-[var(--text-secondary)]">
            {developerArchetype.description}
          </p>
          <p className="font-mono text-[11px] text-[var(--text-muted)]">
            {developerArchetype.disclaimer}
          </p>
        </div>

        {/* 4 Key Telemetry Columns */}
        <div className="grid grid-cols-2 gap-4 border-y border-[var(--border-subtle)] py-5 sm:grid-cols-4">
          <div className="space-y-1">
            <p className="font-mono text-[11px] text-[var(--text-muted)]">
              Indexed Commits
            </p>
            <p className="text-2xl font-extrabold tabular-nums text-[#C7F36B]">
              {report.metrics.totalCommits.value !== null
                ? report.metrics.totalCommits.value.toLocaleString("en-US")
                : "Unavailable"}
            </p>
            <StatusIndicator status={report.metrics.totalCommits.status} />
          </div>

          <div className="space-y-1">
            <p className="font-mono text-[11px] text-[var(--text-muted)]">
              PRs Merged
            </p>
            <p className="text-2xl font-extrabold tabular-nums text-[#FF927D]">
              {report.metrics.pullRequestsMerged.value !== null
                ? report.metrics.pullRequestsMerged.value.toLocaleString("en-US")
                : "Unavailable"}
            </p>
            <StatusIndicator
              status={report.metrics.pullRequestsMerged.status}
            />
          </div>

          <div className="space-y-1">
            <p className="font-mono text-[11px] text-[var(--text-muted)]">
              Top Language
            </p>
            <p className="truncate text-2xl font-extrabold text-[#9B83FF]">
              {report.metrics.dominantLanguage.value ?? "Unavailable"}
            </p>
            <StatusIndicator status={report.metrics.dominantLanguage.status} />
          </div>

          <div className="space-y-1">
            <p className="font-mono text-[11px] text-[var(--text-muted)]">
              Owned Stars Added
            </p>
            <p className="text-2xl font-extrabold tabular-nums text-[var(--text-primary)]">
              {report.metrics.starsAddedOwnedRepos.value !== null
                ? report.metrics.starsAddedOwnedRepos.value.toLocaleString(
                    "en-US"
                  )
                : "Unavailable"}
            </p>
            <StatusIndicator
              status={report.metrics.starsAddedOwnedRepos.status}
            />
          </div>
        </div>

        {/* Verified Achievements */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[#C7F36B]">
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Verified Achievements ({unlocked.length})</span>
          </div>
          {unlocked.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {unlocked.map((ach) => (
                <span
                  key={ach.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#C7F36B]/35 bg-[#C7F36B]/10 px-3 py-1 font-mono text-xs text-[#e2f9ae]"
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[#C7F36B]"
                  />
                  {ach.title}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[var(--text-secondary)]">
              No verified achievements unlocked in this period.
            </p>
          )}
        </div>

        {stories.story6Summary.incompleteOrUnavailableMetrics.length > 0 && (
          <div className="border-l-2 border-[#FBBE24] bg-[#FBBE24]/10 p-3 text-xs text-[#fde68a]">
            <span className="font-semibold">Partial or unavailable: </span>
            {stories.story6Summary.incompleteOrUnavailableMetrics.join(" • ")}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" onClick={onReplay}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Replay Stories</span>
        </Button>
        <Button variant="secondary" onClick={onOpenMethodology}>
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          <span>Data Methodology & Completeness</span>
        </Button>
      </div>
    </div>
  );
}
