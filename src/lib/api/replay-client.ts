import { z } from "zod";
import {
  annualReplayReportSchema,
  type AnnualReplayReport,
} from "@/lib/analytics/types";

export const usernameInputSchema = z
  .string()
  .trim()
  .min(1, "Enter a GitHub username.")
  .max(39, "GitHub usernames cannot exceed 39 characters.")
  .regex(
    /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/,
    "Use letters, numbers, or single hyphens (cannot start or end with a hyphen)."
  );

export function normalizeUsernameInput(raw: string): string {
  const trimmed = raw.trim();
  const withoutUrl = trimmed
    .replace(/^https?:\/\/(www\.)?github\.com\//i, "")
    .replace(/^github\.com\//i, "")
    .replace(/^@/, "");
  const firstSegment = withoutUrl.split("/")[0] ?? "";
  return firstSegment.trim();
}

export function safeHttpsUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function getSupportedYears(
  currentYear: number = new Date().getUTCFullYear()
): number[] {
  const years: number[] = [];
  for (let y = currentYear; y >= 2008; y--) {
    years.push(y);
  }
  return years;
}

export type ReplayApiErrorKind =
  | "validation"
  | "not_found"
  | "payload_too_large"
  | "rate_limited"
  | "unavailable"
  | "network"
  | "aborted";

export class ReplayApiError extends Error {
  constructor(
    public readonly kind: ReplayApiErrorKind,
    public readonly status: number,
    message: string,
    public readonly retryAfterSeconds?: number
  ) {
    super(message);
    this.name = "ReplayApiError";
  }
}

export async function fetchAnnualReplay(params: {
  username: string;
  year: number;
  signal?: AbortSignal;
}): Promise<AnnualReplayReport> {
  let response: Response;
  try {
    response = await fetch("/api/replay", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: params.username,
        year: params.year,
      }),
      signal: params.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new ReplayApiError("aborted", 0, "Request was cancelled.");
    }
    throw new ReplayApiError(
      "network",
      0,
      "Unable to reach the GitHub Replay server. Check your connection and try again."
    );
  }

  if (!response.ok) {
    let serverMessage = "Unable to generate GitHub Replay.";
    let retryAfterSeconds: number | undefined;
    try {
      const errBody = (await response.json()) as {
        error?: string;
        retryAfterSeconds?: number;
      };
      if (errBody.error) serverMessage = errBody.error;
      if (typeof errBody.retryAfterSeconds === "number") {
        retryAfterSeconds = errBody.retryAfterSeconds;
      }
    } catch {
      // ignore non-json error body
    }

    const retryHeader = response.headers.get("retry-after");
    if (!retryAfterSeconds && retryHeader) {
      const parsed = Number.parseInt(retryHeader, 10);
      if (Number.isFinite(parsed)) retryAfterSeconds = parsed;
    }

    if (response.status === 400) {
      throw new ReplayApiError("validation", 400, serverMessage);
    }
    if (response.status === 404) {
      throw new ReplayApiError("not_found", 404, serverMessage);
    }
    if (response.status === 413) {
      throw new ReplayApiError("payload_too_large", 413, serverMessage);
    }
    if (response.status === 429) {
      throw new ReplayApiError(
        "rate_limited",
        429,
        serverMessage,
        retryAfterSeconds
      );
    }
    throw new ReplayApiError("unavailable", response.status, serverMessage);
  }

  const rawJson: unknown = await response.json();
  const parsed = annualReplayReportSchema.safeParse(rawJson);
  if (!parsed.success) {
    throw new ReplayApiError(
      "unavailable",
      500,
      "Received an unexpected report format from the server."
    );
  }

  return parsed.data;
}
