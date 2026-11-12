import { describe, expect, it } from "vitest";
import { maskKzPhone, normalizeKzPhone } from "./phone";

describe("normalizeKzPhone", () => {
  it.each([
    "+7 (701) 123-45-67",
    "+77011234567",
    "87011234567",
    "77011234567",
    "7011234567",
    "8 701 123 45 67",
    "+7-701-123-45-67",
    "  +7 701 1234567 ",
  ])("«%s» → +77011234567", (input) => {
    expect(normalizeKzPhone(input)).toBe("+77011234567");
  });

  it.each([
    "",
    "abc",
    "+7 (701) 123-45",
    "+7 (701) 123-45-678",
    "+7 (601) 123-45-67",
    "+1 (415) 555-26-71",
    "123",
    "+7 701",
  ])("отклоняет «%s»", (input) => {
    expect(normalizeKzPhone(input)).toBeNull();
  });

  it("не принимает номер с лишней цифрой, а не обрезает его молча", () => {
    expect(normalizeKzPhone("+7 (701) 123-45-67 9")).toBeNull();
  });
});

describe("maskKzPhone", () => {
  it("маскирует по мере набора", () => {
    expect(maskKzPhone("")).toBe("");
    expect(maskKzPhone("7")).toBe("+7");
    expect(maskKzPhone("+7 7")).toBe("+7 (7");
    expect(maskKzPhone("+7 (70")).toBe("+7 (70");
    expect(maskKzPhone("+7 (701")).toBe("+7 (701)");
    expect(maskKzPhone("+7 (701)1")).toBe("+7 (701) 1");
    expect(maskKzPhone("+7 (701) 123-4")).toBe("+7 (701) 123-4");
    expect(maskKzPhone("+7 (701) 123-45-6")).toBe("+7 (701) 123-45-6");
  });

  it("форматирует полный номер, вставленный в любом виде", () => {
    expect(maskKzPhone("87011234567")).toBe("+7 (701) 123-45-67");
    expect(maskKzPhone("+77011234567")).toBe("+7 (701) 123-45-67");
    expect(maskKzPhone("7011234567")).toBe("+7 (701) 123-45-67");
  });

  it("обрезает лишнее", () => {
    expect(maskKzPhone("+7 (701) 123-45-6789")).toBe("+7 (701) 123-45-67");
  });

  it("позволяет стирать цифры с конца", () => {
    expect(maskKzPhone("+7 (701) 123-45-6")).toBe("+7 (701) 123-45-6");
    expect(maskKzPhone("+7 (701) 123-45-")).toBe("+7 (701) 123-45");
    expect(maskKzPhone("+7 (701) 123-4")).toBe("+7 (701) 123-4");
    expect(maskKzPhone("+7 (701) 123")).toBe("+7 (701) 123");
    expect(maskKzPhone("+7 (7")).toBe("+7 (7");
    expect(maskKzPhone("+7 (")).toBe("+7");
    expect(maskKzPhone("+")).toBe("+7");
  });

  it("результат маски нормализуется в тот же номер", () => {
    expect(normalizeKzPhone(maskKzPhone("87011234567"))).toBe("+77011234567");
  });
});
