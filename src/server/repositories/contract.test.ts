import { beforeAll, describe, expect, it } from "vitest";
import { categories, collections, colors, products, stores } from "@/data/mock";
import { isPurchasable } from "@/lib/product";
import { createTestDb } from "@/server/supabase/testing/pglite";
import { pgliteRpc } from "@/server/supabase/testing/pglite-rpc";
import type { CatalogFacets, ProductQuery, ProductWithStore } from "@/types";
import { createMockProductRepository } from "./mock/product-repository";
import {
  createMockCategoryRepository,
  createMockCollectionRepository,
  createMockColorRepository,
  createMockStoreRepository,
} from "./mock/simple-repositories";
import { createDictionaryCache } from "./sql/dictionaries";
import { createSqlProductRepository } from "./sql/product-repository";
import {
  createSqlCategoryRepository,
  createSqlCollectionRepository,
  createSqlColorRepository,
  createSqlStoreRepository,
} from "./sql/simple-repositories";
import type {
  CategoryRepository,
  CollectionRepository,
  ColorRepository,
  ProductRepository,
  StoreRepository,
} from "./types";

/**
 * Контракт репозиториев: одни и те же ожидания для моков и для SQL-реализации
 * (функции Postgres из supabase/migrations, исполняемые в PGlite). Данные одни — сид из моков.
 */

interface Repos {
  products: ProductRepository;
  stores: StoreRepository;
  collections: CollectionRepository;
  categories: CategoryRepository;
  colors: ColorRepository;
}

const PURCHASABLE = products.filter((p) => isPurchasable(p)).length;
const slugs = (items: readonly ProductWithStore[]) => items.map((item) => item.slug);
const factories: [string, () => Promise<Repos>][] = [
  [
    "mock",
    async () => ({
      products: createMockProductRepository({ products, stores, categories, collections, colors }),
      stores: createMockStoreRepository(stores),
      collections: createMockCollectionRepository(collections),
      categories: createMockCategoryRepository(categories),
      colors: createMockColorRepository(colors),
    }),
  ],
  [
    "sql",
    async () => {
      const rpc = pgliteRpc(await createTestDb());
      const dictionaries = createDictionaryCache(rpc);
      return {
        products: createSqlProductRepository({ rpc, dictionaries }),
        stores: createSqlStoreRepository(rpc),
        collections: createSqlCollectionRepository(dictionaries),
        categories: createSqlCategoryRepository(dictionaries),
        colors: createSqlColorRepository(dictionaries),
      };
    },
  ],
];

const built = new Map<string, Repos>();

beforeAll(async () => {
  for (const [name, make] of factories) built.set(name, await make());
}, 60_000);

