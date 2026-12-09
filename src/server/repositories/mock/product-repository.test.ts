import { describe, expect, it } from "vitest";
import type { Category, Product, Store, StyleCollection } from "@/types";
import {
  createMockProductRepository,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
} from "./product-repository";

const NOW = new Date(2026, 10, 10, 12, 0);
const iso = (daysAgo: number) => new Date(2026, 10, 10 - daysAgo, 9).toISOString();

const stores: Store[] = [
  {
    id: "s1",
    slug: "one",
    name: "Один",
    city: "almaty",
    address: "a",
    phone: "+7",
    whatsapp: "7",
    workingHours: "",
    description: "",
  },
  {
    id: "s2",
    slug: "two",
    name: "Два",
    city: "astana",
    address: "a",
    phone: "+7",
    whatsapp: "7",
    workingHours: "",
    description: "",
  },
];
const categories: Category[] = [
  { slug: "hoodies", title: "Худи и свитшоты", sizeSystem: "letter" },
  { slug: "pants", title: "Брюки и джинсы", sizeSystem: "jeans" },
  { slug: "tshirts", title: "Футболки", sizeSystem: "letter" },
];
const collections: StyleCollection[] = [
  { slug: "streetwear", title: "Streetwear", description: "" },
  { slug: "classic", title: "Классика", description: "" },
];

function product(id: string, overrides: Partial<Product> = {}): Product {
  return {
    id,
    slug: `slug-${id}`,
    storeId: "s1",
    title: `Товар ${id}`,
    description: "",
    category: "hoodies",
    gender: "unisex",
    styles: ["streetwear"],
    price: 10000,
    currency: "KZT",
    images: [],
    variants: [
      { size: "M", color: "чёрный", inStock: true },
      { size: "L", color: "чёрный", inStock: true },
    ],
    createdAt: iso(30),
    updatedAt: iso(1),
    status: "active",
    ...overrides,
  };
}

function repo(products: Product[]) {
  return createMockProductRepository({ products, stores, categories, collections, now: () => NOW });
}

const ids = async (promise: ReturnType<ReturnType<typeof repo>["list"]>) =>
  (await promise).items.map((item) => item.id);

describe("доступность товаров", () => {
  it("скрывает sold_out, hidden и active без размеров в наличии", async () => {
    const r = repo([
      product("ok"),
      product("sold", { status: "sold_out" }),
      product("hidden", { status: "hidden" }),
      product("empty", { variants: [{ size: "M", color: "x", inStock: false }] }),
    ]);
    expect(await ids(r.list())).toEqual(["ok"]);
    expect(await r.getBySlug("slug-sold")).toBeNull();
    expect(await r.getBySlug("slug-empty")).toBeNull();
  });

  it("пропускает товары, у которых нет магазина", async () => {
    const r = repo([product("orphan", { storeId: "missing" }), product("ok")]);
    expect(await ids(r.list())).toEqual(["ok"]);
  });

  it("присоединяет магазин к товару", async () => {
    const found = await repo([product("a")]).getBySlug("slug-a");
    expect(found?.store.name).toBe("Один");
  });
});

describe("текстовый поиск", () => {
  const r = repo([
    product("a", { title: "Худи свободного кроя", description: "Мягкий футер" }),
    product("b", { title: "Джинсы прямые", category: "pants", styles: ["classic"] }),
    product("c", { title: "Футболка", storeId: "s2", category: "tshirts" }),
  ]);

  it("ищет без учёта регистра и ё/е", async () => {
    expect(await ids(r.list({ text: "ХУДИ" }))).toEqual(["a"]);
    expect(await ids(r.list({ text: "чёрный" }))).toHaveLength(3);
    expect(await ids(r.list({ text: "черный" }))).toHaveLength(3);
  });

  it("находит по описанию, магазину, категории и названию подборки", async () => {
    expect(await ids(r.list({ text: "футер" }))).toEqual(["a"]);
    expect(await ids(r.list({ text: "Два" }))).toEqual(["c"]);
    expect(await ids(r.list({ text: "брюки" }))).toEqual(["b"]);
    expect(await ids(r.list({ text: "классика" }))).toEqual(["b"]);
  });

  it("требует совпадения всех слов запроса", async () => {
    expect(await ids(r.list({ text: "худи кроя" }))).toEqual(["a"]);
    expect(await ids(r.list({ text: "худи джинсы" }))).toEqual([]);
  });

  it("находит формы слова по основе: «джинсов» → «джинсы»", async () => {
    expect(await ids(r.list({ text: "джинсов" }))).toEqual(["b"]);
  });

  it("пустой или состоящий из пробелов запрос не фильтрует", async () => {
    expect(await ids(r.list({ text: "   " }))).toHaveLength(3);
  });
});

