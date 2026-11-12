import Link from "next/link";
import { ru } from "@/content/ru";
import { ButtonLink } from "../ui/Button";
import { EmptyState } from "../ui/EmptyState";

const t = ru.catalogPage.empty;

interface CatalogEmptyProps {
  suggestions: readonly { key: string; label: string; href: string }[];
  resetHref: string;
  /** Есть ли что сбрасывать: без фильтров пустой каталог — это пустой каталог. */
  hasFilters: boolean;
}

/** Пустая выдача: говорит, что не нашлось, и предлагает ослабить каждое действующее условие. */
export function CatalogEmpty({ suggestions, resetHref, hasFilters }: CatalogEmptyProps) {
  return (
    <EmptyState
      title={t.title}
      description={hasFilters ? t.text : undefined}
      action={
        <div className="flex flex-col items-start gap-4">
          {suggestions.length > 0 && (
            <ul className="flex flex-col items-start">
              {suggestions.map((suggestion) => (
                <li key={suggestion.key}>
                  <Link
                    href={suggestion.href}
                    className="inline-flex min-h-11 items-center text-base underline underline-offset-4 transition-colors hover:text-accent"
                  >
                    {suggestion.label}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <ButtonLink href={resetHref} variant="secondary">
            {hasFilters ? t.resetAll : t.wholeCatalog}
          </ButtonLink>
        </div>
      }
    />
  );
}
