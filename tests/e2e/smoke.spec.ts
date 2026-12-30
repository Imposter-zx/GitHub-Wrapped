import { expect, test } from "@playwright/test";

test.describe("Phase 1 smoke test", () => {
  test("home page renders GitHub Replay shell", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Your GitHub year/i })
    ).toBeVisible();
  });

  test("health endpoint responds with ok without exposing secrets", async ({
    request,
  }) => {
    const res = await request.get("/api/health");
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("ok");
    expect(body.app).toBe("GitHub Replay");
    expect(["authenticated", "unauthenticated"]).toContain(body.githubMode);
    expect(body).not.toHaveProperty("GITHUB_TOKEN");
  });

  test("POST /api/replay rejects invalid username with 400", async ({
    request,
  }) => {
    const res = await request.post("/api/replay", {
      data: { username: "---invalid---", year: 2025 },
    });
    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.error).toContain("Invalid replay request parameters");
  });

  test("security headers and /privacy page are served", async ({ page, request }) => {
    const res = await request.get("/");
    expect(res.headers()["x-content-type-options"]).toBe("nosniff");
    expect(res.headers()["x-frame-options"]).toBe("DENY");

    await page.goto("/privacy");
    await expect(
      page.getByRole("heading", { name: /Privacy & Data Transparency/i })
    ).toBeVisible();
  });
});
