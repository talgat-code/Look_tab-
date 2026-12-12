import { describe, expect, it } from "vitest";
import { accountPatchSchema, mySizesSchema, profileFormSchema } from "./schema";

const ID = "6f1c1c52-7f2c-5c43-9a7e-0b7a1d1b2c3d";

describe("схемы аккаунта", () => {
  it("мой размер: неизвестные отброшены, повторы убраны, порядок сеток", () => {
    expect(mySizesSchema.parse(["L", "S", "L", "99", "W30", "40"])).toEqual([
      "S",
      "L",
      "40",
      "W30",
    ]);
  });

  it("профиль: пустой город — null, неизвестный — ошибка, длинное имя — ошибка", () => {
    expect(profileFormSchema.parse({ displayName: " Анна ", city: "", mySizes: [] })).toEqual({
      displayName: "Анна",
      city: null,
      mySizes: [],
    });
    expect(
      profileFormSchema.safeParse({ displayName: "", city: "paris", mySizes: [] }).success,
    ).toBe(false);
    expect(
      profileFormSchema.safeParse({ displayName: "x".repeat(61), city: "", mySizes: [] }).success,
    ).toBe(false);
  });

  it("синхронизация: только UUID, лишние поля запрещены", () => {
    expect(accountPatchSchema.parse({ favorites: { add: [ID] } })).toEqual({
      favorites: { add: [ID], remove: [] },
    });
    expect(accountPatchSchema.safeParse({ favorites: { add: ["p-001"] } }).success).toBe(false);
    expect(accountPatchSchema.safeParse({ role: "admin" }).success).toBe(false);
  });
});
