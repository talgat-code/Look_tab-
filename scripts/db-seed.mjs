/** Пересобирает supabase/seed.sql из src/data/mock (через тест сида с UPDATE_SEED=1). Применение — README. */
import { spawnSync } from "node:child_process";

const result = spawnSync(
  process.execPath,
  ["scripts/vitest.mjs", "run", "src/server/supabase/seed.test.ts"],
  { stdio: "inherit", env: { ...process.env, UPDATE_SEED: "1" } },
);
process.exit(result.status ?? 1);
