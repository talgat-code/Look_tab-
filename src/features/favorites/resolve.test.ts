import { describe, expect, it } from "vitest";
import { productRepository } from "@/server/repositories";
import { MAX_FAVORITE_IDS, parseIdsParam, resolveFavorites } from "./resolve";

const idOf = async (slug: string) =>
  (await productRepository.getBySlug(slug, { includeUnavailable: true }))!.id;

describe("parseIdsParam", () => {
  it("разбирает список, убирает дубликаты и пробелы", () => {
    expect(parseIdsParam("p-001, p-002,p-001")).toEqual(["p-001", "p-002"]);
  });

  it("пустой параметр — пустой список, а не ошибка", () => {
    expect(parseIdsParam(null)).toEqual([]);
    expect(parseIdsParam("")).toEqual([]);
    expect(parseIdsParam(" , ")).toEqual([]);
  });

  it.each(["p-001,../etc/passwd", "p 001", "<script>", "a".repeat(65), "p-001;drop"])(
    "отклоняет странные id: %s",
    (raw) => {
      expect(parseIdsParam(raw)).toBeNull();
    },
  );

  it("отклоняет слишком длинный список", () => {
    const many = Array.from({ length: MAX_FAVORITE_IDS + 1 }, (_, i) => `p-${i}`).join(",");
    expect(parseIdsParam(many)).toBeNull();
    const ok = Array.from({ length: MAX_FAVORITE_IDS }, (_, i) => `p-${i}`).join(",");
    expect(parseIdsParam(ok)).toHaveLength(MAX_FAVORITE_IDS);
  });
});

describe("resolveFavorites", () => {
  it("доступный, проданный, скрытый и неизвестный: у каждого своё состояние, порядок сохранён", async () => {
    const ids = [
      await idOf("hudi-bazovoe-futer"),
      await idOf("kurtka-steganaya-muzhskaya"), // sold_out
      await idOf("top-v-rubchik-zhenskij"), // hidden
      "p-unknown",
    ];
    const entries = await resolveFavorites(ids);
    expect(entries.map((entry) => [entry.id, entry.state])).toEqual([
      [ids[0], "available"],
      [ids[1], "sold_out"],
      [ids[2], "gone"],
      ["p-unknown", "gone"],
    ]);
  });

  it("для скрытого товара данные не отдаются", async () => {
    const id = await idOf("top-v-rubchik-zhenskij");
    expect(await resolveFavorites([id])).toEqual([{ id, state: "gone" }]);
  });

  it("у проданного есть товар, чтобы показать название", async () => {
    const [entry] = await resolveFavorites([await idOf("kurtka-steganaya-muzhskaya")]);
    expect(entry?.state === "sold_out" && entry.product.title).toBeTruthy();
  });

  it("пустой список — пустой результат", async () => {
    expect(await resolveFavorites([])).toEqual([]);
  });
});
