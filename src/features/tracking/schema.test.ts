import { describe, expect, it } from "vitest";
import { MAX_EVENTS_PER_BATCH, trackingBatchSchema } from "./schema";

describe("trackingBatchSchema", () => {
  it("принимает события с id базы и моков", () => {
    const parsed = trackingBatchSchema.safeParse({
      events: [
        { type: "card_view", productId: "p-001", source: "catalog" },
        {
          type: "contact_click",
          productId: "0b0f1c2e-1111-5aaa-8bbb-000000000001",
          storeId: "store-1",
        },
      ],
    });
    expect(parsed.success).toBe(true);
  });

  it("отклоняет неизвестный тип, лишние символы и слишком большую пачку", () => {
    expect(trackingBatchSchema.safeParse({ events: [{ type: "purchase" }] }).success).toBe(false);
    expect(
      trackingBatchSchema.safeParse({ events: [{ type: "card_view", productId: "x'; drop" }] })
        .success,
    ).toBe(false);
    expect(
      trackingBatchSchema.safeParse({
        events: Array.from({ length: MAX_EVENTS_PER_BATCH + 1 }, () => ({ type: "card_view" })),
      }).success,
    ).toBe(false);
    expect(trackingBatchSchema.safeParse({ events: [] }).success).toBe(false);
  });
});
