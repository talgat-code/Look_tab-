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

const TILE_ACCENTS: Record<string, { bg: string; accent: string }> = {
  "basic-wardrobe": { bg: "#f0ece5", accent: "#c9b8a8" },
  streetwear: { bg: "#e8ecf0", accent: "#8ea3ad" },
  classic: { bg: "#eceae5", accent: "#a89279" },
  sport: { bg: "#e5f0eb", accent: "#6a9e7f" },
  "relaxed-fit": { bg: "#f0e8e5", accent: "#ad8e7f" },
  "for-study": { bg: "#e8e5f0", accent: "#9a8ead" },
  "warm-layer": { bg: "#f0ebe5", accent: "#ad9a7f" },
  "budget-finds": { bg: "#e5ede8", accent: "#7fad8e" },
};

const DEFAULT_ACCENT = { bg: "#eae5db", accent: "#a89a8e" };

export function CollectionsGrid({ collections }: { collections: readonly CollectionTile[] }) {
  return (
    <Section id="styles" bordered eyebrow={t.eyebrow} title={t.title} aside={<p>{t.lead}</p>}>
      <ul className="grid grid-cols-1 gap-px border border-line bg-line md:grid-cols-2 lg:grid-cols-12">
        {collections.map((collection, index) => {
          const wide =
            (SPANS[index] ?? "").includes("col-span-5") ||
            (SPANS[index] ?? "").includes("col-span-6");
          const colors = TILE_ACCENTS[collection.slug] ?? DEFAULT_ACCENT;
          return (
            <li key={collection.slug} className={cn("relative overflow-hidden", SPANS[index])}>
              <Link
                href={collection.href}
                className="group relative flex h-full min-h-52 flex-col justify-between gap-8 p-5 transition-all md:min-h-60 md:p-6"
                style={{ backgroundColor: colors.bg }}
              >
                <div
                  className="pointer-events-none absolute top-0 right-0 h-full w-1/2 opacity-20 transition-opacity group-hover:opacity-30"
                  aria-hidden
                  style={{
                    background: `radial-gradient(ellipse at 100% 0%, ${colors.accent} 0%, transparent 70%)`,
                  }}
                />
                <div className="relative flex items-start justify-between figures text-sm text-muted">
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <span>
                    {collection.count} {plural(collection.count, t.count)}
                  </span>
                </div>
                <div className="relative">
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
                <span className="relative flex items-center gap-1.5 text-sm font-medium">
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
