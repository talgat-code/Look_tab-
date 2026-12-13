import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Запускайте через `npm test` (scripts/vitest.mjs): обёртка чинит регистр буквы диска на Windows.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // server-only бросает ошибку вне react-server; в тестах серверные модули грузятся напрямую.
      "server-only": fileURLToPath(
        new URL("./src/server/supabase/testing/server-only.ts", import.meta.url),
      ),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    setupFiles: ["./vitest.setup.ts"],
  },
});
