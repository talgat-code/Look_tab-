import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * Границы слоёв (см. docs/ARCHITECTURE.md):
 *   app → components / features → server / lib → types
 * content, config и data/mock — листовые модули без обратных зависимостей.
 */
const restrict = (group, message) => ["error", { patterns: [{ group, message }] }];

const CYRILLIC = "[А-Яа-яЁё]";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,

  // Моки читают только репозитории (и тесты данных).
  {
    files: ["src/{app,components,features,lib,config,content,types}/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": restrict(
        ["@/data/*", "**/data/mock/*"],
        "Данные берутся только через репозитории (src/server/repositories).",
      ),
    },
  },

  // types — самый нижний слой.
  {
    files: ["src/types/**/*.ts"],
    rules: {
      "no-restricted-imports": restrict(
        ["@/app/*", "@/components/*", "@/features/*", "@/server/*", "@/lib/*", "@/data/*"],
        "types не импортирует ничего, кроме себя.",
      ),
    },
  },

  // lib — утилиты без знания об UI и сервере.
  {
    files: ["src/lib/**/*.ts"],
    rules: {
      "no-restricted-imports": restrict(
        ["@/app/*", "@/components/*", "@/features/*", "@/server/*", "@/data/*"],
        "lib зависит только от types.",
      ),
    },
  },

  // server — доступ к данным, без UI.
  {
    files: ["src/server/**/*.ts"],
    rules: {
      "no-restricted-imports": restrict(
        ["@/app/*", "@/components/*", "@/features/*"],
        "server не импортирует UI и страницы.",
      ),
    },
  },

  // components — презентационный слой: данные приходят пропсами из app/features.
  {
    files: ["src/components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": restrict(
        ["@/app/*", "@/server/*", "@/features/*", "@/data/*", "**/data/mock/*"],
        "Компоненты получают данные пропсами и слотами из app/features: сами они не знают ни о репозиториях, ни о features.",
      ),
    },
  },

  // features — доменная логика, не знает о страницах.
  {
    files: ["src/features/**/*.{ts,tsx}"],
    rules: {
      // Правило с тем же именем заменяет предыдущее целиком, поэтому запрет на data/* повторён.
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/app/*"], message: "features не импортирует страницы." },
            {
              group: ["@/data/*", "**/data/mock/*"],
              message: "Данные берутся только через репозитории (src/server/repositories).",
            },
          ],
        },
      ],
    },
  },

  // Тексты интерфейса живут в src/content, а не в разметке.
  {
    files: ["src/{app,components}/**/*.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: `JSXText[value=/${CYRILLIC}/]`,
          message: "Русский текст выносится в src/content/ru.ts.",
        },
        {
          selector: `Literal[value=/${CYRILLIC}/]`,
          message: "Русский текст выносится в src/content/ru.ts.",
        },
        {
          selector: `TemplateElement[value.raw=/${CYRILLIC}/]`,
          message: "Русский текст выносится в src/content/ru.ts.",
        },
      ],
    },
  },

  globalIgnores([".next/**", "out/**", "build/**", "coverage/**", "next-env.d.ts"]),
]);

export default eslintConfig;
