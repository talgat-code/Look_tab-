import { expect, test, type Page } from "@playwright/test";

const HOODIE = "Худи базовое на плотном футере";
const HOODIE_SLUG = "hudi-bazovoe-futer";

/** На странице нет горизонтальной прокрутки. */
async function expectNoHorizontalScroll(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

test.describe("главный сценарий покупателя", () => {
  test("главная → поиск → каталог с фильтром → карточка → избранное → страница избранного", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "боковые фильтры есть только на десктопе, мобильный сценарий отдельно");

    // 1. Поиск на главной.
    await page.goto("/");
    const search = page.getByRole("search", { name: "Поиск одежды" });
    await search.getByLabel("Что ищешь").fill("худи");
    await search.getByLabel("Размер").selectOption("L");
    await search.getByLabel("Бюджет, до ₸").fill("18000");
    await search.getByRole("button", { name: "Найти" }).click();

    // 2. Каталог: фильтры из формы лежат в адресе.
    await expect(page).toHaveURL(/\/catalog\?/);
    const params = new URL(page.url()).searchParams;
    expect(params.get("q")).toBe("худи");
    expect(params.get("size")).toBe("L");
    expect(params.get("priceMax")).toBe("18000");
    await expect(page.getByRole("heading", { level: 1, name: "Каталог" })).toBeVisible();
    // «худи» находит и свитшот: у него категория «Худи и свитшоты».
    await expect(page.getByText(/Найдено: 2/)).toBeVisible();

    // 3. Ещё фильтр в боковой панели: «только со скидкой» оставляет одну вещь.
    await page.getByLabel("Только со скидкой").check();
    await expect(page).toHaveURL(/sale=1/);
    await expect(page.getByText(/Найдено: 1/)).toBeVisible();
    await expect(page.getByRole("link", { name: "Со скидкой" })).toBeVisible();

    // 4. Карточка товара.
    await page.getByRole("link", { name: HOODIE }).click();
    await expect(page).toHaveURL(new RegExp(`/product/${HOODIE_SLUG}`));
    await expect(page.getByRole("heading", { level: 1, name: HOODIE })).toBeVisible();

    // 5. Избранное: сердечко на странице товара, счётчик в шапке.
    const add = page.getByRole("button", { name: `Добавить в избранное: ${HOODIE}` });
    await add.click();
    await expect(
      page.getByRole("button", { name: `Убрать из избранного: ${HOODIE}` }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("link", { name: "Избранное, товаров: 1" })).toBeVisible();

    // 6. Страница избранного: товар на месте, его можно убрать.
    await page.getByRole("link", { name: "Избранное, товаров: 1" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Избранное" })).toBeVisible();
    await expect(page.getByRole("link", { name: HOODIE })).toBeVisible();

    await page.reload(); // состояние переживает перезагрузку
    await expect(page.getByRole("link", { name: HOODIE })).toBeVisible();

    await page.getByRole("button", { name: `Убрать из избранного: ${HOODIE}` }).click();
    await expect(page.getByRole("heading", { name: "Пока ничего не сохранено" })).toBeVisible();
  });

  test("примеры запросов на главной ведут в каталог с найденными вещами", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "классика для учёбы" }).click();
    await expect(page).toHaveURL(/style=classic%2Cfor-study/);
    await expect(page.getByText(/Найдено: [1-9]/)).toBeVisible();
  });

  test("строка поиска с бюджетом и размером превращается в фильтры", async ({ page }) => {
    await page.goto(`/catalog?q=${encodeURIComponent("худи, размер L, до 18 000 ₸")}`);
    await expect(page).toHaveURL(/priceMax=18000/);
    const params = new URL(page.url()).searchParams;
    expect(params.get("q")).toBe("худи");
    expect(params.get("size")).toBe("L");
    // Чипы активных фильтров можно снять ссылкой.
    await expect(page.getByRole("link", { name: /Убрать фильтр: Размер L/ })).toBeVisible();
    await page.getByRole("link", { name: /Убрать фильтр: Размер L/ }).click();
    await expect(page).not.toHaveURL(/size=/);
    await expect(page).toHaveURL(/priceMax=18000/);
  });

  test("пустая выдача предлагает ослабить условия", async ({ page }) => {
    await page.goto("/catalog?q=zzzz");
    await expect(page.getByRole("heading", { name: "Под такой запрос ничего нет" })).toBeVisible();
    await page.getByRole("link", { name: /Искать без слов/ }).click();
    await expect(page.getByText(/Найдено: [1-9]/)).toBeVisible();
  });
});

