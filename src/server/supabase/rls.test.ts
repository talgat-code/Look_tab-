import { beforeAll, describe, expect, it } from "vitest";
import { mockUuid } from "./seed";
import { createTestDb, type TestDb } from "./testing/pglite";

/**
 * Права доступа (RLS) на настоящем Postgres с теми же миграциями, что в Supabase.
 * Пользователи и магазины создаются суперпользователем, проверки идут от ролей
 * anon / authenticated с подстановкой auth.uid().
 */

const BUYER = "00000000-0000-4000-8000-000000000001";
const OTHER_BUYER = "00000000-0000-4000-8000-000000000002";
const OWNER = "00000000-0000-4000-8000-000000000003";
const STRANGER_OWNER = "00000000-0000-4000-8000-000000000004";
const ADMIN = "00000000-0000-4000-8000-000000000005";

const STEP_BRIGHT = mockUuid("store-step-bright");
const GOLD = mockUuid("store-goldandblack");
const HOODIE = mockUuid("p-003");
const PENDING_STORE = "10000000-0000-4000-8000-000000000001";
const BLOCKED_STORE = "10000000-0000-4000-8000-000000000002";

let t: TestDb;

beforeAll(async () => {
  t = await createTestDb();
  for (const id of [BUYER, OTHER_BUYER, OWNER, STRANGER_OWNER, ADMIN]) await t.createUser(id);
  await t.db.exec(`
    update public.profiles set role = 'admin' where id = '${ADMIN}';
    update public.profiles set role = 'store' where id in ('${OWNER}', '${STRANGER_OWNER}');
    insert into public.store_members (store_id, user_id) values
      ('${STEP_BRIGHT}', '${OWNER}'), ('${GOLD}', '${STRANGER_OWNER}');
    insert into public.stores (id, slug, name, city_slug, status) values
      ('${PENDING_STORE}', 'pending-shop', 'Pending', 'almaty', 'pending'),
      ('${BLOCKED_STORE}', 'blocked-shop', 'Blocked', 'almaty', 'blocked');
    insert into public.store_members (store_id, user_id) values ('${BLOCKED_STORE}', '${OWNER}');
    insert into public.products (slug, store_id, title, category_slug, price) values
      ('pending-item', '${PENDING_STORE}', 'Скрытая вещь', 'tshirts', 1000);
    update public.products set status = 'hidden' where slug = 'svitshot-bez-printa';
    insert into public.leads (store_name, city, contact_name, phone) values ('Shop', 'Алматы', 'Имя', '+77001112233');
    insert into public.events (type, product_id, store_id, user_id) values
      ('card_view', '${HOODIE}', '${STEP_BRIGHT}', '${BUYER}');
    insert into public.favorites (user_id, product_id) values ('${OTHER_BUYER}', '${HOODIE}');
  `);
}, 60_000);

const count = async (role: "anon" | "authenticated", user: string | null, sql: string) =>
  Number((await t.as<{ n: number }>(role, user, `select count(*)::int as n from ${sql}`))[0]!.n);

const denied = (promise: Promise<unknown>) =>
  expect(promise).rejects.toThrow(/permission denied|row-level security|violates|forbidden/i);

