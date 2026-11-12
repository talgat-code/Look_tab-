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

  it("склоняет дни по-русски: «2 дня», а не «позавчера»", () => {
    expect(formatRelativeDate(daysAgo(2), NOW)).toBe("2 дня назад");
    expect(formatRelativeDate(daysAgo(3), NOW)).toBe("3 дня назад");
    expect(formatRelativeDate(daysAgo(5), NOW)).toBe("5 дней назад");
    expect(formatRelativeDate(daysAgo(13), NOW)).toBe("13 дней назад");
  });

  it("после двух недель считает неделями", () => {
    expect(formatRelativeDate(daysAgo(14), NOW)).toBe("2 недели назад");
    expect(formatRelativeDate(daysAgo(20), NOW)).toBe("2 недели назад");
    expect(formatRelativeDate(daysAgo(21), NOW)).toBe("3 недели назад");
    expect(formatRelativeDate(daysAgo(29), NOW)).toBe("4 недели назад");
  });

  it("дальше — месяцами и годами", () => {
    expect(formatRelativeDate(daysAgo(30), NOW)).toBe("1 месяц назад");
    expect(formatRelativeDate(daysAgo(75), NOW)).toBe("2 месяца назад");
    expect(formatRelativeDate(daysAgo(200), NOW)).toBe("6 месяцев назад");
    expect(formatRelativeDate(daysAgo(400), NOW)).toBe("1 год назад");
  });

  it("для дат из будущего (рассинхрон часов) не уходит в «через N дней»", () => {
    expect(formatRelativeDate(new Date(2026, 10, 12), NOW)).toBe("сегодня");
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
