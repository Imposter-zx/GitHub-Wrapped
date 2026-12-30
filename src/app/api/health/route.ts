import { NextResponse } from "next/server";
import { APP_CONFIG } from "@/lib/config";
import { getServerEnv } from "@/lib/env";

export async function GET() {
  const env = getServerEnv();

  return NextResponse.json(
    {
      status: "ok",
      liveness: "ok",
      readiness: "ready",
      app: APP_CONFIG.name,
      githubMode: env.GITHUB_TOKEN ? "authenticated" : "unauthenticated",
      githubApiVersion: env.GITHUB_API_VERSION,
      externalGitHubCheck: "not_checked_on_liveness",
      timestamp: new Date().toISOString(),
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
