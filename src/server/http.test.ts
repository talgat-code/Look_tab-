import { describe, expect, it } from "vitest";
import { isSameOrigin } from "./http";

const h = (init: Record<string, string>) => new Headers(init);

describe("isSameOrigin", () => {
  it("свой origin — да, чужой или без origin — нет", () => {
    expect(isSameOrigin(h({ origin: "https://looktab.kz", host: "looktab.kz" }))).toBe(true);
    expect(isSameOrigin(h({ origin: "http://localhost:3000", host: "localhost:3000" }))).toBe(true);
    expect(isSameOrigin(h({ origin: "https://evil.example", host: "looktab.kz" }))).toBe(false);
    expect(isSameOrigin(h({ host: "looktab.kz" }))).toBe(false);
    expect(isSameOrigin(h({ origin: "null", host: "looktab.kz" }))).toBe(false);
  });

  it("за прокси смотрит x-forwarded-host", () => {
    expect(
      isSameOrigin(
        h({
          origin: "https://looktab.kz",
          host: "internal:3000",
          "x-forwarded-host": "looktab.kz",
        }),
      ),
    ).toBe(true);
  });
});
