import { describe, expect, it } from "vitest";
import { formatNumber, formatPrice } from "./format-price";

const NBSP = " ";

describe("formatPrice", () => {
  it("форматирует цену с неразрывным пробелом перед знаком тенге", () => {
    expect(formatPrice(20000)).toBe(`20${NBSP}000${NBSP}₸`);
  });

  it("группирует тысячи неразрывными пробелами", () => {
    expect(formatPrice(1234567)).toBe(`1${NBSP}234${NBSP}567${NBSP}₸`);
    expect(formatPrice(999)).toBe(`999${NBSP}₸`);
    expect(formatPrice(1000)).toBe(`1${NBSP}000${NBSP}₸`);
  });

  it("не содержит обычных пробелов, по которым цена может перенестись", () => {
    expect(formatPrice(123456)).not.toContain(" ");
  });

  it("использует именно символ U+20B8", () => {
    expect(formatPrice(1).endsWith("₸")).toBe(true);
  });

  it("обрабатывает ноль и округляет дробные значения", () => {
    expect(formatPrice(0)).toBe(`0${NBSP}₸`);
    expect(formatPrice(8499.6)).toBe(`8${NBSP}500${NBSP}₸`);
  });

  it("показывает отрицательные значения с настоящим минусом", () => {
    expect(formatPrice(-1500)).toBe(`−1${NBSP}500${NBSP}₸`);
  });

  it("бросает ошибку на NaN и Infinity", () => {
    expect(() => formatPrice(Number.NaN)).toThrow(RangeError);
    expect(() => formatPrice(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});

describe("formatNumber", () => {
  it("возвращает число без знака валюты", () => {
    expect(formatNumber(18000)).toBe(`18${NBSP}000`);
  });
});
