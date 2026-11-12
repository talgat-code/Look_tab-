/**
 * Снимок страницы целиком в эмулированном viewport (через DevTools-протокол Edge/Chrome)
 * и проверка горизонтальной прокрутки. Нужен для скриншотов в docs/screenshots.
 *
 *   node scripts/shoot.mjs <url> <ширина> <файл.png> [высота-окна] [y-фрагмента] [высота-фрагмента]
 *
 * Переменные: CHROME_PATH — путь к браузеру (по умолчанию Edge на Windows);
 * PRE_JS — код, который выполнится на странице перед снимком (клик, localStorage);
 * POST_WAIT — пауза после PRE_JS в мс; VIEWPORT=1 — только видимая область, без полной страницы.
 * Node 22+ (встроенный WebSocket).
 */
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";

const [url, widthArg, out, heightArg, clipY, clipH] = process.argv.slice(2);
const width = Number(widthArg);
const port = 9300 + Math.floor(Math.random() * 500);
const edge =
  process.env.CHROME_PATH ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const proc = spawn(
  edge,
  [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${process.env.TEMP}/edge-shoot-${port}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getWs() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const page = list.find((t) => t.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(200);
  }
  throw new Error("no debugger");
}

const ws = new WebSocket(await getWs());
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pending = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) pending.get(m.id)(m);
};
const send = (method, params = {}) =>
  new Promise((resolve) => {
    const myId = ++id;
    pending.set(myId, resolve);
    ws.send(JSON.stringify({ id: myId, method, params }));
  });

await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", {
  width,
  height: Number(heightArg ?? 900),
  deviceScaleFactor: 1,
  mobile: width < 600,
});
await send("Page.navigate", { url });
await sleep(4500);
await send("Runtime.evaluate", {
  expression: "document.fonts.ready.then(()=>1)",
  awaitPromise: true,
});

if (process.env.PRE_JS) {
  const r = await send("Runtime.evaluate", {
    expression: process.env.PRE_JS,
    awaitPromise: true,
    returnByValue: true,
  });
  console.log("pre:", JSON.stringify(r.result.result.value ?? r.result.exceptionDetails?.text));
  await sleep(Number(process.env.POST_WAIT ?? 700));
}
const metrics = await send("Runtime.evaluate", {
  returnByValue: true,
  expression: `(() => {
    const de = document.documentElement;
    const wide = [...document.querySelectorAll('body *')].filter(el => {
      const r = el.getBoundingClientRect();
      return r.right > de.clientWidth + 1 && r.width > 0;
    }).slice(0, 8).map(el => el.tagName.toLowerCase() + '.' + String(el.className).split(' ').slice(0,3).join('.') + ' right=' + Math.round(el.getBoundingClientRect().right));
    return JSON.stringify({ clientWidth: de.clientWidth, scrollWidth: de.scrollWidth, scrollHeight: de.scrollHeight, overflowing: wide });
  })()`,
});
console.log(metrics.result.result.value);

const lm = await send("Page.getLayoutMetrics");
const h = Math.ceil(lm.result.cssContentSize.height);
const shot = await send("Page.captureScreenshot", {
  format: "png",
  captureBeyondViewport: !process.env.VIEWPORT,
  clip: {
    x: 0,
    y: Number(clipY ?? 0),
    width,
    height: Math.min(clipH ? Number(clipH) : h, 16000),
    scale: 1,
  },
});
writeFileSync(out, Buffer.from(shot.result.data, "base64"));
console.log("saved", out, width, "x", h);
ws.close();
proc.kill();
process.exit(0);