describe.each(factories.map(([name]) => name))("контракт репозиториев: %s", (name) => {
  const r = () => built.get(name)!;

  it("каталог отдаёт только доступные товары, с магазином и цветами", async () => {
    const result = await r().products.list({ pageSize: 60 });
    expect(result.total).toBe(PURCHASABLE);
    for (const item of result.items) {
      expect(isPurchasable(item)).toBe(true);
      expect(item.store.slug).toBeTruthy();
      expect(item.colors.length).toBeGreaterThan(0);
    }
  });

  it("сценарий из задания: худи, L, до 18 000 ₸, со скидкой", async () => {
    const result = await r().products.list({
      text: "худи",
      sizes: ["L"],
      priceMax: 18000,
      onlyDiscounted: true,
      city: "almaty",
    });
    expect(slugs(result.items)).toEqual(["hudi-bazovoe-futer"]);
  });

  it("поиск по форме слова и по цвету", async () => {
    expect(slugs((await r().products.list({ text: "джинсов" })).items)).toContain(
      "dzhinsy-pryamye-temnyj-denim",
    );
    expect((await r().products.list({ text: "индиго" })).total).toBeGreaterThan(0);
  });

  it("«32» из поиска находит джинсы W32; пол унисекс попадает к мужчинам", async () => {
    expect(slugs((await r().products.list({ sizes: ["32"] })).items)).toContain(
      "dzhinsy-pryamye-temnyj-denim",
    );
    const men = slugs((await r().products.list({ gender: "men", pageSize: 60 })).items);
    expect(men).toContain("futbolka-plotnyj-hlopok");
    expect(men).not.toContain("plate-midi-trikotazh");
  });

  it("сортировка по цене и пагинация", async () => {
    const asc = await r().products.list({ sort: "price_asc", pageSize: 60 });
    const prices = asc.items.map((item) => item.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    const page2 = await r().products.list({ pageSize: 5, page: 2 });
    expect(page2.items).toHaveLength(5);
    expect(page2.pageCount).toBe(Math.ceil(PURCHASABLE / 5));
    const beyond = await r().products.list({ pageSize: 5, page: 999 });
    expect(beyond.page).toBe(beyond.pageCount);
  });

  it("товар по slug: проданный только с includeUnavailable", async () => {
    expect((await r().products.getBySlug("hudi-bazovoe-futer"))?.title).toBe(
      "Худи базовое на плотном футере",
    );
    expect(await r().products.getBySlug("kurtka-steganaya-muzhskaya")).toBeNull();
    const sold = await r().products.getBySlug("kurtka-steganaya-muzhskaya", {
      includeUnavailable: true,
    });
    expect(sold?.status).toBe("sold_out");
    expect(await r().products.getBySlug("nope")).toBeNull();
  });

  it("listByIds сохраняет порядок и пропускает неизвестные", async () => {
    const all = (await r().products.list({ pageSize: 3 })).items;
    const ids = [all[2]!.id, "zzz", all[0]!.id];
    expect((await r().products.listByIds(ids)).map((item) => item.id)).toEqual([
      all[2]!.id,
      all[0]!.id,
    ]);
  });

  it("похожие — из других магазинов", async () => {
    const hoodie = (await r().products.getBySlug("hudi-bazovoe-futer"))!;
    const similar = await r().products.listSimilar(hoodie.id, 4);
    expect(similar.length).toBeGreaterThan(0);
    for (const item of similar) expect(item.storeId).not.toBe(hoodie.storeId);
  });

  it("счётчики по магазинам и стилям", async () => {
    const byStore = await r().products.countByStore({ city: "almaty" });
    expect(Object.values(byStore).reduce((a, b) => a + b, 0)).toBe(PURCHASABLE);
    const byStyle = await r().products.countByStyle({ city: "almaty" });
    expect(Object.keys(byStyle).sort()).toEqual(collections.map((c) => c.slug).sort());
  });

  it("счётчики фильтров", async () => {
    const facets = await r().products.getFacets({ city: "almaty" }, [
      { max: 20000 },
      { min: 20000 },
    ]);
    expect(facets.genders.map((g) => g.value)).toEqual(["women", "men"]);
    const allSizes = facets.sizes.flatMap((g) => g.options.map((o) => o.value));
    expect(allSizes).toEqual(expect.arrayContaining(["L", "W32", "38", "48"]));
    expect(facets.colors.length).toBeGreaterThan(5);
    expect(facets.priceRanges[0]! + facets.priceRanges[1]!).toBeGreaterThanOrEqual(PURCHASABLE);
  });

  it("магазины и справочники", async () => {
    expect(await r().stores.list({ city: "almaty" })).toHaveLength(3);
    const store = (await r().stores.getBySlug("step-bright"))!;
    expect(store.name).toBe("Step Bright");
    expect((await r().stores.getById(store.id))?.slug).toBe("step-bright");
    expect(await r().stores.getBySlug("nope")).toBeNull();
    expect(await r().collections.getBySlug("streetwear")).toMatchObject({ title: "Streetwear" });
    expect((await r().categories.getBySlug("jeans"))?.sizeSystem).toBe("jeans");
    expect((await r().colors.list()).map((c) => c.slug)).toContain("black");
  });
});

describe("SQL и моки дают одинаковые ответы", () => {
  const queries: ProductQuery[] = [
    {},
    { city: "almaty", gender: "women" },
    { category: "outerwear", sort: "price_desc" },
    { sizes: ["M", "W30"], colors: ["black"] },
    { styles: ["streetwear"], onlyDiscounted: true },
    { onlyLastSize: true },
    { onlyNew: true, sort: "discount" },
    { priceMin: 10000, priceMax: 30000, stores: ["step-bright"] },
    { text: "пальто" },
    { text: "футболка хлопок" },
  ];

  const normalizeFacets = (f: CatalogFacets) => f;

  it.each(queries.map((q) => [JSON.stringify(q), q] as const))("list %s", async (_, query) => {
    const mock = await built.get("mock")!.products.list({ ...query, pageSize: 60 });
    const sql = await built.get("sql")!.products.list({ ...query, pageSize: 60 });
    expect(sql.total).toBe(mock.total);
    expect(slugs(sql.items).sort()).toEqual(slugs(mock.items).sort());
  });

  it.each(queries.map((q) => [JSON.stringify(q), q] as const))("facets %s", async (_, query) => {
    const ranges = [{ max: 10000 }, { min: 10000, max: 20000 }, { min: 20000 }];
    const mock = await built.get("mock")!.products.getFacets(query, ranges);
    const sql = await built.get("sql")!.products.getFacets(query, ranges);
    expect(normalizeFacets(sql)).toEqual(normalizeFacets(mock));
  });
});
