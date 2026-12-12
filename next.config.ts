import type { NextConfig } from "next";
import { SECURITY_HEADERS } from "./src/server/security/csp";

/**
 * Фото товаров из Supabase Storage (публичные бакеты) оптимизирует next/image.
 * Разрешён только хост своего проекта и только путь публичных объектов.
 */
function storagePatterns(): NonNullable<NextConfig["images"]>["remotePatterns"] {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!raw) return [];
  try {
    const url = new URL(raw);
    return [
      {
        protocol: url.protocol.replace(":", "") as "http" | "https",
        hostname: url.hostname,
        port: url.port,
        pathname: "/storage/v1/object/public/**",
      },
    ];
  } catch {
    return [];
  }
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // CSP с nonce ставит src/proxy.ts; остальные заголовки — для всех ответов, включая API и статику.
  async headers() {
    const hsts =
      process.env.NODE_ENV === "production"
        ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]
        : [];
    return [{ source: "/:path*", headers: [...SECURITY_HEADERS, ...hsts] }];
  },
  images: {
    remotePatterns: storagePatterns(),
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
