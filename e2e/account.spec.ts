import { expect, test } from "@playwright/test";

/**
 * Аккаунт без базы (моки): гость видит понятный экран, приватные разделы ведут на вход.
 * Сценарии с настоящим входом — в e2e/supabase.spec.ts (нужны ключи).
 */
const supabase = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);

test.describe("аккаунт гостя", () => {
  test("профиль гостя: предложение войти и избранное", async ({ page }) => {
    await page.goto("/profile");
    await expect(page.getByRole("heading", { level: 1, name: "Профиль" })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Войдите, чтобы ничего не потерять" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Открыть избранное" })).toHaveAttribute(
      "href",
      "/favorites",
    );
  });

  test("кабинет без входа ведёт на /login с адресом возврата", async ({ page }) => {
    await page.goto("/dashboard?tab=products");
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard%3Ftab%3Dproducts$/);
    await expect(page.getByRole("heading", { level: 1, name: "Вход в LookTab" })).toBeVisible();
    if (supabase) {
      await expect(page.getByText("Войдите, чтобы открыть кабинет магазина.")).toBeVisible();
    }
  });

  test("админка без входа тоже закрыта", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login\?next=%2Fadmin$/);
  });

  test("без базы вход честно выключен", async ({ page }) => {
    test.skip(supabase, "проверяется только в режиме моков");
    await page.goto("/login");
    await expect(page.getByText("Вход пока выключен")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Электронная почта" })).toHaveCount(0);
  });

  test("с базой: форма входа проверяет почту", async ({ page }) => {
    test.skip(!supabase, "нужны ключи Supabase");
    await page.goto("/login");
    await page.getByRole("textbox", { name: "Электронная почта" }).fill("not-an-email");
    await page.getByRole("button", { name: "Получить код" }).click();
    await expect(page.getByText("Введите адрес почты")).toBeVisible();
  });
});
