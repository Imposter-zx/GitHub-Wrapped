"use client";

import { Award, BookOpen, RotateCcw, Sparkles } from "lucide-react";
import type { AnnualReplayReport } from "@/lib/analytics/types";
import { Button } from "@/components/ui/Button";
import { StatusIndicator } from "@/components/ui/StatusIndicator";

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
      {/* Reusable Summary Card */}
      <div className="rounded-[var(--radius-xl)] border border-violet-400/30 bg-gradient-to-br from-[#19142b] via-[#10121f] to-[#0c141d] p-6 shadow-[0_0_50px_rgba(139,92,246,0.18)] sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-violet-300">
              GitHub Replay • {selectedYear}
            </p>
            <h2 className="mt-1 break-all text-3xl font-extrabold tracking-tight text-white">
              @{username}
            </h2>
          </div>
          <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium capitalize text-zinc-200">
            Data quality: {overallDataQuality}
          </span>
        </div>

        <div className="rounded-[var(--radius-md)] border border-white/10 bg-black/25 p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-300">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Developer Archetype</span>
          </div>
          <p className="text-lg font-bold text-white">
            {developerArchetype.name}
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            {developerArchetype.description}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {developerArchetype.disclaimer}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-[var(--radius-md)] border border-white/10 bg-white/5 p-3">
            <p className="text-[11px] text-[var(--text-muted)]">
              Indexed Commits
            </p>
            <p className="mt-1 text-xl font-bold text-white">
              {report.metrics.totalCommits.value ?? "Unavailable"}
            </p>
            <StatusIndicator status={report.metrics.totalCommits.status} />
          </div>
          <div className="rounded-[var(--radius-md)] border border-white/10 bg-white/5 p-3">
            <p className="text-[11px] text-[var(--text-muted)]">PRs Merged</p>
            <p className="mt-1 text-xl font-bold text-white">
              {report.metrics.pullRequestsMerged.value ?? "Unavailable"}
            </p>
            <StatusIndicator
              status={report.metrics.pullRequestsMerged.status}
            />
          </div>
          <div className="rounded-[var(--radius-md)] border border-white/10 bg-white/5 p-3">
            <p className="text-[11px] text-[var(--text-muted)]">
              Top Language
            </p>
            <p className="mt-1 truncate text-xl font-bold text-white">
              {report.metrics.dominantLanguage.value ?? "Unavailable"}
            </p>
            <StatusIndicator status={report.metrics.dominantLanguage.status} />
          </div>
          <div className="rounded-[var(--radius-md)] border border-white/10 bg-white/5 p-3">
            <p className="text-[11px] text-[var(--text-muted)]">
              Owned Stars Added
            </p>
            <p className="mt-1 text-xl font-bold text-white">
              {report.metrics.starsAddedOwnedRepos.value ?? "Unavailable"}
            </p>
            <StatusIndicator
              status={report.metrics.starsAddedOwnedRepos.status}
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Verified Achievements ({unlocked.length})</span>
          </div>
          {unlocked.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {unlocked.map((ach) => (
                <span
                  key={ach.id}
                  className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-200"
                >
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
          <div className="rounded-[var(--radius-md)] border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-100">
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
