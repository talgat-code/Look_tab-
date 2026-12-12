import { afterEach, describe, expect, it, vi } from "vitest";
import { getSupabasePublicEnv, isSupabaseConfigured, storagePublicUrl } from "./env";

afterEach(() => vi.unstubAllEnvs());

describe("getSupabasePublicEnv", () => {
  it("без переменных — null (сайт работает на моках)", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    expect(getSupabasePublicEnv()).toBeNull();
    expect(isSupabaseConfigured()).toBe(false);
  });

  it("принимает https и локальный адрес, убирает слэш в конце", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abc.supabase.co/");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_x");
    expect(getSupabasePublicEnv()).toEqual({
      url: "https://abc.supabase.co",
      publishableKey: "sb_publishable_x",
    });
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    expect(getSupabasePublicEnv()?.url).toBe("http://127.0.0.1:54321");
  });

  it("отклоняет http на чужом хосте и мусор", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "k");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://abc.supabase.co");
    expect(getSupabasePublicEnv()).toBeNull();
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "not a url");
    expect(getSupabasePublicEnv()).toBeNull();
  });
});

describe("storagePublicUrl", () => {
  it("кодирует сегменты пути", () => {
    expect(storagePublicUrl("https://a.co", "product-images", "s1/p 1/1.webp")).toBe(
      "https://a.co/storage/v1/object/public/product-images/s1/p%201/1.webp",
    );
  });
});
