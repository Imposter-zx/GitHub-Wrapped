// @vitest-environment node
import { describe, expect, it } from "vitest";
import { getServerEnv } from "@/lib/env";
import { buildGitHubHeaders } from "@/lib/config";
import { InMemoryCacheStore } from "@/lib/cache/memory-cache";

describe("getServerEnv", () => {
  it("succeeds without GITHUB_TOKEN and applies defaults", () => {
    const env = getServerEnv({ NODE_ENV: "test" });
    expect(env.GITHUB_TOKEN).toBeUndefined();
    expect(env.GITHUB_API_BASE_URL).toBe("https://api.github.com");
    expect(env.GITHUB_API_VERSION).toBe("2026-03-10");
    expect(env.CACHE_TTL_SECONDS).toBe(3600);
  });

  it("treats empty GITHUB_TOKEN as undefined", () => {
    const env = getServerEnv({ NODE_ENV: "test", GITHUB_TOKEN: "   " });
    expect(env.GITHUB_TOKEN).toBeUndefined();
  });

  it("rejects invalid GITHUB_API_VERSION format", () => {
    expect(() =>
      getServerEnv({ NODE_ENV: "test", GITHUB_API_VERSION: "invalid" })
    ).toThrow(/Invalid server environment configuration/);
  });
});

describe("buildGitHubHeaders", () => {
  it("omits Authorization header when no token is configured", () => {
    const prev = process.env.GITHUB_TOKEN;
    delete process.env.GITHUB_TOKEN;
    try {
      const headers = buildGitHubHeaders();
      expect(headers.Accept).toBe("application/vnd.github+json");
      expect(headers["X-GitHub-Api-Version"]).toBe("2026-03-10");
      expect(headers.Authorization).toBeUndefined();
    } finally {
      if (prev !== undefined) process.env.GITHUB_TOKEN = prev;
    }
  });
});

describe("InMemoryCacheStore", () => {
  it("stores, retrieves, and evicts expired entries", async () => {
    const cache = new InMemoryCacheStore({ maxEntries: 2, defaultTtlSeconds: 60 });
    await cache.set("a", 1);
    await cache.set("b", 2);
    expect(await cache.get<number>("a")).toBe(1);

    // Adding 'c' should evict least-recently-used ('b')
    await cache.set("c", 3);
    expect(await cache.get<number>("b")).toBeNull();
    expect(await cache.get<number>("a")).toBe(1);
    expect(await cache.get<number>("c")).toBe(3);
  });
});
