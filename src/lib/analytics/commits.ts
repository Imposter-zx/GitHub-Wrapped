import type { PublicYearDataset } from "@/lib/github/collect-year";
import type { AnnualReplayReport, MetricPeriod } from "./types";
import { isAvailableStatus, toAnalyticsMetric } from "./utils/completeness";
import {
  addUtcDays,
  getUtcDateKey,
  getUtcMonthIndex,
  getUtcWeekdayIndex,
  isTimestampInWindow,
  MONTH_NAMES,
  WEEKDAY_NAMES,
} from "./utils/dates";

export function analyzeCommitActivity(
  dataset: PublicYearDataset,
  period: MetricPeriod
): AnnualReplayReport["commitActivity"] {
  const { commits: collected } = dataset;
  const available = isAvailableStatus(collected.status);

  // Deduplicate by SHA and strictly filter by UTC authorDate within period
  const uniqueBySha = new Map<string, (typeof collected.value.commits)[number]>();
  for (const commit of collected.value.commits) {
    if (!uniqueBySha.has(commit.sha) && isTimestampInWindow(commit.authorDate, period)) {
      uniqueBySha.set(commit.sha, commit);
    }
  }
  const qualifying = Array.from(uniqueBySha.values());

  const monthCounts = new Array<number>(12).fill(0);
  const weekdayCounts = new Array<number>(7).fill(0);
  const dailyMap = new Map<string, number>();
  const repoCounts = new Map<string, number>();

  for (const commit of qualifying) {
    const mIdx = getUtcMonthIndex(commit.authorDate);
    if (mIdx !== null) monthCounts[mIdx] += 1;

    const wIdx = getUtcWeekdayIndex(commit.authorDate);
    if (wIdx !== null) weekdayCounts[wIdx] += 1;

    const dayKey = getUtcDateKey(commit.authorDate);
    if (dayKey) dailyMap.set(dayKey, (dailyMap.get(dayKey) ?? 0) + 1);

    repoCounts.set(
      commit.repositoryFullName,
      (repoCounts.get(commit.repositoryFullName) ?? 0) + 1
    );
  }

  const monthlyDistribution = MONTH_NAMES.map((month, idx) => ({
    month,
    monthIndex: idx + 1,
    commits: monthCounts[idx],
  }));

  const weekdayDistribution = WEEKDAY_NAMES.map((weekday, idx) => ({
    weekday,
    weekdayIndex: idx,
    commits: weekdayCounts[idx],
  }));

  const activeMonths = monthlyDistribution.filter((m) => m.commits > 0);
  const mostActiveMonth =
    activeMonths.length > 0
      ? [...activeMonths].sort((a, b) => b.commits - a.commits)[0]
      : null;

  const leastActiveMonth =
    collected.status === "verified" && activeMonths.length > 1
      ? [...activeMonths].sort((a, b) => a.commits - b.commits)[0]
      : null;

  const averageCommitsPerActiveMonth =
    available && activeMonths.length > 0
      ? Math.round((qualifying.length / activeMonths.length) * 10) / 10
      : available
        ? 0
        : null;

  const activeWeekdays = weekdayDistribution.filter((w) => w.commits > 0);
  const mostActiveWeekday =
    activeWeekdays.length > 0
      ? [...activeWeekdays].sort((a, b) => b.commits - a.commits)[0]
      : null;

  const dailyActivity = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, commits]) => ({ date, commits }));

  const topRepositoriesByCommits = Array.from(repoCounts.entries())
    .map(([repositoryFullName, commits]) => ({ repositoryFullName, commits }))
    .sort((a, b) => b.commits - a.commits)
    .slice(0, 10);

  // Observed Public Commit Streak (UTC consecutive calendar days)
  let longestDays = 0;
  let longestStart: string | null = null;
  let longestEnd: string | null = null;

  if (dailyActivity.length > 0) {
    let runDays = 1;
    let runStart = dailyActivity[0].date;
    let prevDate = dailyActivity[0].date;
    longestDays = 1;
    longestStart = runStart;
    longestEnd = runStart;

    for (let i = 1; i < dailyActivity.length; i++) {
      const current = dailyActivity[i].date;
      if (addUtcDays(prevDate, 1) === current) {
        runDays += 1;
      } else {
        runDays = 1;
        runStart = current;
      }
      if (runDays > longestDays) {
        longestDays = runDays;
        longestStart = runStart;
        longestEnd = current;
      }
      prevDate = current;
    }
  }

  const isIncomplete = collected.status === "incomplete";
  const resolvedCountStatus = !available
    ? collected.status
    : qualifying.length === 0 && !isIncomplete
      ? "zero"
      : collected.status;

  const scopeNote =
    "GitHub Search Commits indexes commits on repository default branches only and does not represent every commit across every branch.";

  return {
    label: "Publicly Indexed Authored Commits",
    scopeNote,
    totalCommits: toAnalyticsMetric(
      collected,
      available ? qualifying.length : null,
      period,
      {
        status: resolvedCountStatus,
        definition:
          "Publicly Indexed Authored Commits on repository default branches during the selected UTC period.",
      }
    ),
    monthlyDistribution,
    mostActiveMonth: mostActiveMonth
      ? { month: mostActiveMonth.month, commits: mostActiveMonth.commits }
      : null,
    leastActiveMonth: leastActiveMonth
      ? { month: leastActiveMonth.month, commits: leastActiveMonth.commits }
      : null,
    averageCommitsPerActiveMonth,
    activeDaysCount: toAnalyticsMetric(
      collected,
      available ? dailyActivity.length : null,
      period,
      {
        status: resolvedCountStatus,
        definition:
          "Distinct UTC calendar days with at least one publicly indexed authored commit.",
      }
    ),
    weekdayDistribution,
    mostActiveWeekday: mostActiveWeekday
      ? {
          weekday: mostActiveWeekday.weekday,
          commits: mostActiveWeekday.commits,
        }
      : null,
    dailyActivity,
    distinctRepositoriesCount: toAnalyticsMetric(
      collected,
      available ? repoCounts.size : null,
      period,
      {
        status: resolvedCountStatus,
        definition:
          "Number of distinct public repositories with at least one indexed authored commit in the selected period.",
      }
    ),
    topRepositoriesByCommits,
    streak: toAnalyticsMetric(
      collected,
      available
        ? {
            label: "Observed Public Commit Streak" as const,
            longestDays,
            startDate: longestStart,
            endDate: longestEnd,
            isLowerBound: isIncomplete,
          }
        : null,
      period,
      {
        status: resolvedCountStatus,
        definition:
          "Observed Public Commit Streak: longest consecutive UTC calendar-day run with >= 1 publicly indexed authored commit.",
      }
    ),
  };
}
