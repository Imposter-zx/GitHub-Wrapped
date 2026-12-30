import { NextResponse } from "next/server";
import { generateAnnualReplayReport } from "@/lib/analytics";
import {
  ClientThrottleGuard,
  ConcurrencySemaphore,
  replayRequestSchema,
  resolveTrustedClientKey,
} from "@/lib/github/abuse-protection";
import { collectPublicGitHubYear } from "@/lib/github/collect-year";
import { logServerEvent } from "@/lib/observability/logger";

const MAX_REQUEST_BYTES = 2048;

// Modular in-memory guards for local/single-instance runtime.
// Multi-instance production deployments should swap in a shared Redis/KV adapter.
const clientThrottle = new ClientThrottleGuard(12, 60_000);
const targetThrottle = new ClientThrottleGuard(6, 60_000);
const reportSemaphore = new ConcurrencySemaphore(3);

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  const startedAt = Date.now();

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    return NextResponse.json(
      { error: "Request body exceeds maximum allowed size." },
      { status: 413, headers: { "X-Request-Id": requestId } }
    );
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return NextResponse.json(
      { error: "Unable to read request body." },
      { status: 400, headers: { "X-Request-Id": requestId } }
    );
  }

  if (rawText.length > MAX_REQUEST_BYTES) {
    return NextResponse.json(
      { error: "Request body exceeds maximum allowed size." },
      { status: 413, headers: { "X-Request-Id": requestId } }
    );
  }

  let jsonBody: unknown;
  try {
    jsonBody = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400, headers: { "X-Request-Id": requestId } }
    );
  }

  const parsed = replayRequestSchema.safeParse(jsonBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid replay request parameters.",
        details: parsed.error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400, headers: { "X-Request-Id": requestId } }
    );
  }

  const { username, year } = parsed.data;
  const clientKey = resolveTrustedClientKey(request.headers);
  const clientCheck = clientThrottle.check(clientKey);
  if (!clientCheck.allowed) {
    logServerEvent(
      "warn",
      "replay.client_throttled",
      { username, year, retryAfterSeconds: clientCheck.retryAfterSeconds },
      requestId
    );
    return NextResponse.json(
      {
        error: "Too many replay requests from this client. Please retry shortly.",
        retryAfterSeconds: clientCheck.retryAfterSeconds,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(clientCheck.retryAfterSeconds),
          "X-Request-Id": requestId,
        },
      }
    );
  }

  const targetKey = `target:${username.toLowerCase()}:${year}`;
  const targetCheck = targetThrottle.check(targetKey);
  if (!targetCheck.allowed) {
    logServerEvent(
      "warn",
      "replay.target_throttled",
      { username, year, retryAfterSeconds: targetCheck.retryAfterSeconds },
      requestId
    );
    return NextResponse.json(
      {
        error: `Too many requests for ${username} (${year}). Please retry shortly.`,
        retryAfterSeconds: targetCheck.retryAfterSeconds,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(targetCheck.retryAfterSeconds),
          "X-Request-Id": requestId,
        },
      }
    );
  }

  try {
    const acquired = await reportSemaphore.tryAcquire(async () => {
      const dataset = await collectPublicGitHubYear(username, year);

      if (dataset.profile.value.notFound) {
        return { kind: "not_found" as const };
      }

      const allRateLimited =
        dataset.profile.status === "rate_limited" &&
        dataset.repositories.status === "rate_limited" &&
        dataset.commits.status === "rate_limited" &&
        dataset.issuesAndPRs.status === "rate_limited";

      if (allRateLimited) {
        return { kind: "rate_limited" as const };
      }

      const allUnavailable =
        dataset.profile.status === "unavailable" &&
        dataset.repositories.status === "unavailable" &&
        dataset.commits.status === "unavailable" &&
        dataset.issuesAndPRs.status === "unavailable";

      if (allUnavailable) {
        return { kind: "unavailable" as const };
      }

      const report = generateAnnualReplayReport(dataset);
      return {
        kind: "ok" as const,
        cacheHit: dataset.cacheHit,
        report,
      };
    });

    if (!acquired.acquired) {
      logServerEvent("warn", "replay.concurrency_saturated", { username, year }, requestId);
      return NextResponse.json(
        {
          error:
            "Server is currently processing maximum concurrent reports. Please retry shortly.",
        },
        {
          status: 503,
          headers: { "Retry-After": "5", "X-Request-Id": requestId },
        }
      );
    }

    const durationMs = Date.now() - startedAt;

    if (acquired.result.kind === "not_found") {
      logServerEvent("info", "replay.not_found", { username, year, durationMs }, requestId);
      return NextResponse.json(
        { error: `GitHub user "${username}" was not found.` },
        { status: 404, headers: { "X-Request-Id": requestId } }
      );
    }

    if (acquired.result.kind === "rate_limited") {
      logServerEvent("warn", "replay.upstream_rate_limited", { username, year, durationMs }, requestId);
      return NextResponse.json(
        {
          error:
            "GitHub public API rate limit exhausted before any report data could be collected.",
        },
        {
          status: 429,
          headers: { "Retry-After": "60", "X-Request-Id": requestId },
        }
      );
    }

    if (acquired.result.kind === "unavailable") {
      logServerEvent("error", "replay.upstream_unavailable", { username, year, durationMs }, requestId);
      return NextResponse.json(
        {
          error:
            "Unable to collect public GitHub data for this account at the moment.",
        },
        { status: 503, headers: { "X-Request-Id": requestId } }
      );
    }

    const { report, cacheHit } = acquired.result;
    logServerEvent(
      "info",
      "replay.completed",
      {
        username,
        year,
        durationMs,
        cacheHit,
        overallDataQuality: report.overallDataQuality,
        warningsCount: report.warnings.length,
      },
      requestId
    );

    return NextResponse.json(report, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
        "X-Request-Id": requestId,
      },
    });
  } catch {
    logServerEvent(
      "error",
      "replay.unhandled_error",
      { username, year, durationMs: Date.now() - startedAt },
      requestId
    );
    return NextResponse.json(
      { error: "An unexpected error occurred while generating the report." },
      { status: 500, headers: { "X-Request-Id": requestId } }
    );
  }
}
