#!/usr/bin/env node
/**
 * Ассеты бренда из исходного логотипа (PNG на белом фоне).
 *
 *   npm run icons -- [путь к исходнику]   (по умолчанию brand/logo-source.png)
 *
 * Результат:
 *   public/brand/logo.png      полный логотип, прозрачный фон, обрезан по содержимому
 *   public/brand/mark.png      знак (метка с вешалкой и карта) для шапки
 *   public/brand/wordmark.png  надпись LookTab
 *   public/brand/icon-maskable.png  512×512 для PWA (знак в безопасной зоне)
 *   src/app/icon.png           512×512, src/app/apple-icon.png 180×180, src/app/favicon.ico 16/32/48
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = path.resolve(process.argv[2] ?? path.join(root, "brand", "logo-source.png"));

/** Совпадают с токенами paper и brand в globals.css. */
const PAPER = { r: 247, g: 244, b: 238 };
const WHITE_THRESHOLD = 235;

const { data, info } = await sharp(source)
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const W = info.width;
const H = info.height;
const at = (x, y) => (y * W + x) * 3;
const minChannel = (i) => Math.min(data[i], data[i + 1], data[i + 2]);

// 1. Фон = почти белые пиксели, связанные с краем картинки. Белая вешалка внутри метки
//    с краем не связана и остаётся непрозрачной.
const background = new Uint8Array(W * H);
const stack = [];
for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x);
for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1);
while (stack.length) {
  const p = stack.pop();
  if (background[p] || minChannel(p * 3) < WHITE_THRESHOLD) continue;
  background[p] = 1;
  const x = p % W;
  if (x > 0) stack.push(p - 1);
  if (x < W - 1) stack.push(p + 1);
  if (p >= W) stack.push(p - W);
  if (p < W * (H - 1)) stack.push(p + W);
}

// Белое внутри букв (o, a, b) тоже фон; непрозрачной остаётся только вешалка внутри метки.
const isGreenAt = (x, y) => {
  const i = at(x, y);
  return data[i + 1] > data[i] + 25 && data[i + 1] > data[i + 2] + 10 && data[i] < 80;
};
const rowIsBlank = (y) => {
  for (let x = 0; x < W; x++) if (minChannel(at(x, y)) < WHITE_THRESHOLD) return false;
  return true;
};
let markBottom = 0;
while (markBottom < H && rowIsBlank(markBottom)) markBottom++;
while (markBottom < H && !rowIsBlank(markBottom)) markBottom++;
let pinRegion = { x0: W, y0: H, x1: -1, y1: -1 };
for (let y = 0; y < markBottom; y++) {
  for (let x = 0; x < W; x++) {
    if (!isGreenAt(x, y)) continue;
    let row = 0;
    for (let dx = 0; dx < 40 && x + dx < W; dx++) if (isGreenAt(x + dx, y)) row++;
    if (row < 30) continue; // буквы «Tab» тоже зелёные, но тонкие; метка — сплошная заливка
    pinRegion = {
      x0: Math.min(pinRegion.x0, x),
      y0: Math.min(pinRegion.y0, y),
      x1: Math.max(pinRegion.x1, x + 39),
      y1: Math.max(pinRegion.y1, y),
    };
  }
}
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const p = y * W + x;
    const inPin = x >= pinRegion.x0 && x <= pinRegion.x1 && y >= pinRegion.y0 && y <= pinRegion.y1;
    if (!inPin && minChannel(p * 3) >= WHITE_THRESHOLD) background[p] = 1;
  }
}

// 2. Полоса сглаживания вокруг фона (2 px): там «вычитаем белый», чтобы не было ореола.
const edge = new Uint8Array(W * H);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    if (background[y * W + x]) continue;
    search: for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < W && ny < H && background[ny * W + nx]) {
          edge[y * W + x] = 1;
          break search;
        }
      }
    }
  }
}

const rgba = Buffer.alloc(W * H * 4);
for (let p = 0; p < W * H; p++) {
  const i = p * 3;
  const o = p * 4;
  if (background[p]) continue;
  if (!edge[p]) {
    rgba[o] = data[i];
    rgba[o + 1] = data[i + 1];
    rgba[o + 2] = data[i + 2];
    rgba[o + 3] = 255;
    continue;
  }
  const alpha = (255 - minChannel(i)) / 255;
  if (alpha <= 0) continue;
  for (let c = 0; c < 3; c++) {
    rgba[o + c] = Math.round(Math.min(255, Math.max(0, (data[i + c] - 255 * (1 - alpha)) / alpha)));
  }
  rgba[o + 3] = Math.round(alpha * 255);
}

