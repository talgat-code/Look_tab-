import { describe, expect, it } from "vitest";
import { categories, collections, colors, products, stores } from "@/data/mock";
import { SIZE_SYSTEMS } from "@/lib/sizes";
import { isPurchasable, getInStockSizes, hasLastSize, getDiscountPercent } from "@/lib/product";
import {
  categoryRepository,
  collectionRepository,
  productRepository,
  storeRepository,
} from "./index";

describe("целостность моков", () => {
  it("содержит заявленный объём данных", () => {
    expect(stores).toHaveLength(4);
    expect(collections).toHaveLength(8);
    expect(products).toHaveLength(26);
  });

  it("цвета вариантов есть в справочнике, slug — латиница", () => {
    const known = new Set(colors.map((color) => color.slug));
    for (const color of colors) expect(color.slug).toMatch(/^[a-z-]+$/);
    for (const product of products) {
      for (const variant of product.variants)
        expect(known.has(variant.color), product.id).toBe(true);
    }
  });

  it("размеры товаров принадлежат одной из сеток, у категорий указана сетка", () => {
    const all = new Set(Object.values(SIZE_SYSTEMS).flat());
    for (const category of categories)
      expect(Object.keys(SIZE_SYSTEMS)).toContain(category.sizeSystem);
    for (const product of products) {
      for (const variant of product.variants) expect(all.has(variant.size), product.id).toBe(true);
      expect(["women", "men", "unisex"]).toContain(product.gender);
    }
  });

  it("все магазины — в Алматы, у каждого есть способ связи", () => {
    for (const store of stores) {
      expect(store.city).toBe("almaty");
      expect(store.phone).toMatch(/^(\+7\d{10})?$/);
      expect(store.whatsapp).toMatch(/^(7\d{10})?$/);
      // Магазин без телефона (MSW) отвечает в Instagram.
      expect(store.whatsapp || store.instagram).toBeTruthy();
      if (store.phone) expect(store.address).toBeTruthy();
    }
  });

  it("id и slug уникальны", () => {
    for (const list of [products, stores, collections, categories]) {
      const keys = list.map((item) => ("id" in item ? item.id : item.slug));
      expect(new Set(keys).size).toBe(keys.length);
    }
    expect(new Set(products.map((p) => p.slug)).size).toBe(products.length);
  });

  it("ссылки товаров на магазины, категории и подборки существуют", () => {
    const storeIds = new Set(stores.map((s) => s.id));
    const categorySlugs = new Set(categories.map((c) => c.slug));
    const collectionSlugs = new Set(collections.map((c) => c.slug));
    for (const product of products) {
      expect(storeIds.has(product.storeId), product.id).toBe(true);
      expect(categorySlugs.has(product.category), product.id).toBe(true);
      expect(product.styles.length, product.id).toBeGreaterThan(0);
      for (const style of product.styles) {
        expect(collectionSlugs.has(style), `${product.id}: ${style}`).toBe(true);
      }
    }
  });

  it("цены корректны: oldPrice всегда выше price", () => {
    for (const product of products) {
      expect(Number.isInteger(product.price), product.id).toBe(true);
      expect(product.price, product.id).toBeGreaterThan(0);
      if (product.oldPrice !== undefined) {
        expect(product.oldPrice, product.id).toBeGreaterThan(product.price);
      }
    }
  });

  it("подборка «Находки до 10 000 ₸» содержит только товары не дороже 10 000", () => {
    const finds = products.filter((p) => p.styles.includes("budget-finds"));
    expect(finds.length).toBeGreaterThan(0);
    for (const product of finds) expect(product.price, product.id).toBeLessThanOrEqual(10_000);
  });

  it("у каждой подборки есть хотя бы один товар", () => {
    for (const collection of collections) {
      expect(
        products.some((p) => p.styles.includes(collection.slug)),
        collection.slug,
      ).toBe(true);
    }
  });

  it("варианты не дублируются (размер + цвет)", () => {
    for (const product of products) {
      const keys = product.variants.map((v) => `${v.size}/${v.color}`);
      expect(new Set(keys).size, product.id).toBe(keys.length);
    }
  });

  it("покрывает все сценарии: скидки, последний размер, sold_out, hidden, разные даты", () => {
    expect(products.some((p) => getDiscountPercent(p) > 0)).toBe(true);
    expect(products.some((p) => hasLastSize(p))).toBe(true);
    expect(products.some((p) => p.status === "sold_out")).toBe(true);
    expect(products.some((p) => p.status === "hidden")).toBe(true);
    expect(new Set(products.map((p) => p.updatedAt.slice(0, 10))).size).toBeGreaterThan(5);
  });

  it("у sold_out товара действительно нет размеров в наличии", () => {
    for (const product of products.filter((p) => p.status === "sold_out")) {
      expect(getInStockSizes(product), product.id).toEqual([]);
    }
  });
});

