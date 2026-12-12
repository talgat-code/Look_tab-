import { describe, expect, it } from "vitest";
import { sniffImage } from "./image-check";

const bytes = (...parts: Array<string | number[]>) =>
  new Uint8Array(
    parts.flatMap((p) => (typeof p === "string" ? [...p].map((c) => c.charCodeAt(0)) : p)),
  );

describe("sniffImage", () => {
  it("узнаёт webp, jpeg, png, avif", () => {
    expect(sniffImage(bytes("RIFF", [0, 0, 0, 0], "WEBPVP8 "))).toBe("webp");
    expect(sniffImage(bytes([0xff, 0xd8, 0xff, 0xe0]))).toBe("jpeg");
    expect(sniffImage(bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("png");
    expect(sniffImage(bytes([0, 0, 0, 0x1c], "ftypavif"))).toBe("avif");
  });

  it("отклоняет svg, html и мусор", () => {
    expect(sniffImage(bytes("<svg xmlns="))).toBeNull();
    expect(sniffImage(bytes("<!DOCTYPE html>"))).toBeNull();
    expect(sniffImage(new Uint8Array())).toBeNull();
  });
});