test.describe("«Уточнить наличие»", () => {
  test("ссылка ведёт в WhatsApp магазина с готовым сообщением и выбранным размером", async ({
    page,
  }) => {
    await page.goto(`/product/${HOODIE_SLUG}`);
    await page
      .locator("fieldset", { hasText: "Размер" })
      .locator("label", { hasText: /^L$/ })
      .click();

    const link = page.getByRole("link", { name: /Уточнить наличие/ });
    const href = (await link.getAttribute("href"))!;
    const url = new URL(href);
    expect(url.origin + url.pathname).toBe("https://wa.me/77064284599");
    const text = url.searchParams.get("text")!;
    expect(text).toContain("Увидел(а) на LookTab");
    expect(text).toContain(HOODIE);
    expect(text).toContain("размер L");
    expect(text).toContain("16 900 ₸");
    expect(text).toContain("Есть ли в наличии?");
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", /noopener/);
    await expect(link).toHaveAttribute("rel", /noreferrer/);
  });

  test("без выбранного размера сообщение без размера", async ({ page }) => {
    await page.goto(`/product/${HOODIE_SLUG}`);
    const href = (await page.getByRole("link", { name: /Уточнить наличие/ }).getAttribute("href"))!;
    expect(new URL(href).searchParams.get("text")).not.toContain("размер");
  });
});