describe("гость (anon)", () => {
  it("видит справочники и одобренные магазины, но не pending и blocked", async () => {
    expect(await count("anon", null, "public.categories")).toBeGreaterThan(5);
    expect(await count("anon", null, "public.stores")).toBe(3);
  });

  it("видит активные и проданные товары, но не скрытые и не товары неодобренных магазинов", async () => {
    const slugs = (
      await t.as<{ slug: string }>("anon", null, "select slug from public.products")
    ).map((r) => r.slug);
    expect(slugs).toContain("hudi-bazovoe-futer");
    expect(slugs).toContain("kurtka-steganaya-muzhskaya"); // sold_out — страница «нет в наличии»
    expect(slugs).not.toContain("svitshot-bez-printa"); // hidden
    expect(slugs).not.toContain("pending-item");
  });

  it("не читает профили, избранное, заявки, события и лимиты", async () => {
    await denied(t.as("anon", null, "select * from public.profiles"));
    await denied(t.as("anon", null, "select * from public.favorites"));
    await denied(t.as("anon", null, "select * from public.leads"));
    await denied(t.as("anon", null, "select * from public.events"));
    await denied(t.as("anon", null, "select * from public.rate_limits"));
  });

  it("не пишет товары и не вызывает лимит запросов", async () => {
    await denied(
      t.as(
        "anon",
        null,
        `insert into public.products (slug, store_id, title, category_slug, price)
        values ('x', '${STEP_BRIGHT}', 'x', 'tshirts', 1)`,
      ),
    );
    await denied(t.as("anon", null, "select * from public.hit_rate_limit('k', 1, 60)"));
  });
});

describe("покупатель", () => {
  it("видит и меняет только свой профиль; роль поменять нельзя", async () => {
    expect(await count("authenticated", BUYER, "public.profiles")).toBe(1);
    const updated = await t.as<{ display_name: string }>(
      "authenticated",
      BUYER,
      `update public.profiles set display_name = 'Айгерим', my_sizes = '{M,W30}' where id = '${BUYER}' returning display_name`,
    );
    expect(updated[0]!.display_name).toBe("Айгерим");
    const others = await t.as(
      "authenticated",
      BUYER,
      `update public.profiles set display_name = 'x' where id = '${OTHER_BUYER}' returning id`,
    );
    expect(others).toEqual([]);
    await denied(
      t.as(
        "authenticated",
        BUYER,
        `update public.profiles set role = 'admin' where id = '${BUYER}'`,
      ),
    );
  });

  it("избранное: видит и правит только своё", async () => {
    expect(await count("authenticated", BUYER, "public.favorites")).toBe(0);
    await t.as(
      "authenticated",
      BUYER,
      `insert into public.favorites (user_id, product_id) values ('${BUYER}', '${HOODIE}')`,
    );
    await denied(
      t.as(
        "authenticated",
        BUYER,
        `insert into public.favorites (user_id, product_id) values ('${OTHER_BUYER}', '${HOODIE}')`,
      ),
    );
    const removed = await t.as(
      "authenticated",
      BUYER,
      `delete from public.favorites where user_id = '${OTHER_BUYER}' returning product_id`,
    );
    expect(removed).toEqual([]);
  });

  it("видит свои просмотры, но не заявки и не чужие события", async () => {
    expect(await count("authenticated", BUYER, "public.events")).toBe(1);
    expect(await count("authenticated", OTHER_BUYER, "public.events")).toBe(0);
    expect(await count("authenticated", BUYER, "public.leads")).toBe(0);
  });

  it("не может править товары и магазины", async () => {
    const rows = await t.as(
      "authenticated",
      BUYER,
      `update public.products set price = 1 where id = '${HOODIE}' returning id`,
    );
    expect(rows).toEqual([]);
    await denied(t.as("authenticated", BUYER, `select public.store_stats('${STEP_BRIGHT}', 30)`));
  });
});

