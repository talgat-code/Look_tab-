import { expect, test } from "@playwright/test";

/**
 * Избранное: группы «в наличии / продано / удалено», магазины, «поделиться» и подборка по ссылке.
 * Режим моков: id товаров вида p-003 (с Supabase id — UUID, сценарий проверяется в supabase.spec).
 */
test.skip(Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL), "id моков");

/** Две настоящие вещи из разных бутиков (Step Bright и A Dress). */
const HOODIE_ID = "p-sb-03";
const SOLD_ID = "p-ad-01";

test.describe("страница избранного", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(
      ([ids]) => {
        if (!sessionStorage.getItem("seeded")) {
          localStorage.setItem("looktab:favorites", JSON.stringify(ids));
          sessionStorage.setItem("seeded", "1");
        }
      },
      [[HOODIE_ID, SOLD_ID, "p-unknown", "p-024"]],
    );
  });

  test("группы, магазин, «убрать недоступные»", async ({ page }) => {
    await page.goto("/favorites");
    await expect(page.getByRole("heading", { name: "В наличии · 2" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Удалено магазином · 2" })).toBeVisible();

    const stores = page.getByRole("region", { name: "Магазины из избранного" });
    await expect(stores.getByRole("link")).toHaveCount(2);
    await expect(stores.getByRole("link").first()).toHaveAttribute("href", /^\/stores\//);

    await page.getByRole("button", { name: "Убрать недоступные" }).click();
    await expect(page.getByRole("heading", { name: /Продано/ })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: /Удалено/ })).toHaveCount(0);
    await expect(page.getByText("Сохранено: 2")).toBeVisible();
  });

  test("поделиться: ссылка копируется, подборка открывается и сохраняется", async ({
    page,
    context,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "буфер обмена");
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/favorites");
    // В headless Chromium нет navigator.share: срабатывает копирование.
    await page.evaluate(() => Object.defineProperty(navigator, "share", { value: undefined }));
    await page.getByRole("button", { name: "Поделиться списком" }).click();
    await expect(page.getByText("Ссылка скопирована")).toBeVisible();
    const url = await page.evaluate(() => navigator.clipboard.readText());
    expect(new URL(url).searchParams.get("shared")).toBe(`${HOODIE_ID},${SOLD_ID}`);

    await page.evaluate(() => localStorage.setItem("looktab:favorites", "[]"));
    await page.goto(new URL(url).pathname + new URL(url).search);
    await expect(
      page.getByRole("heading", { level: 1, name: "Подборка из избранного" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Сохранить всё в моё избранное" }).click();
    await expect(page.getByText("Сохранено в ваше избранное")).toBeVisible();
    const saved = await page.evaluate(() => localStorage.getItem("looktab:favorites"));
    expect(JSON.parse(saved ?? "[]")).toEqual([HOODIE_ID, SOLD_ID]);
  });

  test("битая ссылка на подборку", async ({ page }) => {
    await page.goto("/favorites?shared=<script>");
    await expect(page.getByText("Ссылка на подборку повреждена.")).toBeVisible();
  });
});
