import { z } from "zod";
import { APP_CONFIG } from "@/lib/config";

export const replayRequestSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, "GitHub username is required.")
    .max(39, "GitHub usernames cannot exceed 39 characters.")
    .regex(
      /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/,
      "Invalid GitHub username format."
    ),
  year: z.coerce
    .number()
    .int()
    .min(APP_CONFIG.github.minYear)
    .max(new Date().getUTCFullYear()),
});

export type ReplayRequestInput = z.infer<typeof replayRequestSchema>;

/**
 * Per-client sliding-window throttler to prevent visitors from triggering
 * unlimited upstream GitHub API calls.
 */
export class ClientThrottleGuard {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly maxRequests: number = 10,
    private readonly windowMs: number = 60_000
  ) {}

  check(clientId: string, nowMs: number = Date.now()): {
    allowed: boolean;
    retryAfterSeconds: number;
  } {
    const cutoff = nowMs - this.windowMs;
    const recent = (this.hits.get(clientId) ?? []).filter((t) => t > cutoff);

    if (recent.length >= this.maxRequests) {
      const oldest = recent[0];
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((oldest + this.windowMs - nowMs) / 1000)
      );
      this.hits.set(clientId, recent);
      return { allowed: false, retryAfterSeconds };
    }

    recent.push(nowMs);
    this.hits.set(clientId, recent);
    return { allowed: true, retryAfterSeconds: 0 };
  }
}

/**
 * Bounds the number of concurrent full-year collection pipelines executing
 * on the server at any moment.
 */
export class ConcurrencySemaphore {
  private active = 0;

  constructor(private readonly maxConcurrent: number = 3) {}

  async tryAcquire<T>(fn: () => Promise<T>): Promise<
    | { acquired: true; result: T }
    | { acquired: false }
  > {
    if (this.active >= this.maxConcurrent) {
      return { acquired: false };
    }
    this.active += 1;
    try {
      const result = await fn();
      return { acquired: true, result };
    } finally {
      this.active -= 1;
    }
  }
}

/**
 * Resolves a rate-limit client key without blindly trusting arbitrary X-Forwarded-For headers.
 * Only reads forwarded proxy headers when TRUST_PROXY_HEADERS=true is explicitly configured
 * in a trusted reverse-proxy environment.
 */
export function resolveTrustedClientKey(
  headers: Headers,
  options?: { trustProxyHeaders?: boolean }
): string {
  const trustProxy =
    options?.trustProxyHeaders ?? process.env.TRUST_PROXY_HEADERS === "true";

  if (!trustProxy) {
    return "local-client";
  }

  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return `ip:${realIp}`;

  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    // Use the rightmost proxy-appended IP rather than the spoofable leftmost client header
    const rightmost = parts[parts.length - 1];
    if (rightmost) return `ip:${rightmost}`;
  }

  return "trusted-proxy-unknown";
}