describe("фильтры", () => {
  const r = repo([
    product("cheap", { price: 5000, createdAt: iso(100) }),
    product("sale", { price: 9000, oldPrice: 12000, createdAt: iso(100) }),
    product("fresh", { price: 15000, createdAt: iso(2), styles: ["classic"] }),
    product("astana", { storeId: "s2", price: 7000, createdAt: iso(100) }),
    product("last", {
      price: 20000,
      createdAt: iso(100),
      variants: [
        { size: "XL", color: "x", inStock: true },
        { size: "S", color: "x", inStock: false },
      ],
    }),
    product("pants", { category: "pants", price: 8000, createdAt: iso(100) }),
  ]);

  it("по городу магазина", async () => {
    expect(await ids(r.list({ city: "astana" }))).toEqual(["astana"]);
  });

  it("по размеру: достаточно одного совпавшего размера в наличии", async () => {
    expect(await ids(r.list({ sizes: ["XL"] }))).toEqual(["last"]);
    expect((await ids(r.list({ sizes: ["XL", "M"] }))).sort()).toEqual(
      ["astana", "cheap", "fresh", "pants", "sale", "last"].sort(),
    );
  });

  it("не считает распроданный размер доступным", async () => {
    expect(await ids(r.list({ sizes: ["S"] }))).toEqual([]);
  });

  it("по диапазону цены включительно", async () => {
    expect(await ids(r.list({ priceMin: 7000, priceMax: 9000, sort: "price_asc" }))).toEqual([
      "astana",
      "pants",
      "sale",
    ]);
  });

  it("по стилю (любая из подборок)", async () => {
    expect(await ids(r.list({ styles: ["classic"] }))).toEqual(["fresh"]);
    expect((await ids(r.list({ styles: ["classic", "streetwear"] }))).length).toBe(6);
  });

  it("только со скидкой", async () => {
    expect(await ids(r.list({ onlyDiscounted: true }))).toEqual(["sale"]);
  });

  it("только последний размер", async () => {
    expect(await ids(r.list({ onlyLastSize: true }))).toEqual(["last"]);
  });

  it("только новинки", async () => {
    expect(await ids(r.list({ onlyNew: true }))).toEqual(["fresh"]);
  });

  it("по категории и магазину", async () => {
    expect(await ids(r.list({ category: "pants" }))).toEqual(["pants"]);
    expect(await ids(r.list({ storeId: "s2" }))).toEqual(["astana"]);
  });

  it("комбинирует фильтры через И", async () => {
    expect(await ids(r.list({ onlyDiscounted: true, priceMax: 5000 }))).toEqual([]);
    expect(await ids(r.list({ onlyDiscounted: true, priceMax: 10000, sizes: ["M"] }))).toEqual([
      "sale",
    ]);
  });
});

describe("сортировка", () => {
  const r = repo([
    product("old", { price: 3000, createdAt: iso(50) }),
    product("new", { price: 9000, createdAt: iso(1) }),
    product("mid", { price: 6000, createdAt: iso(10) }),
  ]);

  it("по умолчанию — сначала новинки", async () => {
    expect(await ids(r.list())).toEqual(["new", "mid", "old"]);
    expect(await ids(r.list({ sort: "newest" }))).toEqual(["new", "mid", "old"]);
  });

  it("по возрастанию и убыванию цены", async () => {
    expect(await ids(r.list({ sort: "price_asc" }))).toEqual(["old", "mid", "new"]);
    expect(await ids(r.list({ sort: "price_desc" }))).toEqual(["new", "mid", "old"]);
  });

  it("при равной цене порядок стабилен: новее выше", async () => {
    const same = repo([
      product("a", { price: 100, createdAt: iso(5) }),
      product("b", { price: 100, createdAt: iso(1) }),
    ]);
    expect(await ids(same.list({ sort: "price_asc" }))).toEqual(["b", "a"]);
  });
});

