import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";
import { plural } from "@/lib/plural";
import { Section } from "../layout/Section";

const t = ru.landing.styles;

export interface CollectionTile {
  slug: string;
  title: string;
  description: string;
  count: number;
  href: string;
}

/**
 * Ширина плитки в 12 колонках на десктопе: 5+4+3, 3+4+5, 6+6. Ряды всегда заполнены,
 * поэтому линии 1px (gap-px на фоне line) образуют ровную, но не одинаковую сетку.
 */
const SPANS = [
  "lg:col-span-5",
  "lg:col-span-4",
  "lg:col-span-3",
  "lg:col-span-3",
  "lg:col-span-4",
  "lg:col-span-5",
  "lg:col-span-6",
  "lg:col-span-6",
] as const;

export function CollectionsGrid({ collections }: { collections: readonly CollectionTile[] }) {
  return (
    <Section id="styles" bordered eyebrow={t.eyebrow} title={t.title} aside={<p>{t.lead}</p>}>
      <ul className="grid grid-cols-1 gap-px border border-line bg-line md:grid-cols-2 lg:grid-cols-12">
        {collections.map((collection, index) => {
          const wide =
            (SPANS[index] ?? "").includes("col-span-5") ||
            (SPANS[index] ?? "").includes("col-span-6");
          return (
            <li key={collection.slug} className={cn("bg-paper", SPANS[index])}>
              <Link
                href={collection.href}
                className="group flex h-full min-h-52 flex-col justify-between gap-8 p-5 transition-colors hover:bg-paper-deep md:min-h-60 md:p-6"
              >
                <div className="flex items-start justify-between figures text-sm text-muted">
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <span>
                    {collection.count} {plural(collection.count, t.count)}
                  </span>
                </div>
                <div>
                  <h3
                    className={cn(
                      "font-display tracking-[-0.03em] text-balance",
                      wide ? "text-display-md" : "text-2xl",
                    )}
                  >
                    {collection.title}
                  </h3>
                  <p className="mt-3 max-w-[40ch] text-sm text-muted">{collection.description}</p>
                </div>
                <span className="flex items-center gap-1.5 text-sm font-medium">
                  {t.open}
                  <ArrowUpRight
                    className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden
                  />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