// 3. Области: знак и надпись разделены пустой полосой строк.
function bbox(predicate, region = { x0: 0, y0: 0, x1: W - 1, y1: H - 1 }) {
  let x0 = W;
  let y0 = H;
  let x1 = -1;
  let y1 = -1;
  for (let y = region.y0; y <= region.y1; y++) {
    for (let x = region.x0; x <= region.x1; x++) {
      if (predicate(x, y)) {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
    }
  }
  if (x1 < 0) throw new Error("Пустая область: проверьте исходник логотипа");
  return { x0, y0, x1, y1 };
}
const opaque = (x, y) => rgba[(y * W + x) * 4 + 3] > 16;
const isGreen = isGreenAt;

const content = bbox(opaque);
let gapStart = -1;
for (let y = content.y0; y <= content.y1; y++) {
  let empty = true;
  for (let x = content.x0; x <= content.x1 && empty; x++) if (opaque(x, y)) empty = false;
  if (empty) {
    gapStart = y;
    break;
  }
}
if (gapStart < 0) throw new Error("Не нашёл промежуток между знаком и надписью");
const markBox = bbox(opaque, { ...content, y1: gapStart - 1 });
const wordBox = bbox(opaque, { ...content, y0: gapStart });
// Метка без карты: зелёные пиксели знака выше нижней кромки карты.
const pinBox = bbox(isGreen, { ...markBox, y1: markBox.y1 - 40 });

const full = sharp(rgba, { raw: { width: W, height: H, channels: 4 } });
const crop = (box, pad = 0) =>
  full.clone().extract({
    left: Math.max(0, box.x0 - pad),
    top: Math.max(0, box.y0 - pad),
    width: Math.min(W, box.x1 + pad + 1) - Math.max(0, box.x0 - pad),
    height: Math.min(H, box.y1 + pad + 1) - Math.max(0, box.y0 - pad),
  });

const brandDir = path.join(root, "public", "brand");
const appDir = path.join(root, "src", "app");
await mkdir(brandDir, { recursive: true });

const png = (img) => img.png({ compressionLevel: 9, palette: false });
await png(crop(content, 4)).toFile(path.join(brandDir, "logo.png"));
await png(crop(markBox, 2).resize({ height: 256 })).toFile(path.join(brandDir, "mark.png"));
await png(crop(wordBox, 2).resize({ height: 128 })).toFile(path.join(brandDir, "wordmark.png"));

// Для иконок метка без карты: бежевые пиксели (r заметно больше b) делаем прозрачными.
const pinRaw = await crop(pinBox, 2).raw().toBuffer({ resolveWithObject: true });
for (let o = 0; o < pinRaw.data.length; o += 4) {
  const [r, , b] = pinRaw.data.subarray(o, o + 3);
  if (r - b > 15 && r > 120) pinRaw.data[o + 3] = 0;
}
const pin = await sharp(pinRaw.data, { raw: pinRaw.info }).png().toBuffer();

/** Квадрат цвета paper со скруглением (radius в долях стороны), метка по центру. */
async function tile(size, { scale, radius }) {
  const inner = Math.round(size * scale);
  const pinImg = await sharp(pin)
    .resize({
      width: inner,
      height: inner,
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .toBuffer();
  const r = Math.round(size * radius);
  const bg = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${r}" ry="${r}" fill="rgb(${PAPER.r},${PAPER.g},${PAPER.b})"/></svg>`,
  );
  const offset = Math.round((size - inner) / 2);
  return sharp(bg)
    .composite([{ input: pinImg, left: offset, top: offset }])
    .png()
    .toBuffer();
}

await writeFile(path.join(appDir, "icon.png"), await tile(512, { scale: 0.78, radius: 0.22 }));
await writeFile(path.join(appDir, "apple-icon.png"), await tile(180, { scale: 0.7, radius: 0 }));
await writeFile(
  path.join(brandDir, "icon-maskable.png"),
  await tile(512, { scale: 0.56, radius: 0 }),
);

/** ICO с PNG-кадрами (поддерживается всеми современными браузерами). */
const frames = await Promise.all(
  [16, 32, 48].map(async (size) => ({ size, buf: await tile(size, { scale: 0.86, radius: 0.2 }) })),
);
const header = Buffer.alloc(6 + frames.length * 16);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(frames.length, 4);
let offset = header.length;
frames.forEach(({ size, buf }, index) => {
  const e = 6 + index * 16;
  header.writeUInt8(size, e);
  header.writeUInt8(size, e + 1);
  header.writeUInt8(0, e + 2);
  header.writeUInt8(0, e + 3);
  header.writeUInt16LE(1, e + 4);
  header.writeUInt16LE(32, e + 6);
  header.writeUInt32LE(buf.length, e + 8);
  header.writeUInt32LE(offset, e + 12);
  offset += buf.length;
});
await writeFile(
  path.join(appDir, "favicon.ico"),
  Buffer.concat([header, ...frames.map((f) => f.buf)]),
);

console.log("Готово:", { content, markBox, wordBox, pinBox });
