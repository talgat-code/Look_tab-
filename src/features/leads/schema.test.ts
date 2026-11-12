import { describe, expect, it } from "vitest";
import { ru } from "@/content/ru";
import { parseLead } from "./schema";

const v = ru.leads.validation;

const valid = {
  storeName: "Basis",
  city: "Алматы",
  contactName: "Айгерим",
  phone: "+7 (701) 123-45-67",
  instagram: "",
  message: "",
  consent: true,
};

describe("parseLead: валидная заявка", () => {
  it("нормализует телефон, обрезает пробелы, пустые необязательные поля", () => {
    const result = parseLead({
      ...valid,
      storeName: "  Basis  ",
      phone: "8 701 123 45 67",
    });
    expect(result).toEqual({
      ok: true,
      data: {
        storeName: "Basis",
        city: "Алматы",
        contactName: "Айгерим",
        phone: "+77011234567",
        instagram: undefined,
        message: "",
        consent: true,
      },
    });
  });

  it("нормализует Instagram из ссылки", () => {
    const result = parseLead({ ...valid, instagram: "https://instagram.com/basis.almaty/" });
    expect(result.ok && result.data.instagram).toBe("basis.almaty");
  });

  it("необязательные поля можно не передавать вовсе", () => {
    const { instagram, message, ...rest } = valid;
    void instagram;
    void message;
    expect(parseLead(rest).ok).toBe(true);
  });
});

describe("parseLead: ошибки", () => {
  it("пустая форма: сообщения по каждому обязательному полю", () => {
    const result = parseLead({
      storeName: "",
      city: "",
      contactName: "",
      phone: "",
      consent: false,
    });
    expect(result).toEqual({
      ok: false,
      errors: {
        storeName: v.storeNameRequired,
        city: v.cityRequired,
        contactName: v.contactNameRequired,
        phone: v.phoneInvalid,
        consent: v.consentRequired,
      },
    });
  });

  it("неполный и чужой телефон", () => {
    for (const phone of ["+7 (701) 123", "+1 415 555 2671", "abc"]) {
      const result = parseLead({ ...valid, phone });
      expect(result.ok === false && result.errors.phone).toBe(v.phoneInvalid);
    }
  });

  it("согласие должно быть именно true", () => {
    for (const consent of [false, "true", 1, undefined]) {
      const result = parseLead({ ...valid, consent });
      expect(result.ok === false && result.errors.consent).toBe(v.consentRequired);
    }
  });

  it("слишком длинные значения", () => {
    expect(parseLead({ ...valid, storeName: "я".repeat(101) })).toMatchObject({
      ok: false,
      errors: { storeName: v.storeNameTooLong },
    });
    expect(parseLead({ ...valid, message: "я".repeat(1001) })).toMatchObject({
      ok: false,
      errors: { message: v.messageTooLong },
    });
  });

  it("Instagram, не похожий на профиль", () => {
    expect(parseLead({ ...valid, instagram: "два слова" })).toMatchObject({
      ok: false,
      errors: { instagram: v.instagramInvalid },
    });
  });

  it("отсутствующие и неверного типа поля дают русские сообщения, а не английские от zod", () => {
    const result = parseLead({ consent: true });
    expect(result).toMatchObject({
      ok: false,
      errors: {
        storeName: v.storeNameRequired,
        city: v.cityRequired,
        contactName: v.contactNameRequired,
        phone: v.phoneInvalid,
      },
    });
    for (const message of Object.values(result.ok === false ? result.errors : {})) {
      expect(message).not.toMatch(/Invalid input|expected/);
    }
  });

  it("не падает на мусоре вместо объекта", () => {
    for (const junk of [null, undefined, "строка", 42, []]) {
      expect(parseLead(junk).ok).toBe(false);
    }
  });

  it("значения неверных типов не проходят", () => {
    expect(parseLead({ ...valid, storeName: 123 }).ok).toBe(false);
    expect(parseLead({ ...valid, phone: { a: 1 } }).ok).toBe(false);
  });
});