describe("пагинация", () => {
  const many = Array.from({ length: 25 }, (_, i) =>
    product(String(i + 1).padStart(2, "0"), { createdAt: iso(i + 1) }),
  );
  const r = repo(many);

  it("возвращает страницу и метаданные", async () => {
    const result = await r.list({ page: 2, pageSize: 10 });
    expect(result.items).toHaveLength(10);
    expect(result.items[0]?.id).toBe("11");
    expect(result).toMatchObject({ total: 25, page: 2, pageSize: 10, pageCount: 3 });
  });

  it("последняя страница неполная", async () => {
    const result = await r.list({ page: 3, pageSize: 10 });
    expect(result.items).toHaveLength(5);
  });

  it("страница за пределами диапазона сводится к последней", async () => {
    expect((await r.list({ page: 99, pageSize: 10 })).page).toBe(3);
    expect((await r.list({ page: 0, pageSize: 10 })).page).toBe(1);
    expect((await r.list({ page: -4, pageSize: 10 })).page).toBe(1);
  });

  it("использует размер страницы по умолчанию и ограничивает максимальный", async () => {
    expect((await r.list()).pageSize).toBe(DEFAULT_PAGE_SIZE);
    expect((await r.list({ pageSize: 10_000 })).pageSize).toBe(MAX_PAGE_SIZE);
    expect((await r.list({ pageSize: 0 })).pageSize).toBe(1);
  });

  it("пустой результат — одна пустая страница", async () => {
    const result = await r.list({ text: "нет такого" });
    expect(result).toMatchObject({ items: [], total: 0, page: 1, pageCount: 1 });
  });
});

describe("listByIds и getFacets", () => {
  const r = repo([
    product("a", { price: 5000 }),
    product("b", { price: 9000, status: "sold_out" }),
    product("c", {
      price: 15000,
      storeId: "s2",
      variants: [{ size: "XL", color: "x", inStock: true }],
    }),
  ]);

  it("listByIds сохраняет порядок и пропускает недоступные и неизвестные", async () => {
    const result = await r.listByIds(["c", "b", "zzz", "a"]);
    expect(result.map((item) => item.id)).toEqual(["c", "a"]);
  });

  const flatSizes = (facets: Awaited<ReturnType<typeof r.getFacets>>) =>
    facets.sizes.flatMap((group) => group.options.map((option) => option.value));

  it("getFacets считает размеры и цены только по доступным товарам", async () => {
    const facets = await r.getFacets();
    expect(flatSizes(facets)).toEqual(["M", "L", "XL"]);
    expect(facets.priceMin).toBe(5000);
    expect(facets.priceMax).toBe(15000);
  });

  it("getFacets учитывает город", async () => {
    const facets = await r.getFacets({ city: "astana" });
    expect(flatSizes(facets)).toEqual(["XL"]);
    expect([facets.priceMin, facets.priceMax]).toEqual([15000, 15000]);
  });

  it("getFacets для пустой выборки возвращает null-границы", async () => {
    const facets = await r.getFacets({ city: "nowhere" });
    expect(facets.sizes).toEqual([]);
    expect(facets.priceMin).toBeNull();
    expect(facets.priceMax).toBeNull();
  });
});

