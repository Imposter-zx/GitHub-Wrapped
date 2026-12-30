"use client";

import dynamic from "next/dynamic";
import { useCallback, useRef, useState } from "react";
import type { AnnualReplayReport } from "@/lib/analytics/types";
import {
  fetchAnnualReplay,
  ReplayApiError,
} from "@/lib/api/replay-client";
import { LandingView } from "@/components/landing/LandingView";
import { ReplayLoadingView } from "@/components/loading/ReplayLoadingView";

const StoryPlayer = dynamic(
  () =>
    import("@/components/storytelling/StoryPlayer").then(
      (mod) => mod.StoryPlayer
    ),
  {
    loading: () => (
      <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center text-sm text-[var(--text-secondary)]">
        Loading interactive story...
      </div>
    ),
  }
);

type ViewState =
  | { mode: "landing"; error: string | null }
  | { mode: "loading"; username: string; year: number }
  | { mode: "story"; report: AnnualReplayReport };

export function HomeClient({ currentYear }: { currentYear: number }) {
  const [view, setView] = useState<ViewState>({ mode: "landing", error: null });
  const abortRef = useRef<AbortController | null>(null);

  const handleGenerate = useCallback(async (username: string, year: number) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setView({ mode: "loading", username, year });

    try {
      const report = await fetchAnnualReplay({
        username,
        year,
        signal: controller.signal,
      });
      setView({ mode: "story", report });
    } catch (err) {
      if (err instanceof ReplayApiError && err.kind === "aborted") {
        setView({ mode: "landing", error: null });
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : "Unexpected error generating GitHub Replay.";
      setView({ mode: "landing", error: message });
    }
  }, []);

  const handleCancel = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setView({ mode: "landing", error: null });
  }, []);

  const handleExit = useCallback(() => {
    setView({ mode: "landing", error: null });
  }, []);

  if (view.mode === "loading") {
    return (
      <ReplayLoadingView
        username={view.username}
        year={view.year}
        onCancel={handleCancel}
      />
    );
  }

  if (view.mode === "story") {
    return <StoryPlayer report={view.report} onExit={handleExit} />;
  }

  return (
    <LandingView
      onSubmit={handleGenerate}
      isSubmitting={false}
      serverError={view.error}
      currentYear={currentYear}
    />
  );
}
