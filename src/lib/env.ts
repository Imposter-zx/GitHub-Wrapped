import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  GITHUB_TOKEN: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  GITHUB_API_BASE_URL: z
    .string()
    .url()
    .default("https://api.github.com"),
  GITHUB_API_VERSION: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD")
    .default("2026-03-10"),
  CACHE_TTL_SECONDS: z.coerce
    .number()
    .int()
    .min(60)
    .max(86400)
    .default(3600),
  TRUST_PROXY_HEADERS: z
    .enum(["true", "false"])
    .optional()
    .default("false")
    .transform((v) => v === "true"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/**
 * Parses and validates server-only environment variables.
 * Throws immediately if called from client-side browser code.
 */
export function getServerEnv(
  source: Record<string, string | undefined> = process.env
): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error(
      "getServerEnv() must only be called on the server. Never expose server env to client bundles."
    );
  }

  const parsed = serverEnvSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid server environment configuration: ${issues}`);
  }

  return parsed.data;
}
