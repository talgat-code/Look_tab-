import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Запускайте через `npm test` (scripts/vitest.mjs): обёртка чинит регистр буквы диска на Windows.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
