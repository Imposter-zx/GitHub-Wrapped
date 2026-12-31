"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";

const LOADING_MESSAGES = [
  "Querying public GitHub REST endpoints...",
  "Collecting available public activity...",
  "Validating data completeness & UTC boundaries...",
  "Assembling your Replay...",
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
      setStageIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 2400);
    return () => clearInterval(id);
  }, []);

  return (
    <section
      aria-live="polite"
      aria-busy="true"
      className="observatory-grid flex min-h-screen flex-col items-center justify-center px-6 py-16 text-center"
    >
      <div className="w-full max-w-md space-y-6 rounded-[var(--radius-xl)] border border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 shadow-2xl">
        {/* Observatory Orbital Scanner */}
        <div className="mx-auto flex h-20 w-20 items-center justify-center">
          <svg
            viewBox="0 0 80 80"
            fill="none"
            aria-hidden="true"
            className="h-20 w-20"
          >
            <circle
              cx="40"
              cy="40"
              r="34"
              stroke="#F1F4EB"
              strokeOpacity="0.1"
              strokeWidth="1.5"
            />
            <g className="animate-orbit-slow" style={{ transformOrigin: "40px 40px" }}>
              <path
                d="M40 6 A34 34 0 0 1 74 40"
                stroke="#C7F36B"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <circle cx="74" cy="40" r="3" fill="#C7F36B" />
            </g>
            <circle
              cx="40"
              cy="40"
              r="18"
              stroke="#9B83FF"
              strokeOpacity="0.35"
              strokeWidth="1.25"
            />
            <circle cx="40" cy="40" r="5" fill="#F1F4EB" />
          </svg>
        </div>

        <div className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#C7F36B]">
            @{username} • {year}
          </p>
          <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
            Building your GitHub Replay
          </h2>
          <p className="font-mono text-xs text-[var(--text-secondary)]">
            {LOADING_MESSAGES[stageIndex]}
          </p>
        </div>

        <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-[#9B83FF] via-[#C7F36B] to-[#FF927D]" />
        </div>

        <p className="font-mono text-[11px] text-[var(--text-muted)]">
          Request in progress — waiting for server response. Public GitHub REST
          requests only.
        </p>

        <Button variant="ghost" size="sm" onClick={onCancel}>
          Cancel request
        </Button>
      </div>
    </section>
  );
}
