import { ImageResponse } from "next/og";
import { ru } from "@/content/ru";

export const alt = ru.site.ogAlt;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Временная OG-карточка: только латиница, потому что встроенный шрифт ImageResponse
 * не содержит кириллицу. С кириллицей — после этапа 2 (нужен локальный файл шрифта).
 */
export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#f3efe8",
        color: "#14130f",
        padding: 72,
      }}
    >
      <div style={{ display: "flex", width: 96, height: 8, background: "#ba3820" }} />
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          fontSize: 232,
          fontWeight: 700,
          letterSpacing: -12,
        }}
      >
        LookTap
        <span style={{ color: "#ba3820" }}>.</span>
      </div>
      <div style={{ display: "flex", fontSize: 32, letterSpacing: 6, textTransform: "uppercase" }}>
        Almaty / Clothing search
      </div>
    </div>,
    size,
  );
}
