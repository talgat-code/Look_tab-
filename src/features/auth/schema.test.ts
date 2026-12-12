import { describe, expect, it } from "vitest";
import { requestCodeSchema, verifyCodeSchema } from "./schema";

describe("схемы входа", () => {
  it("почта приводится к нижнему регистру и обрезается", () => {
    expect(requestCodeSchema.parse({ email: "  Anna@Example.COM " })).toEqual({
      email: "anna@example.com",
    });
  });

  it("неверная почта — русская ошибка", () => {
    const result = requestCodeSchema.safeParse({ email: "anna@" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toMatch(/Введите адрес почты/);
  });

  it("код: только цифры, 6–10, пробелы убираются", () => {
    expect(verifyCodeSchema.parse({ email: "a@b.kz", code: "123 456" }).code).toBe("123456");
    expect(verifyCodeSchema.safeParse({ email: "a@b.kz", code: "12345" }).success).toBe(false);
    expect(verifyCodeSchema.safeParse({ email: "a@b.kz", code: "12345a" }).success).toBe(false);
  });
});
