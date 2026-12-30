export interface DateRange {
  start: string; // YYYY-MM-DD
  end: string; // YYYY-MM-DD
  granularity: "year" | "month" | "week" | "day";
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInYear(year: number): number {
  return isLeapYear(year) ? 366 : 365;
}

export function toUtcIsoTimestamp(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

export function toUtcDateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function parseUtcDate(yyyyMmDd: string): Date {
  return new Date(`${yyyyMmDd}T00:00:00.000Z`);
}

export function getYearDateRange(year: number): DateRange {
  return {
    start: `${year}-01-01`,
    end: `${year}-12-31`,
    granularity: "year",
  };
}

/**
 * Splits a date range down the hierarchy: year -> month -> week -> day.
 * Returns null if the range is already a single day (prevents infinite subdivision).
 */
export function subdivideDateRange(range: DateRange): DateRange[] | null {
  if (range.start >= range.end) {
    return null;
  }

  const startDate = parseUtcDate(range.start);
  const endDate = parseUtcDate(range.end);

  if (range.granularity === "year") {
    const year = startDate.getUTCFullYear();
    const months: DateRange[] = [];
    for (let m = 0; m < 12; m++) {
      const mStart = new Date(Date.UTC(year, m, 1));
      const mEnd = new Date(Date.UTC(year, m + 1, 0));
      months.push({
        start: toUtcDateString(mStart),
        end: toUtcDateString(mEnd),
        granularity: "month",
      });
    }
    return months;
  }

  if (range.granularity === "month") {
    const weeks: DateRange[] = [];
    let cursor = new Date(startDate);
    while (cursor <= endDate) {
      const chunkEnd = new Date(cursor);
      chunkEnd.setUTCDate(chunkEnd.getUTCDate() + 6);
      const boundedEnd = chunkEnd <= endDate ? chunkEnd : endDate;
      weeks.push({
        start: toUtcDateString(cursor),
        end: toUtcDateString(boundedEnd),
        granularity: "week",
      });
      cursor = new Date(boundedEnd);
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return weeks.length > 1 ? weeks : null;
  }

  if (range.granularity === "week") {
    const days: DateRange[] = [];
    const cursor = new Date(startDate);
    while (cursor <= endDate) {
      const iso = toUtcDateString(cursor);
      days.push({ start: iso, end: iso, granularity: "day" });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return days.length > 1 ? days : null;
  }

  return null;
}

export interface StarHistoryWeekMapping {
  weekStartUtc: string;
  starsInTargetYear: number;
  dailyStarsInTargetYear: Array<{ date: string; count: number }>;
  overlapsYearBoundary: boolean;
  hasDaysInTargetYear: boolean;
  isCompletelyBeforeTargetYear: boolean;
}

/**
 * Normalizes a GitHub stargazers/history weekly record (`week` Unix seconds + 7 Sunday-start `days`)
 * into daily counts for `targetYear`.
 *
 * Because GitHub notes week/day boundaries are not guaranteed to align with UTC,
 * any week overlapping Jan 1 or Dec 31 of `targetYear` is flagged with `overlapsYearBoundary: true`.
 */
export function mapStarHistoryWeekToYear(
  weekUnixSeconds: number,
  days: readonly number[],
  targetYear: number
): StarHistoryWeekMapping {
  const weekStart = new Date(weekUnixSeconds * 1000);
  const weekStartUtc = toUtcDateString(weekStart);

  let starsInTargetYear = 0;
  let daysInTarget = 0;
  let daysOutsideTarget = 0;
  let allDaysBeforeTarget = true;
  const dailyStarsInTargetYear: Array<{ date: string; count: number }> = [];

  for (let i = 0; i < 7; i++) {
    const dayDate = new Date(weekStart);
    dayDate.setUTCDate(weekStart.getUTCDate() + i);
    const dayYear = dayDate.getUTCFullYear();
    const count = days[i] ?? 0;

    if (dayYear >= targetYear) {
      allDaysBeforeTarget = false;
    }

    if (dayYear === targetYear) {
      daysInTarget += 1;
      starsInTargetYear += count;
      dailyStarsInTargetYear.push({
        date: toUtcDateString(dayDate),
        count,
      });
    } else {
      daysOutsideTarget += 1;
    }
  }

  return {
    weekStartUtc,
    starsInTargetYear,
    dailyStarsInTargetYear,
    overlapsYearBoundary: daysInTarget > 0 && daysOutsideTarget > 0,
    hasDaysInTargetYear: daysInTarget > 0,
    isCompletelyBeforeTargetYear: allDaysBeforeTarget,
  };
}
