const rules = new Intl.PluralRules("ru");

/** Форма слова по числу: plural(2, ["вещь", "вещи", "вещей"]) → «вещи». */
export function plural(count: number, forms: readonly [string, string, string]): string {
  switch (rules.select(Math.abs(count))) {
    case "one":
      return forms[0];
    case "few":
      return forms[1];
    default:
      return forms[2];
  }
}
