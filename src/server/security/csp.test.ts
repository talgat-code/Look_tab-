import { describe, expect, it } from "vitest";
import { buildCsp, createNonce } from "./csp";

describe("CSP", () => {
  it("production: nonce и strict-dynamic, без unsafe-eval, кадры запрещены", () => {
    const csp = buildCsp({
      nonce: "abc",
      dev: false,
      supabaseOrigin: "https://x.supabase.co",
      https: true,
    });
    expect(csp).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic'");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).not.toMatch(/script-src[^;]*unsafe-inline/);
    expect(csp).toContain("img-src 'self' blob: data: https://x.supabase.co");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("upgrade-insecure-requests");
  });

  it("dev и http: unsafe-eval для отладки React, без upgrade-insecure-requests", () => {
    const csp = buildCsp({ nonce: "n", dev: true, supabaseOrigin: null, https: false });
    expect(csp).toContain("'unsafe-eval'");
    expect(csp).not.toContain("upgrade-insecure-requests");
    expect(csp).toContain("img-src 'self' blob: data:;");
  });

  it("nonce каждый раз новый", () => {
    expect(createNonce()).not.toBe(createNonce());
    expect(createNonce()).toMatch(/^[A-Za-z0-9+/]{22}==$/);
  });
});
