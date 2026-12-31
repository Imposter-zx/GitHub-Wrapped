"use client";

import {
  ArrowLeft,
  ArrowRight,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/Button";

interface StoryNavigationProps {
  currentIndex: number;
  total: number;
  autoplay: boolean;
  onPrev: () => void;
  onNext: () => void;
  onReplay: () => void;
  onToggleAutoplay: () => void;
}

export function StoryNavigation({
  currentIndex,
  total,
  autoplay,
  onPrev,
  onNext,
  onReplay,
  onToggleAutoplay,
}: StoryNavigationProps) {
  const isFirst = currentIndex === 0;
  const isLast = currentIndex === total - 1;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-5">
      <div className="flex items-center gap-2.5">
        <Button
          variant="secondary"
          size="md"
          onClick={onPrev}
          disabled={isFirst}
          aria-label="Previous story"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Previous</span>
        </Button>

        {!isLast ? (
          <Button
            variant="primary"
            size="md"
            onClick={onNext}
            aria-label="Next story"
          >
            <span>Next</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        ) : (
          <Button
            variant="primary"
            size="md"
            onClick={onReplay}
            aria-label="Replay from Story 1"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Replay</span>
          </Button>
        )}
      </div>

      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggleAutoplay}
          aria-pressed={autoplay}
          aria-label={autoplay ? "Pause autoplay" : "Start autoplay"}
        >
          {autoplay ? (
            <>
              <Pause className="h-4 w-4" aria-hidden="true" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Autoplay</span>
            </>
          )}
        </Button>
        <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
          {currentIndex + 1} / {total}
        </span>
      </div>
    </div>
  );
}
