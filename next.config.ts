import type { NextConfig } from "next";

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
  images: {
    remotePatterns: storagePatterns(),
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
