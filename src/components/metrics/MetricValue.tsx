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
  accentColor?: string;
}

const VALUE_SIZE_CLASSES = {
  md: "text-2xl sm:text-3xl font-bold tracking-tight tabular-nums",
  lg: "text-4xl sm:text-5xl font-extrabold tracking-tight tabular-nums",
  xl: "text-5xl sm:text-7xl lg:text-8xl font-extrabold tracking-[-0.04em] tabular-nums",
};

export function MetricValue({
  label,
  value,
  status,
  subtext,
  animate = true,
  size = "lg",
  accentColor,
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
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--text-muted)]">
          {label}
        </p>
        {status !== "verified" && <StatusIndicator status={status} />}
      </div>

      <div
        className={VALUE_SIZE_CLASSES[size]}
        style={!isUnavailable && accentColor ? { color: accentColor } : undefined}
      >
        {isUnavailable ? (
          <span className="text-2xl sm:text-3xl font-semibold text-[#929CAA]">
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
