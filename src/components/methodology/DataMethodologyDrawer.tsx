"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import type { MethodologyEntry } from "@/lib/analytics/types";
import { StatusIndicator } from "@/components/ui/StatusIndicator";

interface DataMethodologyDrawerProps {
  open: boolean;
  onClose: () => void;
  methodology: MethodologyEntry[];
  warnings: string[];
}

export function DataMethodologyDrawer({
  open,
  onClose,
  methodology,
  warnings,
}: DataMethodologyDrawerProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="methodology-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-xl flex-col border-l border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4">
          <div>
            <h2
              id="methodology-drawer-title"
              className="text-lg font-semibold tracking-tight"
            >
              Data Methodology & Completeness
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Exact sources, UTC periods, and limitations for every metric.
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close Data Methodology & Completeness drawer"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-violet-400 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {warnings.length > 0 && (
            <section
              aria-label="Collection warnings"
              className="rounded-[var(--radius-md)] border border-amber-500/30 bg-amber-500/10 p-4"
            >
              <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                Collection Warnings
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-amber-100/90">
                {warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </section>
          )}

          <div className="space-y-4">
            {methodology.map((entry) => (
              <article
                key={entry.metricId}
                className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-white">
                    {entry.name}
                  </h3>
                  <StatusIndicator status={entry.completenessState} />
                </div>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {entry.definition}
                </p>
                <dl className="grid grid-cols-1 gap-1.5 border-t border-[var(--border-subtle)] pt-2.5 text-xs">
                  <div>
                    <dt className="inline font-medium text-[var(--text-muted)]">
                      Calculation:{" "}
                    </dt>
                    <dd className="inline text-[var(--text-secondary)]">
                      {entry.calculation}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline font-medium text-[var(--text-muted)]">
                      Source:{" "}
                    </dt>
                    <dd className="inline font-mono text-[11px] text-violet-300">
                      {entry.dataSource}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline font-medium text-[var(--text-muted)]">
                      Period:{" "}
                    </dt>
                    <dd className="inline text-[var(--text-secondary)]">
                      {entry.timePeriod}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline font-medium text-[var(--text-muted)]">
                      Scope:{" "}
                    </dt>
                    <dd className="inline text-[var(--text-secondary)]">
                      {entry.scope}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline font-medium text-[var(--text-muted)]">
                      Limitations:{" "}
                    </dt>
                    <dd className="inline text-amber-200/80">
                      {entry.knownLimitations}
                    </dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
