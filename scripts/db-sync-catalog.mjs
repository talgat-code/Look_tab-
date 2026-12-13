/**
 * Переносит настоящий каталог бутиков в рабочий Supabase (src/server/supabase/sync-catalog.ts):
 * новые магазины и вещи с фото, демо-вещи первого сида скрываются. Нужен SUPABASE_SECRET_KEY в .env.local.
 */
import { spawnSync } from "node:child_process";

const result = spawnSync(
  process.execPath,
  ["scripts/vitest.mjs", "run", "src/server/supabase/sync-catalog.test.ts"],
  { stdio: "inherit", env: { ...process.env, SYNC_CATALOG: "1" } },
);
process.exit(result.status ?? 1);
