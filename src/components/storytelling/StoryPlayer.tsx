"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BookOpen, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { AnnualReplayReport } from "@/lib/analytics/types";
import { DataMethodologyDrawer } from "@/components/methodology/DataMethodologyDrawer";
import { Button } from "@/components/ui/Button";
import { StoryNavigation } from "./StoryNavigation";
import { StoryProgress } from "./StoryProgress";
import { Story1Identity } from "./slides/Story1Identity";
import { Story2Commits } from "./slides/Story2Commits";
import { Story3Collaboration } from "./slides/Story3Collaboration";
import { Story4LanguagesAndRepos } from "./slides/Story4LanguagesAndRepos";
import { Story5RhythmAndStars } from "./slides/Story5RhythmAndStars";
import { Story6Summary } from "./slides/Story6Summary";

const STORY_LABELS = [
  "Identity & Year",
  "Commit & Code Activity",
  "Collaboration",
  "Languages & Repositories",
  "Rhythm & Star Impact",
  "Summary & Methodology",
] as const;

interface StoryPlayerProps {
  report: AnnualReplayReport;
  onExit: () => void;
}

export function StoryPlayer({ report, onExit }: StoryPlayerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [autoplay, setAutoplay] = useState(false);
  const [methodologyOpen, setMethodologyOpen] = useState(false);
  const prefersReduced = useReducedMotion();
  const touchStartX = useRef<number | null>(null);
  const touchStartedInChart = useRef(false);

  const goNext = useCallback(() => {
    setCurrentIndex((i) => Math.min(STORY_LABELS.length - 1, i + 1));
  }, []);

  const goPrev = useCallback(() => {
    setCurrentIndex((i) => Math.max(0, i - 1));
  }, []);

  const handleReplay = useCallback(() => {
    setAutoplay(false);
    setCurrentIndex(0);
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (methodologyOpen) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      } else if (e.key === "Home") {
        e.preventDefault();
        setCurrentIndex(0);
      } else if (e.key === "End") {
        e.preventDefault();
        setCurrentIndex(STORY_LABELS.length - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goNext, goPrev, methodologyOpen]);

  const isLastSlide = currentIndex >= STORY_LABELS.length - 1;
  const isAutoplayActive = autoplay && !methodologyOpen && !isLastSlide;

  // Optional silent autoplay
  useEffect(() => {
    if (!isAutoplayActive) return;
    const timer = setTimeout(() => {
      setCurrentIndex((prev) => {
        const next = Math.min(STORY_LABELS.length - 1, prev + 1);
        if (next >= STORY_LABELS.length - 1) {
          setAutoplay(false);
        }
        return next;
      });
    }, 7000);
    return () => clearTimeout(timer);
  }, [isAutoplayActive, currentIndex]);

  const handleTouchStart = (e: React.TouchEvent) => {
    const target = e.target as HTMLElement | null;
    touchStartedInChart.current = Boolean(
      target?.closest(".recharts-wrapper")
    );
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartedInChart.current || touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? null;
    if (endX === null) return;
    const delta = endX - touchStartX.current;
    if (Math.abs(delta) > 56) {
      if (delta < 0) goNext();
      else goPrev();
    }
    touchStartX.current = null;
  };

  const renderSlide = () => {
    switch (currentIndex) {
      case 0:
        return <Story1Identity report={report} />;
      case 1:
        return <Story2Commits report={report} />;
      case 2:
        return <Story3Collaboration report={report} />;
      case 3:
        return <Story4LanguagesAndRepos report={report} />;
      case 4:
        return <Story5RhythmAndStars report={report} />;
      case 5:
        return (
          <Story6Summary
            report={report}
            onReplay={handleReplay}
            onOpenMethodology={() => setMethodologyOpen(true)}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div
      className="min-h-screen bg-[radial-gradient(ellipse_at_top,_rgba(139,92,246,0.16),_transparent_55%)] px-4 py-6 sm:px-8 sm:py-8"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        {/* Top bar */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="font-semibold tracking-tight text-white">
              GitHub Replay
            </span>
            <span className="font-mono text-xs text-violet-300">
              @{report.username} • {report.selectedYear}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMethodologyOpen(true)}
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Methodology</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={onExit}
              aria-label="Exit to landing page"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>New Search</span>
            </Button>
          </div>
        </header>

        <StoryProgress
          total={STORY_LABELS.length}
          currentIndex={currentIndex}
          labels={STORY_LABELS}
          onSelect={(idx) => {
            setAutoplay(false);
            setCurrentIndex(idx);
          }}
        />

        <main
          aria-label={`Story ${currentIndex + 1} of ${STORY_LABELS.length}: ${
            STORY_LABELS[currentIndex]
          }`}
          className="rounded-[var(--radius-xl)] border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 p-6 shadow-2xl sm:p-10"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIndex}
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: prefersReduced ? 0 : 0.25 }}
            >
              {renderSlide()}
            </motion.div>
          </AnimatePresence>

          <div className="mt-8">
            <StoryNavigation
              currentIndex={currentIndex}
              total={STORY_LABELS.length}
              autoplay={autoplay}
              onPrev={goPrev}
              onNext={goNext}
              onReplay={handleReplay}
              onToggleAutoplay={() => setAutoplay((p) => !p)}
            />
          </div>
        </main>
      </div>

      <DataMethodologyDrawer
        open={methodologyOpen}
        onClose={() => setMethodologyOpen(false)}
        methodology={report.methodology}
        warnings={report.warnings}
      />
    </div>
  );
}
