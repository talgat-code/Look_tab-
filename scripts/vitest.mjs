/**
 * Запускает Vitest с рабочей папкой в «настоящем» регистре пути.
 *
 * На Windows терминалы (в т. ч. встроенный в VS Code) часто стартуют с cwd вида
 * `c:\...` (маленькая буква диска), тогда как Node резолвит модули как `C:\...`.
 * Vitest при этом загружается двумя копиями, и каждый тест падает с
 * «Cannot read properties of undefined (reading 'config')».
 * На macOS и Linux обёртка ничего не меняет.
 */
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = realpathSync.native(fileURLToPath(new URL("..", import.meta.url)));
const vitestBin = join(root, "node_modules", "vitest", "vitest.mjs");

const result = spawnSync(process.execPath, [vitestBin, ...process.argv.slice(2)], {
  cwd: root,
  stdio: "inherit",
});

process.exit(result.status ?? 1);
