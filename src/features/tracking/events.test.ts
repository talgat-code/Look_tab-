import { describe, expect, it } from "vitest";
import { createContactClick, createTrackingEvent } from "./events";

const NOW = new Date("2026-11-10T09:00:00.000Z");

describe("события учёта", () => {
  it("ставит тип и время в ISO", () => {
    expect(createTrackingEvent("store_view", { storeId: "s1" }, NOW)).toEqual({
      type: "store_view",
      storeId: "s1",
      createdAt: "2026-11-10T09:00:00.000Z",
    });
  });

  it("не включает пустые поля", () => {
    const event = createTrackingEvent("card_view", {}, NOW);
    expect(Object.keys(event).sort()).toEqual(["createdAt", "type"]);
  });

  it("переход к продавцу содержит товар, магазин и источник", () => {
    expect(createContactClick("p-1", "s-1", "catalog", NOW)).toEqual({
      type: "contact_click",
      productId: "p-1",
      storeId: "s-1",
      source: "catalog",
      createdAt: "2026-11-10T09:00:00.000Z",
    });
  });
});
