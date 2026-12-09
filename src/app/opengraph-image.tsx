import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";
import { ru } from "@/content/ru";

export const alt = ru.site.ogAlt;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Надпись логотипа — картинка, поэтому шрифт с кириллицей здесь не нужен. */
export default async function OpenGraphImage() {
  const logo = await readFile(path.join(process.cwd(), "public", "brand", "logo.png"));
  const src = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: siteConfig.themeColor,
        borderBottom: `16px solid ${siteConfig.brandColor}`,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse понимает только <img> */}
      <img src={src} alt="" width={486} height={417} />
    </div>,
    size,
  );
}
