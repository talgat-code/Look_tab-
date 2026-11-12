import { describe, expect, it } from "vitest";
import { getCatalog } from "@/features/catalog/get-catalog";
import { parseProductQuery } from "@/lib/url-state";
import { heroExampleHref, heroExampleQueries, type HeroExampleKey } from "./examples";

const keys = Object.keys(heroExampleQueries) as HeroExampleKey[];

describe("примеры запросов на главной", () => {
  it.each(keys)("«%s»: ссылка ведёт в каталог и восстанавливается в те же фильтры", (key) => {
    const href = heroExampleHref(key);
    expect(href.startsWith("/catalog?")).toBe(true);
    const params = new URLSearchParams(href.split("?")[1]);
    expect(parseProductQuery(params)).toEqual(heroExampleQueries[key]);
  });

  it.each(keys)("«%s»: пример находит хотя бы одну вещь на демо-данных", async (key) => {
    const params = Object.fromEntries(new URLSearchParams(heroExampleHref(key).split("?")[1]));
    const { result } = await getCatalog(params);
    expect(result.total).toBeGreaterThan(0);
  });
});
