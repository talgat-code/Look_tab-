import { describe, expect, it } from "vitest";
import { serializeJsonLd } from "./json-ld";

describe("serializeJsonLd", () => {
  it("не содержит сырых «<», поэтому </script> в данных не закроет тег", () => {
    const out = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("<");
    expect(out).toContain("\\u003c/script>");
  });

  it("результат остаётся валидным JSON с теми же данными", () => {
    const data = { name: "a < b", list: [1, "ё"] };
    expect(JSON.parse(serializeJsonLd(data))).toEqual(data);
  });
});
