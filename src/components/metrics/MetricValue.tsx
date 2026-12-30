"use client";

import type { DataStatus } from "@/lib/github/completeness";
import { StatusIndicator } from "@/components/ui/StatusIndicator";
import { AnimatedCounter } from "./AnimatedCounter";

interface MetricValueProps {
  label: string;
  value: number | string | null;
  status: DataStatus;
  subtext?: string | null;
  animate?: boolean;
  size?: "md" | "lg" | "xl";
}

const VALUE_SIZE_CLASSES = {
  md: "text-2xl sm:text-3xl font-bold tracking-tight",
  lg: "text-4xl sm:text-5xl font-bold tracking-tight",
  xl: "text-5xl sm:text-7xl font-extrabold tracking-tight",
};

export function MetricValue({
  label,
  value,
  status,
  subtext,
  animate = true,
  size = "lg",
}: MetricValueProps) {
  const isUnavailable =
    status === "unavailable" ||
    status === "rate_limited" ||
    status === "pending" ||
    value === null;

  const fallbackText =
    status === "rate_limited"
      ? "Rate limited"
      : status === "pending"
        ? "Pending"
        : "Unavailable";

  const explanation =
    status === "rate_limited"
      ? "GitHub API quotas prevented complete collection."
      : status === "incomplete"
        ? "Observed partial data; full range could not be collected."
        : status === "zero"
          ? "Verified 0 matching public records."
          : subtext;

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
          {label}
        </p>
        {status !== "verified" && <StatusIndicator status={status} />}
      </div>

      <div className={VALUE_SIZE_CLASSES[size]}>
        {isUnavailable ? (
          <span className="text-zinc-400 text-2xl sm:text-3xl font-semibold">
            {fallbackText}
          </span>
        ) : typeof value === "number" && animate ? (
          <AnimatedCounter value={value} />
        ) : (
          <span>
            {typeof value === "number" ? value.toLocaleString("en-US") : value}
          </span>
        )}
      </div>

      {explanation && (
        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
          {explanation}
        </p>
      )}
    </div>
  );
}
