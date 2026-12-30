import type { PublicYearDataset } from "@/lib/github/collect-year";
import type { AnnualReplayReport, MetricPeriod } from "./types";
import { isAvailableStatus, toAnalyticsMetric } from "./utils/completeness";

export function analyzeLanguages(
  dataset: PublicYearDataset,
  period: MetricPeriod
): AnnualReplayReport["languages"] {
  const { languages: collected } = dataset;
  const available = isAvailableStatus(collected.status);
  const { languages, totalBytes } = collected.value;

  const dominant =
    available && languages.length > 0 ? languages[0].language : null;

  // Normalized Shannon entropy (0..1) across detected languages
  let diversityIndex: number | null = null;
  if (available && totalBytes > 0) {
    if (languages.length === 1) {
      diversityIndex = 0;
    } else {
      let entropy = 0;
      for (const entry of languages) {
        if (entry.bytes <= 0) continue;
        const p = entry.bytes / totalBytes;
        entropy -= p * Math.log2(p);
      }
      const maxEntropy = Math.log2(languages.length);
      diversityIndex =
        maxEntropy > 0 ? Math.round((entropy / maxEntropy) * 100) / 100 : 0;
    }
  }

  return {
    label: "Current language distribution of inspected public repositories.",
    dominantLanguage: toAnalyticsMetric(collected, dominant, period, {
      status:
        !available
          ? collected.status
          : dominant === null
            ? "zero"
            : collected.status,
      definition:
        "Current language distribution of inspected public repositories (weighted by byte count on default branches; not coding hours).",
    }),
    totalBytes,
    detectedLanguagesCount: languages.length,
    diversityIndex,
    distribution: toAnalyticsMetric(collected, languages, period, {
      definition:
        "Current language distribution of inspected public repositories (byte counts aggregated across inspected repos).",
    }),
  };
}
