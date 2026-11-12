import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

/**
 * Smoke-тесты идут против production-сборки (`next build` + `next start`): так проверяется
 * то, что увидит пользователь. Заявки принимаются в режиме LEADS_DRY_RUN: файл и Telegram
 * не трогаются.
 *
 * Браузер: на Windows берём установленный Edge (скачивать ничего не нужно). Иначе — Chromium
 * Playwright: один раз выполните `npx playwright install chromium`. Переопределить: PW_CHANNEL.
 */
const channel = process.env.PW_CHANNEL ?? (process.platform === "win32" ? "msedge" : undefined);

export default defineConfig({
  testDir: "./e2e",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel,
    trace: "retain-on-failure",
    locale: "ru-RU",
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], channel, viewport: { width: 1280, height: 900 } },
    },
    { name: "mobile", use: { ...devices["Pixel 7"], channel } },
  ],
  webServer: {
    command: `npm run build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 300_000,
    reuseExistingServer: !process.env.CI,
    env: { LEADS_DRY_RUN: "true", LEADS_RATE_LIMIT_MAX: "100" },
  },
});
