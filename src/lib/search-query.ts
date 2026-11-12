/**
 * Достаёт из строки поиска структурированные условия: «до 18 000 ₸» → priceMax, «размер L» → sizes.
 * Работает только там, где разбор однозначен; всё сомнительное остаётся текстом.
 *
 * Бюджет: «до N» + необязательный множитель («к», «тыс») и валюта («₸», «тг», «тенге»).
 *   - значение после множителя должно быть от 1 000 до 10 000 000 («до 5 лет» — не бюджет);
 *   - «до» должно стоять отдельным словом, за ним сразу число.
 * Размеры:
 *   - после слова «размер/размеры/р-р/р.»: латиница XS–XXL, кириллические М, Л, С, числа 26–60;
 *   - без слова «размер» только заглавные латинские XS, S, M, L, XL, XXL, окружённые пробелами,
 *     запятыми или слэшем. Строчные «m», «s» — это просто буквы.
 */

export interface ExtractedSearch {
  /** Текст запроса без распознанных условий. */
  text: string;
  priceMax?: number;
  sizes: string[];
}

const SEP = String.raw`(?:^|[\s,;])`;
const END = String.raw`(?=$|[\s,;.])`;

const BUDGET = new RegExp(
  String.raw`${SEP}до\s+(\d{1,3}(?:[   ]\d{3})+|\d+)\s*(к|k|тыс\.?|тысяч)?(?:\s*(?:₸|тг\.?|тенге))?${END}`,
  "iu",
);

const LATIN = "XXS|XS|S|M|L|XL|XXL|XXXL";
const CYR_TO_LATIN: Record<string, string> = { М: "M", Л: "L", С: "S", м: "M", л: "L", с: "S" };

const SIZE_AFTER_WORD = new RegExp(
  String.raw`${SEP}(?:размеры?|р-р|р\.)\s+((?:(?:${LATIN}|[МЛСмлс]|\d{2})(?:\s*(?:,|/|и)\s*|\s+(?=(?:${LATIN}|[МЛСмлс]|\d{2})${END}))?)+)${END}`,
  "iu",
);

const STANDALONE_SIZE = new RegExp(String.raw`(?<=^|[\s,;/])(${LATIN})(?=$|[\s,;/.])`, "gu");

function normalizeSize(token: string): string | null {
  const upper = token.toUpperCase();
  if (CYR_TO_LATIN[token]) return CYR_TO_LATIN[token]!;
  if (new RegExp(`^(?:${LATIN})$`).test(upper)) return upper;
  if (/^\d{2}$/.test(token)) {
    const n = Number(token);
    return n >= 26 && n <= 60 ? token : null;
  }
  return null;
}

function tidy(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .replace(/(\s*[,;]\s*){2,}/g, ", ")
    .replace(/^[\s,;.]+|[\s,;.]+$/g, "")
    .replace(/\s+([,;.])/g, "$1")
    .trim();
}

export interface ExtractOptions {
  /** Искать «до N» (по умолчанию да). */
  budget?: boolean;
  /** Искать размеры (по умолчанию да). */
  sizes?: boolean;
}

export function extractSearchFilters(
  input: string,
  { budget: wantBudget = true, sizes: wantSizes = true }: ExtractOptions = {},
): ExtractedSearch {
  let text = ` ${input} `;
  let priceMax: number | undefined;
  const sizes: string[] = [];

  const budget = wantBudget ? BUDGET.exec(text) : null;
  if (budget) {
    const digits = Number(budget[1]!.replace(/\D/g, ""));
    const value = budget[2] ? digits * 1000 : digits;
    if (value >= 1000 && value <= 10_000_000) {
      priceMax = value;
      text = text.replace(budget[0], " ");
    }
  }

  const afterWord = wantSizes ? SIZE_AFTER_WORD.exec(text) : null;
  if (afterWord) {
    const tokens = afterWord[1]!.split(/\s*(?:,|\/|и)\s*|\s+/u).filter(Boolean);
    const normalized = tokens.map(normalizeSize);
    if (normalized.every((size) => size !== null)) {
      sizes.push(...(normalized as string[]));
      text = text.replace(afterWord[0], " ");
    }
  }

  if (wantSizes) {
    text = text.replace(STANDALONE_SIZE, (_match, size: string) => {
      sizes.push(size);
      return " ";
    });
  }

  return {
    text: tidy(text),
    ...(priceMax !== undefined ? { priceMax } : {}),
    sizes: [...new Set(sizes)],
  };
}
