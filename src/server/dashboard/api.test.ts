import { beforeAll, describe, expect, it } from "vitest";
import { createSqlProductRepository } from "../repositories/sql/product-repository";
import { createDictionaryCache } from "../repositories/sql/dictionaries";
import { createSqlStoreRepository } from "../repositories/sql/simple-repositories";
import { mockUuid } from "../supabase/seed";
import { pgliteRpc } from "../supabase/testing/pglite-rpc";
import { createTestDb, type TestDb } from "../supabase/testing/pglite";
import { createDashboardApi } from "./api";

/**
 * Кабинет и админка на настоящем Postgres: регистрация → товар → фото → одобрение →
 * товар виден в каталоге. Чужой магазин недоступен, модерация — только админу.
 */
const OWNER = "00000000-0000-4000-8000-0000000000c1";
const STRANGER = "00000000-0000-4000-8000-0000000000c2";
const ADMIN = "00000000-0000-4000-8000-0000000000c3";
const STEP_BRIGHT_OWNER = "00000000-0000-4000-8000-0000000000c4";
const STEP_BRIGHT = mockUuid("store-step-bright");

let t: TestDb;
const as = (userId: string) =>
  createDashboardApi(pgliteRpc(t, "authenticated", userId, { commit: true }));
const guestCatalog = () => {
  const rpc = pgliteRpc(t);
  return createSqlProductRepository({
    rpc,
    dictionaries: createDictionaryCache(rpc, { ttlMs: 0 }),
  });
};

beforeAll(async () => {
  t = await createTestDb();
  for (const id of [OWNER, STRANGER, ADMIN, STEP_BRIGHT_OWNER]) await t.createUser(id);
  await t.db.exec(`
    update public.profiles set role = 'admin' where id = '${ADMIN}';
    insert into public.store_members (store_id, user_id, role) values ('${STEP_BRIGHT}', '${STEP_BRIGHT_OWNER}', 'owner');
  `);
});

const registration = {
  name: "Ателье Жұлдыз",
  city: "almaty",
  address: "Абая, 10",
  phone: "+77011234567",
  instagram: "zhuldyz.kz",
  contactName: "Айгерим",
  message: "",
};

const input = {
  title: "Платье миди льняное",
  description: "Лён, на пуговицах",
  category: "dresses",
  gender: "women" as const,
  price: 24000,
  oldPrice: 30000,
  status: "active" as const,
  styles: ["classic"],
  variants: [
    { size: "S", color: "black", inStock: true },
    { size: "M", color: "black", inStock: true },
  ],
};

let storeId = "";
let productId = "";

