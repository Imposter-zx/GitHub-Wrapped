"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";

const LOADING_STAGES = [
  "Finding public profile data.",
  "Exploring public repositories.",
  "Collecting available activity.",
  "Processing developer analytics.",
  "Preparing your Replay.",
] as const;

interface ReplayLoadingViewProps {
  username: string;
  year: number;
  onCancel: () => void;
}

export function ReplayLoadingView({
  username,
  year,
  onCancel,
}: ReplayLoadingViewProps) {
  const [stageIndex, setStageIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setStageIndex((prev) => (prev + 1) % LOADING_STAGES.length);
    }, 2200);
    return () => clearInterval(id);
  }, []);

  return (
    <section
      aria-live="polite"
      aria-busy="true"
      className="flex min-h-[70vh] flex-col items-center justify-center px-6 py-16 text-center"
    >
      <div className="w-full max-w-md space-y-6 rounded-[var(--radius-xl)] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 shadow-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-violet-500/15 text-violet-300">
          <Loader2 className="h-7 w-7 animate-spin" />
        </div>

        <div className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-violet-300">
            @{username} • {year}
          </p>
          <h2 className="text-xl font-semibold tracking-tight text-white">
            Building your GitHub Replay
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            {LOADING_STAGES[stageIndex]}
          </p>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-violet-500 via-purple-400 to-cyan-400" />
        </div>

        <p className="text-xs text-[var(--text-muted)]">
          Public GitHub REST requests only. Respecting API rate limits.
        </p>

        <Button variant="ghost" size="sm" onClick={onCancel}>
          Cancel request
        </Button>
      </div>
    </section>
  );
}
