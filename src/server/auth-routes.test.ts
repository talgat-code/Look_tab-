import { describe, expect, it } from "vitest";
import { isProtectedPath, loginUrl, safeNextPath } from "./auth-routes";

describe("auth-routes", () => {
  it("кабинет и админка приватные, профиль и избранное — нет", () => {
    expect(isProtectedPath("/dashboard")).toBe(true);
    expect(isProtectedPath("/dashboard/products/new")).toBe(true);
    expect(isProtectedPath("/admin")).toBe(true);
    expect(isProtectedPath("/administrator")).toBe(false);
    expect(isProtectedPath("/profile")).toBe(false);
    expect(isProtectedPath("/favorites")).toBe(false);
  });

  it("возврат только на свой путь", () => {
    expect(safeNextPath("/dashboard?tab=1")).toBe("/dashboard?tab=1");
    expect(safeNextPath("https://evil.example")).toBe("/profile");
    expect(safeNextPath("//evil.example")).toBe("/profile");
    expect(safeNextPath("/\\evil.example")).toBe("/profile");
    expect(safeNextPath("/login?next=/x")).toBe("/profile");
    expect(safeNextPath("/a\nb")).toBe("/profile");
    expect(safeNextPath(null, "/")).toBe("/");
  });

  it("адрес входа кодирует путь возврата", () => {
    expect(loginUrl("/dashboard?x=1&y=2")).toBe("/login?next=%2Fdashboard%3Fx%3D1%26y%3D2");
  });
});
