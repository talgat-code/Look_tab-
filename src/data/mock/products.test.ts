import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { getDiscountPercent, getInStockSizes } from "@/lib/product";
import { SIZE_SYSTEMS } from "@/lib/sizes";
import { categories } from "./categories";
import { collections } from "./collections";
import { stores } from "./stores";

// vitest.setup.ts подменяет ./products тестовым набором; здесь проверяем настоящий каталог.
const { products } = await vi.importActual<typeof import("./products")>("./products");

describe("настоящий каталог бутиков", () => {
  it("у каждой вещи есть фото, и файлы на месте", () => {
    for (const product of products) {
      expect(product.images.length).toBeGreaterThan(0);
      for (const image of product.images) {
        expect(image.src).toMatch(/^\/images\/products\//);
        expect(existsSync(path.join(process.cwd(), "public", image.src!))).toBe(true);
      }
    }
  });

  it("цены со скидкой, размеры из сетки категории, есть в наличии", () => {
    for (const product of products) {
      expect(product.oldPrice).toBeGreaterThan(product.price);
      expect(getDiscountPercent(product)).toBeGreaterThan(0);
      const system = categories.find((c) => c.slug === product.category)!.sizeSystem;
      for (const v of product.variants) expect(SIZE_SYSTEMS[system]).toContain(v.size);
      expect(getInStockSizes(product).length).toBeGreaterThan(0);
    }
  });

  it("ссылки на магазины и подборки целы, slug уникальны", () => {
    const storeIds = new Set(stores.map((s) => s.id));
    const styleSlugs = new Set(collections.map((c) => c.slug));
    for (const product of products) {
      expect(storeIds).toContain(product.storeId);
      for (const style of product.styles) expect(styleSlugs).toContain(style);
    }
    expect(new Set(products.map((p) => p.slug)).size).toBe(products.length);
  });
});
