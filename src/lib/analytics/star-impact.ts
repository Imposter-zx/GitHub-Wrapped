import type { PublicYearDataset } from "@/lib/github/collect-year";
import type { AnnualReplayReport, MetricPeriod } from "./types";
import { toAnalyticsMetric } from "./utils/completeness";

export function analyzeStarImpact(
  dataset: PublicYearDataset,
  period: MetricPeriod
): AnnualReplayReport["starImpact"] {
  const { starHistory: collected } = dataset;

  return {
    label: "Stars added to inspected owned public repositories.",
    starsAddedInYear: toAnalyticsMetric(
      collected,
      collected.value.totalStarsAddedInYear,
      period,
      {
        definition:
          "Stars added to inspected owned public repositories during the selected year (excludes forks; does not represent personally earned developer stars).",
      }
    ),
    currentOwnedNonForkStarsSnapshot:
      collected.value.currentOwnedNonForkStarsSnapshot,
    hasBoundaryUncertainty: collected.value.hasBoundaryUncertainty,
    perRepository: collected.value.repos.map((r) => ({
      repositoryFullName: r.repositoryFullName,
      starsAddedInYear: r.starsAddedInYear,
      currentStargazersSnapshot: r.currentStargazersSnapshot,
      status: r.status,
      boundaryUncertain: r.boundaryUncertain,
      limitation: r.limitation ?? null,
    })),
  };
}
