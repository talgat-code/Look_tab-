import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createStoreGalleryResolver } from "./store-gallery";

describe("фото бутика без цен", () => {
  const publicDir = mkdtempSync(path.join(tmpdir(), "gallery-"));
  const dir = path.join(publicDir, "images", "stores", "msw", "gallery");
  mkdirSync(dir, { recursive: true });
  for (const name of ["10.webp", "2.webp", "1.webp", "notes.txt"])
    writeFileSync(path.join(dir, name), "");
  const gallery = createStoreGalleryResolver({ publicDir, cache: false });

  it("сортирует по номеру и пропускает не-картинки", () => {
    expect(gallery("msw")).toEqual([
      "/images/stores/msw/gallery/1.webp",
      "/images/stores/msw/gallery/2.webp",
      "/images/stores/msw/gallery/10.webp",
    ]);
  });

  it("без папки и с чужим slug — пусто", () => {
    expect(gallery("goldandblack")).toEqual([]);
    expect(gallery("../secret")).toEqual([]);
  });

  it("реальная галерея MSW в public на месте", () => {
    expect(createStoreGalleryResolver({ cache: false })("msw").length).toBeGreaterThan(0);
  });
});