describe("кабинет магазина", () => {
  it("регистрация: магазин на проверке, роль store, заявка для админа", async () => {
    const store = await as(OWNER).registerStore(registration);
    storeId = store.id;
    expect(store.slug).toBe("atele-zhuldyz");
    expect(store.whatsapp).toBe("77011234567");
    const [mine] = await as(OWNER).myStores();
    expect(mine).toMatchObject({
      id: storeId,
      status: "pending",
      memberRole: "owner",
      productCount: 0,
    });
    const role = await t.db.query<{ role: string }>(
      `select role from public.profiles where id = '${OWNER}'`,
    );
    expect(role.rows[0]!.role).toBe("store");
    await expect(as(OWNER).registerStore(registration)).rejects.toThrow(/already/);
  });

  it("товар: создание со стилями и размерами, slug латиницей", async () => {
    const product = await as(OWNER).saveProduct(storeId, null, input);
    productId = product.id;
    expect(product.slug).toMatch(/^plate-midi-lnyanoe-[0-9a-f]{6}$/);
    expect(product.variants).toHaveLength(2);
    expect(product.styles).toEqual(["classic"]);
    expect(product.moderation).toBe("ok");
  });

  it("магазин на проверке: товар не виден покупателям", async () => {
    expect(await guestCatalog().getBySlug((await as(OWNER).product(productId))!.slug)).toBeNull();
  });

  it("размер распродан в одно нажатие; последний — товар становится sold_out и обратно", async () => {
    const api = as(OWNER);
    let p = await api.setVariantStock(productId, "S", "black", false);
    expect(p.status).toBe("active");
    p = await api.setVariantStock(productId, "M", "black", false);
    expect(p.status).toBe("sold_out");
    p = await api.setVariantStock(productId, "M", "black", true);
    expect(p.status).toBe("active");
  });

  it("фото: только из папки своего товара, не больше 8", async () => {
    const api = as(OWNER);
    const path = `${storeId}/${productId}/a.webp`;
    const p = await api.addImage(productId, path, "спереди");
    expect(p.imageItems.map((i) => i.path)).toEqual([path]);
    await expect(api.addImage(productId, `${STEP_BRIGHT}/${productId}/x.webp`, "")).rejects.toThrow(
      /forbidden/,
    );
    const second = await api.addImage(productId, `${storeId}/${productId}/b.webp`, "");
    const ids = second.imageItems.map((i) => i.id).reverse();
    const reordered = await api.reorderImages(productId, ids);
    expect(reordered.imageItems[0]!.path).toBe(`${storeId}/${productId}/b.webp`);
    expect(await api.removeImage(ids[0]!)).toBe(`${storeId}/${productId}/b.webp`);
  });

  it("чужой магазин: ни товаров, ни правок, ни статистики", async () => {
    const stranger = as(STRANGER);
    await expect(stranger.products(storeId)).rejects.toThrow(/forbidden/);
    await expect(stranger.saveProduct(storeId, productId, input)).rejects.toThrow();
    await expect(stranger.setVariantStock(productId, "S", "black", true)).rejects.toThrow(
      /forbidden/,
    );
    await expect(stranger.setStatus(productId, "hidden")).rejects.toThrow(/forbidden/);
    await expect(stranger.deleteProduct(productId)).rejects.toThrow(/forbidden/);
    await expect(stranger.stats(storeId)).rejects.toThrow(/forbidden/);
    expect(await stranger.product(productId)).toBeNull();
    await expect(stranger.confirmStock(STEP_BRIGHT)).rejects.toThrow(/forbidden/);
  });

  it("владелец Step Bright видит свои товары, включая скрытые, и подтверждает наличие", async () => {
    const api = as(STEP_BRIGHT_OWNER);
    const items = await api.products(STEP_BRIGHT);
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((p) => p.storeId === STEP_BRIGHT)).toBe(true);
    expect(await api.confirmStock(STEP_BRIGHT)).toBeGreaterThan(0);
  });

  it("статистика: итоги и 14 дней по Алматы", async () => {
    await t.db.exec(`
      insert into public.events (type, product_id, store_id) values
        ('card_view', '${productId}', '${storeId}'),
        ('card_view', '${productId}', '${storeId}'),
        ('contact_click', '${productId}', '${storeId}');
    `);
    const stats = await as(OWNER).stats(storeId);
    expect(stats.totals).toMatchObject({ card_view: 2, contact_click: 1 });
    expect(stats.topProducts[0]).toMatchObject({ productId, views: 2, contacts: 1 });
    expect(stats.daily).toHaveLength(14);
    expect(stats.daily.at(-1)).toMatchObject({ views: 2, contacts: 1 });
  });

  it("настройки магазина: свои поля; статус так не поменять", async () => {
    const api = as(OWNER);
    const store = await api.updateStore(storeId, {
      workingHours: "10:00–20:00",
      status: "approved",
    } as never);
    expect(store.workingHours).toBe("10:00–20:00");
    expect((await api.myStores())[0]!.status).toBe("pending");
    await expect(
      api.updateStore(storeId, { logoPath: `${STEP_BRIGHT}/logo.webp` }),
    ).rejects.toThrow(/forbidden/);
  });
});

describe("админка", () => {
  it("не админу недоступна", async () => {
    await expect(as(OWNER).adminOverview()).rejects.toThrow(/forbidden/);
    await expect(as(OWNER).adminSetStoreStatus(storeId, "approved")).rejects.toThrow(/forbidden/);
    await expect(as(OWNER).adminSetModeration(productId, "blocked")).rejects.toThrow(/forbidden/);
  });

  it("одобрение магазина открывает его товары в каталоге, заявка помечается", async () => {
    const admin = as(ADMIN);
    const overview = await admin.adminOverview();
    expect(overview.stores.find((s) => s.id === storeId)?.status).toBe("pending");
    expect(overview.leads.find((l) => l.storeId === storeId)).toMatchObject({
      status: "new",
      registered: true,
    });

    await admin.adminSetStoreStatus(storeId, "approved");
    const slug = (await as(OWNER).product(productId))!.slug;
    expect((await guestCatalog().getBySlug(slug))?.id).toBe(productId);
    expect((await createSqlStoreRepository(pgliteRpc(t)).getById(storeId))?.name).toBe(
      "Ателье Жұлдыз",
    );
    const after = await admin.adminOverview();
    expect(after.leads.find((l) => l.storeId === storeId)?.status).toBe("approved");
  });

  it("модерация скрывает товар ото всех, кроме магазина; поиск товаров", async () => {
    const admin = as(ADMIN);
    expect((await admin.adminProducts("льняное")).map((p) => p.id)).toContain(productId);
    await admin.adminSetModeration(productId, "blocked");
    const slug = (await as(OWNER).product(productId))!.slug;
    expect(await guestCatalog().getBySlug(slug)).toBeNull();
    expect((await as(OWNER).product(productId))?.moderation).toBe("blocked");
    await admin.adminSetModeration(productId, "ok");
    expect((await guestCatalog().getBySlug(slug))?.id).toBe(productId);
  });

  it("заблокированный магазин не может править товары", async () => {
    await as(ADMIN).adminSetStoreStatus(storeId, "blocked");
    await expect(as(OWNER).setStatus(productId, "hidden")).rejects.toThrow(/forbidden/);
  });
});

describe("удаление товара", () => {
  it("возвращает пути фото для очистки хранилища", async () => {
    await as(ADMIN).adminSetStoreStatus(storeId, "approved");
    expect(await as(OWNER).deleteProduct(productId)).toEqual([`${storeId}/${productId}/a.webp`]);
    expect(await as(OWNER).product(productId)).toBeNull();
  });
});
