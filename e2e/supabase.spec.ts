import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

/**
 * Сквозные сценарии с настоящим Supabase: вход по коду, профиль, синхронизация избранного,
 * кабинет магазина и одобрение админом.
 *
 * Запускаются только явно: E2E_SUPABASE=1 npm run e2e (нужны ключи в .env.local и применённые
 * миграции с сидом). Тесты создают пользователей e2e-…@example.com и магазин и удаляют их после себя.
 * Письма не отправляются: код выдаёт админский API (generateLink), в форме — «У меня уже есть код».
 */
const enabled =
  process.env.E2E_SUPABASE === "1" &&
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SECRET_KEY);

test.skip(!enabled, "нужны E2E_SUPABASE=1 и ключи Supabase");
test.describe.configure({ mode: "serial" });

let admin: SupabaseClient;
const run = Date.now().toString(36);
const users: string[] = [];

test.beforeAll(() => {
  admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
});

test.afterAll(async () => {
  if (!admin) return;
  for (const id of users) {
    const { data } = await admin.from("store_members").select("store_id").eq("user_id", id);
    for (const row of data ?? []) await admin.from("stores").delete().eq("id", row.store_id);
    await admin.auth.admin.deleteUser(id);
  }
});

async function createUser(label: string): Promise<{ id: string; email: string }> {
  const email = `e2e-${label}-${run}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (error || !data.user) throw error ?? new Error("createUser");
  users.push(data.user.id);
  return { id: data.user.id, email };
}

async function login(page: Page, email: string, next = "/profile") {
  const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (error) throw error;
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByRole("textbox", { name: "Электронная почта" }).fill(email);
  await page.getByRole("button", { name: "У меня уже есть код" }).click();
  await page.getByRole("textbox", { name: "Код из письма" }).fill(data.properties.email_otp);
  await page.getByRole("button", { name: "Войти" }).click();
  await expect(page).toHaveURL(new RegExp(`${next.replace("/", "\\/")}$`));
}

test("вход по коду, профиль: имя и мой размер, выход", async ({ page }) => {
  const { email } = await createUser("buyer");
  await login(page, email);
  await expect(page.getByText(email)).toBeVisible();

  await page.getByRole("textbox", { name: "Как к вам обращаться" }).fill("Айгерим");
  await page.getByRole("button", { name: "M", exact: true }).click();
  await page.getByRole("button", { name: "Сохранить" }).click();
  await expect(page.getByText("Сохранено")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Айгерим" })).toBeVisible();
  // «Мой размер» попал и в браузер: быстрый фильтр каталога его видит.
  expect(await page.evaluate(() => localStorage.getItem("looktab:my-size"))).toContain("M");

  await page.getByRole("button", { name: "Выйти" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/profile");
  await expect(
    page.getByRole("heading", { name: "Войдите, чтобы ничего не потерять" }),
  ).toBeVisible();
});

test("избранное гостя переезжает в аккаунт после входа", async ({ page }) => {
  const { email, id } = await createUser("fav");
  await page.goto("/catalog");
  await page
    .getByRole("button", { name: /^Добавить в избранное:/ })
    .first()
    .click();
  await login(page, email);
  await expect
    .poll(async () => {
      const { data } = await admin.from("favorites").select("product_id").eq("user_id", id);
      return data?.length ?? 0;
    })
    .toBe(1);
  await page.goto("/favorites");
  await expect(page.getByText("Список сохранён в аккаунте")).toBeVisible();
});

test("кабинет: регистрация, товар, размер распродан, одобрение — товар в каталоге", async ({
  page,
}) => {
  const owner = await createUser("store");
  await login(page, owner.email, "/dashboard");

  await page.getByRole("textbox", { name: "Название магазина" }).fill(`E2E ${run}`);
  await page.getByRole("textbox", { name: "Контактное лицо" }).fill("Тест");
  await page.getByRole("textbox", { name: "Телефон и WhatsApp" }).fill("7011234567");
  await page.getByText("Согласен на обработку данных").click();
  await page.getByRole("button", { name: "Отправить на проверку" }).click();
  await expect(page.getByText("Магазин на проверке")).toBeVisible();

  await page.getByRole("link", { name: "Добавить товар" }).first().click();
  const title = `Рубашка e2e ${run}`;
  await page.getByRole("textbox", { name: "Название" }).fill(title);
  await page.getByRole("combobox", { name: "Категория" }).selectOption("shirts");
  await page.getByRole("textbox", { name: "Цена, ₸" }).fill("15000");
  await page.getByRole("button", { name: "белый", exact: true }).click();
  await page.getByRole("button", { name: "S", exact: true }).click();
  await page.getByRole("button", { name: "M", exact: true }).click();
  await page.getByRole("button", { name: "Опубликовать" }).click();
  await expect(page).toHaveURL(/\/dashboard\/products\/[0-9a-f-]{36}$/);

  await page.goto("/dashboard");
  const size = page.getByRole("button", { name: /^S, .*в наличии/ });
  await size.click();
  await expect(page.getByRole("button", { name: /^S, .*распродан/ })).toBeVisible();

  // Пока магазин не одобрен, товара нет в каталоге.
  const { data: product } = await admin
    .from("products")
    .select("slug, store_id")
    .eq("title", title)
    .single();
  expect((await page.request.get(`/product/${product!.slug}`)).status()).toBe(404);

  // Админ одобряет магазин.
  const reviewer = await createUser("admin");
  await admin.from("profiles").update({ role: "admin" }).eq("id", reviewer.id);
  await page.context().clearCookies();
  await login(page, reviewer.email, "/admin");
  const card = page.getByRole("listitem").filter({ hasText: `E2E ${run}` });
  await card.getByRole("button", { name: "Одобрить" }).click();
  await expect(card.getByText("Одобрен")).toBeVisible();

  const response = await page.goto(`/product/${product!.slug}`);
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
});