describe("getFacets: счётчики", () => {
  const r = createMockProductRepository({
    stores,
    categories,
    collections,
    colors: [
      { slug: "black", title: "чёрный", hex: "#111111" },
      { slug: "white", title: "белый", hex: "#ffffff" },
    ],
    now: () => NOW,
    products: [
      product("w1", {
        gender: "women",
        category: "tshirts",
        price: 8000,
        oldPrice: 10000,
        variants: [{ size: "S", color: "white", inStock: true }],
      }),
      product("m1", {
        gender: "men",
        category: "pants",
        price: 25000,
        variants: [
          { size: "W30", color: "black", inStock: true },
          { size: "W32", color: "black", inStock: true },
        ],
      }),
      product("u1", {
        gender: "unisex",
        price: 15000,
        variants: [
          { size: "M", color: "black", inStock: true },
          { size: "L", color: "white", inStock: false },
        ],
      }),
    ],
  });

  const count = (options: { value: string; count: number }[], value: string) =>
    options.find((option) => option.value === value)?.count;

  it("унисекс считается и женщинам, и мужчинам", async () => {
    const facets = await r.getFacets();
    expect(count(facets.genders, "women")).toBe(2);
    expect(count(facets.genders, "men")).toBe(2);
  });

  it("счётчик измерения не учитывает собственный выбор, но учитывает остальные", async () => {
    const facets = await r.getFacets({ gender: "women" });
    // Пол выбран, но счётчики пола считаются без него.
    expect(count(facets.genders, "men")).toBe(2);
    // Категории — уже с учётом пола: брюки только мужские, поэтому 0, но значение видно.
    expect(count(facets.categories, "pants")).toBe(0);
    expect(count(facets.categories, "tshirts")).toBe(1);
    expect(count(facets.categories, "hoodies")).toBe(1);
  });

  it("размеры сгруппированы по сеткам, распроданный размер не считается", async () => {
    const facets = await r.getFacets();
    expect(facets.sizes.map((group) => group.system)).toEqual(["letter", "jeans"]);
    expect(facets.sizes[0]!.options.map((o) => o.value)).toEqual(["S", "M"]);
    expect(facets.sizes[1]!.options.map((o) => o.value)).toEqual(["W30", "W32"]);
  });

  it("неоднозначный размер (46: RU и обувь) попадает в сетку товара", async () => {
    const rr = createMockProductRepository({
      stores,
      categories,
      collections,
      now: () => NOW,
      products: [
        product("ru", {
          variants: ["46", "48", "50"].map((size) => ({ size, color: "x", inStock: true })),
        }),
      ],
    });
    const facets = await rr.getFacets();
    expect(facets.sizes).toEqual([
      {
        system: "ru",
        options: ["46", "48", "50"].map((v) => ({ value: v, label: v, count: 1 })),
      },
    ]);
  });

  it("цвета — в порядке справочника, с подписью и оттенком, только в наличии", async () => {
    const facets = await r.getFacets();
    expect(facets.colors).toEqual([
      { value: "black", label: "чёрный", hex: "#111111", count: 2 },
      { value: "white", label: "белый", hex: "#ffffff", count: 1 },
    ]);
  });

  it("флажки и ценовые диапазоны считаются по остальным условиям", async () => {
    const facets = await r.getFacets({ gender: "men" }, [{ max: 20000 }, { min: 20000 }]);
    expect(facets.flags.sale).toBe(0);
    expect(facets.priceRanges).toEqual([1, 1]);
  });

  it("выбранное значение без товаров остаётся в списке с нулём", async () => {
    const facets = await r.getFacets({ colors: ["red"], stores: ["ghost"] });
    expect(count(facets.colors, "red")).toBe(0);
    expect(count(facets.stores, "ghost")).toBe(0);
  });

  it("list: «32» из поиска находит джинсы W32, цвет фильтруется по наличию", async () => {
    expect(await ids(r.list({ sizes: ["32"] }))).toEqual(["m1"]);
    expect(await ids(r.list({ colors: ["white"] }))).toEqual(["w1"]);
    expect((await ids(r.list({ gender: "men" }))).sort()).toEqual(["m1", "u1"]);
  });

  it("list: фильтр по slug магазина", async () => {
    expect((await r.list({ stores: ["two"] })).total).toBe(0);
    expect((await r.list({ stores: ["one"] })).total).toBe(3);
  });

  it("товар получает цвета из справочника, неизвестный — с нейтральным оттенком", async () => {
    const [item] = await r.listByIds(["u1"]);
    expect(item!.colors.map((c) => c.title)).toEqual(["чёрный", "белый"]);
    const other = createMockProductRepository({
      stores,
      categories,
      collections,
      now: () => NOW,
      products: [product("x")],
    });
    const [x] = await other.listByIds(["x"]);
    expect(x!.colors[0]).toMatchObject({ slug: "чёрный", title: "чёрный" });
  });
});

describe("сортировка по скидке", () => {
  const r = repo([
    product("small", { price: 9000, oldPrice: 10000, createdAt: iso(1) }),
    product("big", { price: 5000, oldPrice: 10000, createdAt: iso(50) }),
    product("none", { price: 3000, createdAt: iso(2) }),
    product("mid", { price: 7000, oldPrice: 10000, createdAt: iso(20) }),
  ]);

  it("сначала большая скидка, без скидки в конце", async () => {
    expect(await ids(r.list({ sort: "discount" }))).toEqual(["big", "mid", "small", "none"]);
  });
});

