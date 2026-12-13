import { expect, test } from "@playwright/test";

/** CSP с nonce и заголовки безопасности: страницы работают, браузер ничего не блокирует. */
test.describe("безопасность", () => {
  test("заголовки: CSP с nonce, запрет фреймов, nosniff", async ({ request }) => {
    const first = await request.get("/");
    const second = await request.get("/");
    const csp = first.headers()["content-security-policy"] ?? "";
    expect(csp).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/);
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain("unsafe-eval");
    expect(second.headers()["content-security-policy"]).not.toBe(csp);
    expect(first.headers()["x-content-type-options"]).toBe("nosniff");
    expect(first.headers()["x-frame-options"]).toBe("DENY");
    expect(first.headers()["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(first.headers()["x-powered-by"]).toBeUndefined();
  });

  for (const path of [
    "/",
    "/catalog?size=L",
    "/product/kurtka-olivkovaya-iz-denima",
    "/favorites",
    "/login",
  ]) {
    test(`без нарушений CSP: ${path}`, async ({ page }) => {
      const violations: string[] = [];
      page.on("console", (message) => {
        if (/Content Security Policy|Refused to/i.test(message.text()))
          violations.push(message.text());
      });
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      // Исходные скрипты Next получили nonce; догруженные через 'strict-dynamic' его не несут.
      const scripts = await page
        .locator("script[src]")
        .evaluateAll((list) => list.map((s) => (s as HTMLScriptElement).nonce));
      expect(scripts.length).toBeGreaterThan(0);
      expect(scripts.some((nonce) => (nonce ?? "").length > 0)).toBe(true);
      expect(violations).toEqual([]);
    });
  }

  test("API меняющий данные отклоняет чужой Origin", async ({ request }) => {
    const response = await request.patch("/api/account", {
      headers: { origin: "https://evil.example", "content-type": "application/json" },
      data: { favorites: { add: [] } },
    });
    expect(response.status()).toBe(403);
  });
});
