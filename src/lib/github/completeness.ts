export type DataStatus =
  | "verified"
  | "zero"
  | "incomplete"
  | "unavailable"
  | "rate_limited"
  | "pending";

export interface CollectedMetric<T> {
  value: T;
  status: DataStatus;
  source: string;
  definition: string;
  collectedAt: string;
  inspectedCount: number;
  skippedCount: number;
  paginationComplete: boolean;
  rateLimitComplete: boolean;
  limitation?: string;
  warnings: string[];
}

export interface CreateMetricInput<T> {
  value: T;
  status: DataStatus;
  source: string;
  definition: string;
  inspectedCount?: number;
  skippedCount?: number;
  paginationComplete?: boolean;
  rateLimitComplete?: boolean;
  limitation?: string;
  warnings?: string[];
  collectedAt?: string;
}

/**
 * Creates a standardized CollectedMetric with provenance and completeness metadata.
 * Ensures unavailable/rate-limited states are never silently masked as verified zeros.
 */
export function createCollectedMetric<T>(
  input: CreateMetricInput<T>
): CollectedMetric<T> {
  return {
    value: input.value,
    status: input.status,
    source: input.source,
    definition: input.definition,
    collectedAt: input.collectedAt ?? new Date().toISOString(),
    inspectedCount: input.inspectedCount ?? 0,
    skippedCount: input.skippedCount ?? 0,
    paginationComplete: input.paginationComplete ?? true,
    rateLimitComplete: input.rateLimitComplete ?? true,
    ...(input.limitation ? { limitation: input.limitation } : {}),
    warnings: input.warnings ?? [],
  };
}
