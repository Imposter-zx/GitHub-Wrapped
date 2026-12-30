import type { CollectedMetric, DataStatus } from "@/lib/github/completeness";
import type { AnalyticsMetric, MetricPeriod } from "../types";

export function isAvailableStatus(status: DataStatus): boolean {
  return status === "verified" || status === "zero" || status === "incomplete";
}

export function toAnalyticsMetric<T, S>(
  collected: CollectedMetric<S>,
  value: T,
  period: MetricPeriod,
  overrides?: {
    status?: DataStatus;
    source?: string;
    definition?: string;
    limitation?: string | null;
    warnings?: string[];
  }
): AnalyticsMetric<T> {
  return {
    value,
    status: overrides?.status ?? collected.status,
    source: overrides?.source ?? collected.source,
    definition: overrides?.definition ?? collected.definition,
    period,
    completeness: {
      inspectedCount: collected.inspectedCount,
      skippedCount: collected.skippedCount,
      paginationComplete: collected.paginationComplete,
      rateLimitComplete: collected.rateLimitComplete,
    },
    limitation:
      overrides?.limitation !== undefined
        ? overrides.limitation
        : collected.limitation ?? null,
    warnings: overrides?.warnings ?? collected.warnings,
  };
}

export function computeOverallDataQuality(
  statuses: readonly DataStatus[]
): "complete" | "partial" | "limited" {
  const usableCount = statuses.filter(isAvailableStatus).length;
  if (usableCount === 0) return "limited";

  const allComplete = statuses.every(
    (s) => s === "verified" || s === "zero"
  );
  return allComplete ? "complete" : "partial";
}
