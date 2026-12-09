import { describe, expect, it } from "vitest";
import {
  buildAvailabilityLink,
  build2GisLink,
  buildAvailabilityMessage,
  buildInstagramLink,
  buildPhoneLink,
  buildWhatsAppLink,
} from "./contact-links";

const product = { title: "Худи графит", price: 17900 };
const store = { whatsapp: "77000000001", phone: "+77000000001" };

describe("контактные ссылки магазина", () => {
  it("whatsapp: оставляет только цифры номера", () => {
    expect(buildWhatsAppLink({ whatsapp: "+7 (700) 000-00-01" })).toBe("https://wa.me/77000000001");
  });

  it("whatsapp: кодирует сообщение", () => {
    const url = buildWhatsAppLink({ whatsapp: "77000000001" }, "Привет & пока");
    expect(url).toBe(`https://wa.me/77000000001?text=${encodeURIComponent("Привет & пока")}`);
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

describe("сообщение «Уточнить наличие»", () => {
  it("повторяет формулировку из ТЗ: название, размер, цена", () => {
    expect(buildAvailabilityMessage(product, { size: "L" })).toBe(
      "Здравствуйте! Увидел(а) на LookTab: Худи графит, размер L, 17 900 ₸. Есть ли в наличии?",
    );
  });

  it("без размера не упоминает размер", () => {
    expect(buildAvailabilityMessage(product)).toBe(
      "Здравствуйте! Увидел(а) на LookTab: Худи графит, 17 900 ₸. Есть ли в наличии?",
    );
  });

  it("добавляет цвет, если он выбран", () => {
    expect(buildAvailabilityMessage(product, { size: "M", color: "графит" })).toContain(
      "размер M, графит, 17 900 ₸",
    );
  });

  it("ссылка на товар идёт отдельной строкой в конце", () => {
    const message = buildAvailabilityMessage(product, {
      size: "L",
      url: "https://looktab.example/product/hudi",
    });
    expect(message.endsWith("Есть ли в наличии?\nhttps://looktab.example/product/hudi")).toBe(true);
  });

  it("цена без неразрывных пробелов", () => {
    expect(buildAvailabilityMessage(product)).not.toContain(" ");
  });
});

describe("buildAvailabilityLink", () => {
  it("whatsapp: открывает wa.me с готовым текстом и выбранным размером", () => {
    const link = buildAvailabilityLink(store, product, { size: "L" });
    expect(link.kind).toBe("whatsapp");
    const url = new URL(link.href);
    expect(url.origin + url.pathname).toBe("https://wa.me/77000000001");
    expect(url.searchParams.get("text")).toContain("Худи графит, размер L");
  });

  it("без whatsapp ведёт на tel:", () => {
    const link = buildAvailabilityLink({ whatsapp: "", phone: "+77000000002" }, product);
    expect(link).toEqual({ kind: "phone", href: "tel:+77000000002" });
  });

  it("пробелы и символы в whatsapp не считаются номером", () => {
    expect(buildAvailabilityLink({ whatsapp: " - ", phone: "+77000000002" }, product).kind).toBe(
      "phone",
    );
  });
});

describe("build2GisLink", () => {
  it("ищет адрес в городе магазина, адрес закодирован", () => {
    expect(build2GisLink({ city: "almaty", address: "ул. Абая, 10" })).toBe(
      "https://2gis.kz/almaty/search/%D1%83%D0%BB.%20%D0%90%D0%B1%D0%B0%D1%8F%2C%2010",
    );
  });
});
