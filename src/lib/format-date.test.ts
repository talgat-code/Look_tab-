import { describe, expect, it } from "vitest";
import { daysBetween, formatRelativeDate, formatShortDate } from "./format-date";

const NOW = new Date(2026, 10, 10, 15, 30); // 10 ноября 2026, локальное время
const daysAgo = (n: number) => new Date(2026, 10, 10 - n, 9, 0);

describe("daysBetween", () => {
  it("считает календарные сутки, а не 24-часовые интервалы", () => {
    expect(daysBetween(new Date(2026, 10, 9, 23, 59), NOW)).toBe(1);
    expect(daysBetween(new Date(2026, 10, 10, 0, 1), NOW)).toBe(0);
    expect(daysBetween(daysAgo(7), NOW)).toBe(7);
  });
});

describe("formatRelativeDate", () => {
  it("говорит «сегодня» и «вчера»", () => {
    expect(formatRelativeDate(daysAgo(0), NOW)).toBe("сегодня");
    expect(formatRelativeDate(daysAgo(1), NOW)).toBe("вчера");
  });

  it("склоняет дни по-русски", () => {
    expect(formatRelativeDate(daysAgo(3), NOW)).toBe("3 дня назад");
    expect(formatRelativeDate(daysAgo(5), NOW)).toBe("5 дней назад");
  });

  it("для дат из будущего (рассинхрон часов) не уходит в «через N дней»", () => {
    expect(formatRelativeDate(new Date(2026, 10, 12), NOW)).toBe("сегодня");
  });

  it("после двух недель переходит на короткую дату", () => {
    expect(formatRelativeDate(daysAgo(20), NOW)).toBe(formatShortDate(daysAgo(20), NOW));
  });
});

describe("formatShortDate", () => {
  it("не показывает год для текущего года", () => {
    expect(formatShortDate(new Date(2026, 8, 3), NOW)).toMatch(/^3\s+сент/);
    expect(formatShortDate(new Date(2026, 8, 3), NOW)).not.toContain("2026");
  });

  it("показывает год для прошлых лет", () => {
    expect(formatShortDate(new Date(2025, 8, 3), NOW)).toContain("2025");
  });
});
