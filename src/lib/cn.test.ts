import { describe, expect, it } from "vitest";
import { cn } from "./cn";

describe("cn", () => {
  it("склеивает условные классы", () => {
    expect(cn("a", false && "b", undefined, "c")).toBe("a c");
  });

  it("разрешает конфликты утилит: побеждает последний класс", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
  });

  it("не принимает кастомный размер текста за цвет", () => {
    expect(cn("text-display-xl", "text-ink")).toBe("text-display-xl text-ink");
    expect(cn("text-label", "text-muted")).toBe("text-label text-muted");
  });

  it("заменяет один кастомный размер другим", () => {
    expect(cn("text-display-md", "text-display-lg")).toBe("text-display-lg");
  });
});