test.describe("страница товара: особые случаи", () => {
  test("скрытый товар — 404", async ({ page }) => {
    const response = await page.goto("/product/top-v-rubchik-zhenskij");
    expect(response?.status()).toBe(404);
  });

  test("неизвестный товар — 404", async ({ page }) => {
    const response = await page.goto("/product/net-takogo");
    expect(response?.status()).toBe(404);
  });

  test("проданный товар: «Нет в наличии» и похожие вещи, кнопки покупки нет", async ({ page }) => {
    await page.goto("/product/kurtka-steganaya-muzhskaya");
    await expect(
      page.getByRole("heading", { level: 1, name: "Стёганая мужская куртка" }),
    ).toBeVisible();
    await expect(page.getByText("Нет в наличии").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Похожие вещи" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Уточнить наличие/ })).toHaveCount(0);
  });

  test("данные старше двух недель: заметное предупреждение", async ({ page }) => {
    await page.goto("/product/kostyum-zhenskij-bryuchnyj");
    await expect(page.getByText("Данные могли устареть, уточните наличие")).toBeVisible();
  });

  test("свежие данные: предупреждения нет", async ({ page }) => {
    await page.goto(`/product/${HOODIE_SLUG}`);
    await expect(page.getByText("Данные могли устареть")).toHaveCount(0);
  });

  test("есть JSON-LD Product с ценой в тенге", async ({ page }) => {
    await page.goto(`/product/${HOODIE_SLUG}`);
    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
    const product = blocks
      .map((b) => JSON.parse(b))
      .flat()
      .find((x) => x["@type"] === "Product");
    expect(product.offers.priceCurrency).toBe("KZT");
    expect(product.offers.price).toBe(16900);
    expect(product.offers.availability).toBe("https://schema.org/InStock");
  });
});

test.describe("заявка магазина", () => {
  test("валидация: пустая форма показывает ошибки и ставит фокус на первое поле", async ({
    page,
  }) => {
    await page.goto("/#for-stores");
    await page.getByRole("button", { name: "Отправить заявку" }).click();
    await expect(page.getByText("Исправьте поля, чтобы отправить заявку:")).toBeVisible();
    await expect(page.getByLabel("Название магазина")).toBeFocused();
    await expect(page.getByText("Нужно согласие на обработку данных").first()).toBeVisible();
  });

  test("успешная отправка: маска телефона, согласие, сообщение об успехе", async ({ page }) => {
    await page.goto("/#for-stores");
    await page.getByLabel("Название магазина").fill("Тестовый магазин");
    await page.getByLabel("Контактное лицо").fill("Айгерим");
    const phone = page.getByLabel("Телефон или WhatsApp");
    await phone.fill("87011234567");
    await expect(phone).toHaveValue("+7 (701) 123-45-67");
    await page.getByLabel(/Согласен на обработку/).check();

    await page.getByRole("button", { name: "Отправить заявку" }).click();
    await expect(page.getByText("Заявка отправлена")).toBeVisible();
    await expect(page.getByText(/Мы свяжемся с вами/)).toBeVisible();
  });

  test("API: проверка на сервере, ловушка для ботов", async ({ request }) => {
    const bad = await request.post("/api/leads", { data: { storeName: "", consent: false } });
    expect(bad.status()).toBe(400);
    expect((await bad.json()).errors.storeName).toBeTruthy();

    const ok = await request.post("/api/leads", {
      data: {
        storeName: "Магазин",
        city: "Алматы",
        contactName: "Имя",
        phone: "+7 701 123 45 67",
        consent: true,
      },
    });
    expect(ok.status()).toBe(200);
    expect(await ok.json()).toEqual({ ok: true });

    const bot = await request.post("/api/leads", { data: { website: "http://spam" } });
    expect(bot.status()).toBe(200);

    const junk = await request.post("/api/leads", {
      data: "это не json",
      headers: { "content-type": "application/json" },
    });
    expect(junk.status()).toBe(400);
  });
});

test.describe("мобильная версия", () => {
  test("фильтры в шторке: счётчик «Показать N» обновляется, применение меняет адрес", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "только мобильный профиль");
    await page.goto("/catalog");
    await page.getByRole("button", { name: /^Фильтры/ }).click();

    const dialog = page.getByRole("dialog", { name: "Фильтры" });
    const apply = dialog.getByRole("button", { name: /^Показать \d+/ });
    await expect(apply).toBeVisible();
    const before = Number((await apply.textContent())!.match(/\d+/)![0]);

    await dialog.getByRole("button", { name: "L", exact: true }).click();
    // Счётчик пересчитывается: после выбора размера вещей меньше, чем во всём каталоге.
    await expect(async () => {
      const after = Number((await apply.textContent())!.match(/\d+/)?.[0] ?? NaN);
      expect(after).toBeGreaterThan(0);
      expect(after).toBeLessThan(before);
    }).toPass();

    await apply.click();
    await expect(page).toHaveURL(/size=L/);
    await expect(page.getByRole("link", { name: /Убрать фильтр: Размер L/ })).toBeVisible();
  });

  test("мобильное меню открывается и ведёт в каталог", async ({ page, isMobile }) => {
    test.skip(!isMobile, "только мобильный профиль");
    await page.goto("/");
    await page.getByRole("button", { name: "Открыть меню" }).click();
    await page.getByRole("dialog").getByRole("link", { name: "Каталог" }).click();
    await expect(page).toHaveURL(/\/catalog$/);
  });
});

test.describe("вёрстка без горизонтальной прокрутки", () => {
  for (const path of [
    "/",
    "/catalog",
    `/product/${HOODIE_SLUG}`,
    "/favorites",
    "/about",
    "/privacy",
  ]) {
    test(`страница ${path}`, async ({ page }) => {
      await page.goto(path);
      await expectNoHorizontalScroll(page);
    });
  }
});

test.describe("служебное", () => {
  test("/design в production — 404", async ({ page }) => {
    const response = await page.goto("/design");
    expect(response?.status()).toBe(404);
  });

  test("не найденная страница оформлена и ведёт на главную", async ({ page }) => {
    const response = await page.goto("/net-takoj-stranicy");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Такой страницы нет" })).toBeVisible();
    await page.getByRole("link", { name: "На главную" }).first().click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("в демо-режиме пометка на карточках и в подвале, каталог закрыт от индексации", async ({
    page,
  }) => {
    await page.goto("/catalog");
    await expect(page.getByText("Демо-данные").first()).toBeVisible();
    await expect(page.getByRole("contentinfo").getByText("Демо-данные")).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

    await page.goto("/");
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  });

  test("sitemap и robots", async ({ request }) => {
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("<loc>");
    expect(sitemap).not.toContain("/favorites");
    expect(sitemap).not.toContain("/design");
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /favorites");
    expect(robots).toContain("Disallow: /design");
  });
});