describe("доступ к недоступным товарам", () => {
  const r = repo([
    product("ok"),
    product("sold", { status: "sold_out" }),
    product("hidden", { status: "hidden" }),
    product("empty", { variants: [{ size: "M", color: "x", inStock: false }] }),
  ]);

  it("getBySlug с includeUnavailable отдаёт sold_out, hidden и товар без размеров", async () => {
    expect((await r.getBySlug("slug-sold", { includeUnavailable: true }))?.status).toBe("sold_out");
    expect((await r.getBySlug("slug-hidden", { includeUnavailable: true }))?.status).toBe("hidden");
    expect(await r.getBySlug("slug-empty", { includeUnavailable: true })).not.toBeNull();
    expect(await r.getBySlug("slug-missing", { includeUnavailable: true })).toBeNull();
  });

  it("без includeUnavailable они по-прежнему скрыты", async () => {
    expect(await r.getBySlug("slug-sold")).toBeNull();
    expect(await r.getBySlug("slug-hidden")).toBeNull();
  });

  it("listByIds с includeUnavailable сохраняет порядок и пропускает только неизвестные", async () => {
    const result = await r.listByIds(["hidden", "zzz", "ok", "sold"], { includeUnavailable: true });
    expect(result.map((item) => item.id)).toEqual(["hidden", "ok", "sold"]);
  });
});

describe("listSimilar", () => {
  const r = repo([
    product("base", { storeId: "s1", styles: ["streetwear", "classic"] }),
    product("both", { storeId: "s2", styles: ["streetwear", "classic"], createdAt: iso(40) }),
    product("one-new", { storeId: "s2", styles: ["streetwear"], createdAt: iso(1) }),
    product("one-old", { storeId: "s2", styles: ["classic"], createdAt: iso(60) }),
    product("same-store", { storeId: "s1", styles: ["streetwear", "classic"] }),
    product("other-style", { storeId: "s2", styles: ["sport"] }),
    product("sold", { storeId: "s2", styles: ["streetwear"], status: "sold_out" }),
  ]);

  it("тот же стиль, другой магазин, только доступные; больше общих подборок — выше, затем новее", async () => {
    const result = await r.listSimilar("base");
    expect(result.map((item) => item.id)).toEqual(["both", "one-new", "one-old"]);
  });

  it("уважает limit", async () => {
    expect(await r.listSimilar("base", 2)).toHaveLength(2);
    expect(await r.listSimilar("base", 0)).toEqual([]);
  });

  it("для неизвестного товара или товара без стилей пусто", async () => {
    expect(await r.listSimilar("nope")).toEqual([]);
    const bare = repo([product("a", { styles: [] }), product("b", { storeId: "s2" })]);
    expect(await bare.listSimilar("a")).toEqual([]);
  });

  it("не возвращает сам товар", async () => {
    expect((await r.listSimilar("base")).some((item) => item.id === "base")).toBe(false);
  });
});

describe("countByStyle", () => {
  const r = repo([
    product("a", { styles: ["streetwear"] }),
    product("b", { styles: ["streetwear", "classic"] }),
    product("c", { styles: ["classic"], status: "sold_out" }),
    product("d", { styles: ["streetwear"], storeId: "s2" }),
  ]);

  it("считает только доступные товары; подборки без товаров дают 0", async () => {
    expect(await r.countByStyle()).toEqual({ streetwear: 3, classic: 1 });
  });

  it("учитывает город", async () => {
    expect(await r.countByStyle({ city: "astana" })).toEqual({ streetwear: 1, classic: 0 });
  });
});

describe("countByStore", () => {
  const r = repo([
    product("a"),
    product("b"),
    product("c", { status: "sold_out" }),
    product("d", { storeId: "s2" }),
  ]);

  it("считает только доступные товары каждого магазина", async () => {
    expect(await r.countByStore()).toEqual({ s1: 2, s2: 1 });
  });

  it("учитывает город", async () => {
    expect(await r.countByStore({ city: "astana" })).toEqual({ s2: 1 });
  });
});

describe("resolveImages", () => {
  it("подменяет фото товара функцией, но не меняет остальное", async () => {
    const withImages = createMockProductRepository({
      products: [product("a")],
      stores,
      categories,
      collections,
      resolveImages: (p) => [{ src: `/images/${p.slug}.jpg`, alt: "alt" }],
    });
    const found = await withImages.getBySlug("slug-a");
    expect(found?.images).toEqual([{ src: "/images/slug-a.jpg", alt: "alt" }]);
  });
});