describe("productRepository на моках", () => {
  it("не показывает проданное и скрытое", async () => {
    const all = await productRepository.list({ pageSize: 60 });
    expect(all.items.every((item) => isPurchasable(item))).toBe(true);
    expect(all.total).toBe(products.filter((p) => isPurchasable(p)).length);
    expect(all.total).toBeLessThan(products.length);
  });

  it("сценарий из ТЗ: худи свободного кроя, L, до 18 000 ₸, со скидкой, Алматы", async () => {
    const result = await productRepository.list({
      styles: ["relaxed-fit"],
      category: "hoodies",
      sizes: ["L"],
      priceMax: 18_000,
      onlyDiscounted: true,
      city: "almaty",
    });
    expect(result.items.map((item) => item.slug)).toEqual(["hudi-bazovoe-futer"]);
  });

  it("находит товары по свободному тексту", async () => {
    const result = await productRepository.list({ text: "джинсы" });
    expect(result.items.length).toBeGreaterThanOrEqual(1);
  });

  it("возвращает карточку по slug и null для скрытого", async () => {
    expect((await productRepository.getBySlug("hudi-bazovoe-futer"))?.store.slug).toBe(
      "step-bright",
    );
    expect(await productRepository.getBySlug("top-v-rubchik-zhenskij")).toBeNull();
    expect(await productRepository.getBySlug("kurtka-steganaya-muzhskaya")).toBeNull();
  });

  it("отдаёт фасеты для фильтров", async () => {
    const facets = await productRepository.getFacets({ city: "almaty" });
    const sizes = facets.sizes.flatMap((group) => group.options.map((option) => option.value));
    expect(sizes).toContain("L");
    expect(sizes).toContain("W32");
    expect(facets.colors.length).toBeGreaterThan(5);
    expect(facets.priceMin).toBeLessThan(facets.priceMax ?? 0);
  });
});

describe("остальные репозитории", () => {
  it("storeRepository", async () => {
    expect(await storeRepository.list({ city: "almaty" })).toHaveLength(4);
    expect(await storeRepository.list({ city: "astana" })).toHaveLength(0);
    expect((await storeRepository.getBySlug("step-bright"))?.id).toBe("store-step-bright");
    expect((await storeRepository.getById("store-goldandblack"))?.slug).toBe("goldandblack");
    expect(await storeRepository.getBySlug("nope")).toBeNull();
  });

  it("collectionRepository", async () => {
    expect(await collectionRepository.list()).toHaveLength(8);
    expect((await collectionRepository.getBySlug("streetwear"))?.title).toBe("Streetwear");
    expect(await collectionRepository.getBySlug("nope")).toBeNull();
  });

  it("categoryRepository", async () => {
    expect((await categoryRepository.list()).length).toBeGreaterThan(0);
    expect((await categoryRepository.getBySlug("hoodies"))?.title).toBe("Худи и свитшоты");
  });
});
