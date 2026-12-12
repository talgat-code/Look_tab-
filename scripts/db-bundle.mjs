/**
 * Собирает все миграции и сид в один файл supabase/bundle.sql — чтобы применить базу
 * одной вставкой в SQL Editor панели Supabase (без CLI). Файл производный и не хранится в git.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = join(process.cwd(), "supabase");
const migrations = readdirSync(join(dir, "migrations"))
  .filter((f) => f.endsWith(".sql"))
  .sort();
const parts = [
  "-- LookTab: все миграции и демо-данные. Сгенерировано scripts/db-bundle.mjs.",
  "-- Выполняйте на пустой базе один раз.",
  ...migrations.map(
    (f) => `\n-- ===== ${f} =====\n${readFileSync(join(dir, "migrations", f), "utf8")}`,
  ),
  `\n-- ===== seed.sql =====\n${readFileSync(join(dir, "seed.sql"), "utf8")}`,
];
writeFileSync(join(dir, "bundle.sql"), parts.join("\n"));
console.log(`supabase/bundle.sql: ${migrations.length} миграций + сид`);
