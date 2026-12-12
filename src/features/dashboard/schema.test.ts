import { describe, expect, it } from "vitest";
import { productInputSchema, registerStoreSchema, storeSettingsSchema } from "./schema";

const product = {
  title: " Платье ",
  category: "dresses",
  gender: "women",
  price: "24000",
  oldPrice: "",
  variants: [{ size: "S", color: "black", inStock: true }],
};

describe("схемы кабинета", () => {
  it("товар: числа из строк, пустая старая цена — null, статус по умолчанию", () => {
    expect(productInputSchema.parse(product)).toMatchObject({
      title: "Платье",
      price: 24000,
      oldPrice: null,
      status: "active",
      styles: [],
    });
  });

  it("товар: старая цена должна быть больше, нужен хотя бы один вариант, цена целая", () => {
    const low = productInputSchema.safeParse({ ...product, oldPrice: "20000" });
    expect(low.success).toBe(false);
    expect(low.error?.issues[0]?.path).toEqual(["oldPrice"]);
    expect(productInputSchema.safeParse({ ...product, variants: [] }).success).toBe(false);
    expect(productInputSchema.safeParse({ ...product, price: "99.5" }).success).toBe(false);
    expect(productInputSchema.safeParse({ ...product, category: "../x" }).success).toBe(false);
  });

  it("регистрация: телефон нормализуется, город только из списка", () => {
    const parsed = registerStoreSchema.parse({
      storeName: "Basis",
      city: "almaty",
      contactName: "Айгерим",
      phone: "8 701 123 45 67",
      consent: true,
    });
    expect(parsed.phone).toBe("+77011234567");
    expect(
      registerStoreSchema.safeParse({ ...parsed, phone: "87011234567", city: "Алматы" }).success,
    ).toBe(false);
  });

  it("настройки: WhatsApp без плюса, пустой телефон допустим", () => {
    const parsed = storeSettingsSchema.parse({
      name: "Basis",
      address: "",
      phone: "",
      whatsapp: "+7 701 123 45 67",
      instagram: "@basis",
      workingHours: "",
      description: "",
    });
    expect(parsed).toMatchObject({ phone: "", whatsapp: "77011234567", instagram: "basis" });
  });
});
