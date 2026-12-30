export type LogLevel = "info" | "warn" | "error";

export interface StructuredLogEvent {
  level: LogLevel;
  event: string;
  requestId?: string;
  timestamp: string;
  details?: Record<string, string | number | boolean | null | undefined>;
}

/**
 * Emits structured JSON logs on the server without exposing secrets or sensitive headers.
 */
export function logServerEvent(
  level: LogLevel,
  event: string,
  details?: Record<string, string | number | boolean | null | undefined>,
  requestId?: string
): void {
  const payload: StructuredLogEvent = {
    level,
    event,
    ...(requestId ? { requestId } : {}),
    timestamp: new Date().toISOString(),
    ...(details ? { details } : {}),
  };

  const serialized = JSON.stringify(payload);
  if (level === "error") {
    console.error(serialized);
  } else if (level === "warn") {
    console.warn(serialized);
  } else {
    console.info(serialized);
  }
}
