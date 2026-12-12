/** Сквозные тесты с настоящим Supabase (e2e/supabase.spec.ts). Нужны ключи в .env.local. */
import { spawnSync } from "node:child_process";

const result = spawnSync(
  "npx",
  ["playwright", "test", "e2e/supabase.spec.ts", ...process.argv.slice(2)],
  {
    stdio: "inherit",
    shell: true,
    env: { ...process.env, E2E_SUPABASE: "1" },
  },
);
process.exit(result.status ?? 1);
