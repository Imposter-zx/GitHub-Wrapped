import type { MetricPeriod } from "../types";

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

/**
 * Builds consistent UTC boundaries:
 * - Historical year: [YYYY-01-01T00:00:00.000Z, (YYYY+1)-01-01T00:00:00.000Z)
 * - Current year: [YYYY-01-01T00:00:00.000Z, collectedAt]
 */
export function buildCollectionWindow(
  year: number,
  collectedAtIso: string
): MetricPeriod {
  const collectedDate = new Date(collectedAtIso);
  const currentUtcYear = collectedDate.getUTCFullYear();
  const isCurrentYear = year === currentUtcYear;

  return {
    year,
    startUtc: `${year}-01-01T00:00:00.000Z`,
    endUtc: isCurrentYear
      ? collectedDate.toISOString()
      : `${year + 1}-01-01T00:00:00.000Z`,
    scope: isCurrentYear ? "year_to_date" : "full_year",
    timezone: "UTC",
  };
}

export function isTimestampInWindow(
  isoTimestamp: string | null | undefined,
  window: MetricPeriod
): boolean {
  if (!isoTimestamp) return false;
  const ms = Date.parse(isoTimestamp);
  if (Number.isNaN(ms)) return false;
  const startMs = Date.parse(window.startUtc);
  const endMs = Date.parse(window.endUtc);

  if (window.scope === "year_to_date") {
    return ms >= startMs && ms <= endMs;
  }
  return ms >= startMs && ms < endMs;
}

export function getUtcDateKey(isoTimestamp: string): string | null {
  const ms = Date.parse(isoTimestamp);
  if (Number.isNaN(ms)) return null;
  return new Date(ms).toISOString().slice(0, 10);
}

export function getUtcMonthIndex(isoTimestamp: string): number | null {
  const ms = Date.parse(isoTimestamp);
  if (Number.isNaN(ms)) return null;
  return new Date(ms).getUTCMonth(); // 0..11
}

export function getUtcWeekdayIndex(isoTimestamp: string): number | null {
  const ms = Date.parse(isoTimestamp);
  if (Number.isNaN(ms)) return null;
  return new Date(ms).getUTCDay(); // 0..6
}

export function addUtcDays(yyyyMmDd: string, days: number): string {
  const date = new Date(`${yyyyMmDd}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