describe("магазин", () => {
  it("правит цену и наличие своих товаров", async () => {
    const rows = await t.as<{ price: number }>(
      "authenticated",
      OWNER,
      `update public.products set price = 15000 where id = '${HOODIE}' returning price`,
    );
    expect(rows[0]!.price).toBe(15000);
    const sizes = await t.as(
      "authenticated",
      OWNER,
      `update public.product_sizes set in_stock = false where product_id = '${HOODIE}' and size = 'M' returning size`,
    );
    expect(sizes.length).toBeGreaterThan(0);
  });

  it("добавляет товар в свой магазин, но не в чужой", async () => {
    await t.as(
      "authenticated",
      OWNER,
      `insert into public.products (slug, store_id, title, category_slug, price)
       values ('new-tee', '${STEP_BRIGHT}', 'Новая футболка', 'tshirts', 5000)`,
    );
    await denied(
      t.as(
        "authenticated",
        OWNER,
        `insert into public.products (slug, store_id, title, category_slug, price)
        values ('alien', '${GOLD}', 'Чужая', 'tshirts', 5000)`,
      ),
    );
  });

  it("не меняет чужие товары, модерацию и статус магазина", async () => {
    const goldItem = mockUuid("p-017");
    const rows = await t.as(
      "authenticated",
      OWNER,
      `update public.products set price = 1 where id = '${goldItem}' returning id`,
    );
    expect(rows).toEqual([]);
    await denied(
      t.as(
        "authenticated",
        OWNER,
        `update public.products set moderation = 'ok' where id = '${HOODIE}'`,
      ),
    );
    await denied(
      t.as(
        "authenticated",
        OWNER,
        `update public.stores set status = 'approved' where id = '${STEP_BRIGHT}'`,
      ),
    );
  });

  it("заблокированный магазин не может править товары", async () => {
    await denied(
      t.as(
        "authenticated",
        OWNER,
        `insert into public.products (slug, store_id, title, category_slug, price)
        values ('blocked-new', '${BLOCKED_STORE}', 'x', 'tshirts', 1)`,
      ),
    );
  });

  it("видит статистику своего магазина агрегатами, но не чужого", async () => {
    const [row] = await t.as<{ s: { totals: Record<string, number> } }>(
      "authenticated",
      OWNER,
      `select public.store_stats('${STEP_BRIGHT}', 30) as s`,
    );
    expect(row!.s.totals.card_view).toBe(1);
    await denied(t.as("authenticated", OWNER, `select public.store_stats('${GOLD}', 30)`));
  });

  it("загружает фото только в папку своего магазина", async () => {
    await t.as(
      "authenticated",
      OWNER,
      `insert into storage.objects (bucket_id, name) values ('product-images', '${STEP_BRIGHT}/${HOODIE}/1.webp')`,
    );
    await denied(
      t.as(
        "authenticated",
        OWNER,
        `insert into storage.objects (bucket_id, name)
        values ('product-images', '${GOLD}/x/1.webp')`,
      ),
    );
    await denied(
      t.as(
        "authenticated",
        OWNER,
        `insert into storage.objects (bucket_id, name)
        values ('product-images', 'not-a-uuid/1.webp')`,
      ),
    );
  });
});

describe("аватары", () => {
  it("только в свою папку", async () => {
    await t.as(
      "authenticated",
      BUYER,
      `insert into storage.objects (bucket_id, name) values ('avatars', '${BUYER}/a.webp')`,
    );
    await denied(
      t.as(
        "authenticated",
        BUYER,
        `insert into storage.objects (bucket_id, name) values ('avatars', '${OTHER_BUYER}/a.webp')`,
      ),
    );
  });
});

describe("админ", () => {
  it("видит заявки, неодобренные магазины и скрытые товары", async () => {
    expect(await count("authenticated", ADMIN, "public.leads")).toBe(1);
    expect(await count("authenticated", ADMIN, "public.stores")).toBe(5);
    expect(
      await count("authenticated", ADMIN, "public.products where slug = 'svitshot-bez-printa'"),
    ).toBe(1);
  });
});

describe("лимит запросов (сервер)", () => {
  it("считает попадания в окне и сообщает, когда повторить", async () => {
    const hit = () =>
      t.asCommit<{ allowed: boolean; retry_after_seconds: number }>(
        "service_role",
        null,
        "select * from public.hit_rate_limit('lead:1.2.3.4', 2, 600)",
      );
    expect((await hit())[0]!.allowed).toBe(true);
    expect((await hit())[0]!.allowed).toBe(true);
    const third = (await hit())[0]!;
    expect(third.allowed).toBe(false);
    expect(third.retry_after_seconds).toBeGreaterThan(0);
  });
});
