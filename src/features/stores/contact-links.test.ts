import { describe, expect, it } from "vitest";
import {
  buildAvailabilityLink,
  buildInstagramLink,
  buildPhoneLink,
  buildWhatsAppLink,
} from "./contact-links";

describe("контактные ссылки магазина", () => {
  it("whatsapp: оставляет только цифры номера", () => {
    expect(buildWhatsAppLink({ whatsapp: "+7 (700) 000-00-01" })).toBe("https://wa.me/77000000001");
  });

  it("whatsapp: кодирует сообщение", () => {
    const url = buildWhatsAppLink({ whatsapp: "77000000001" }, "Привет & пока");
    expect(url).toBe(`https://wa.me/77000000001?text=${encodeURIComponent("Привет & пока")}`);
  });

  it("«Уточнить наличие» включает название товара и размер", () => {
    const url = new URL(
      buildAvailabilityLink({ whatsapp: "77000000001" }, { title: "Худи графит" }, "L"),
    );
    const text = url.searchParams.get("text");
    expect(text).toContain("Худи графит");
    expect(text).toContain("размер L");
  });

  it("«Уточнить наличие» без размера не упоминает размер", () => {
    const url = new URL(buildAvailabilityLink({ whatsapp: "77000000001" }, { title: "Худи" }));
    expect(url.searchParams.get("text")).not.toContain("размер");
  });

  it("телефон: tel: с плюсом", () => {
    expect(buildPhoneLink({ phone: "+77000000001" })).toBe("tel:+77000000001");
    expect(buildPhoneLink({ phone: "7 700 000 00 01" })).toBe("tel:+77000000001");
  });

  it("instagram: убирает @ и возвращает null, если профиля нет", () => {
    expect(buildInstagramLink({ instagram: "@basis.almaty" })).toBe(
      "https://instagram.com/basis.almaty",
    );
    expect(buildInstagramLink({ instagram: undefined })).toBeNull();
    expect(buildInstagramLink({ instagram: "  " })).toBeNull();
  });
});
