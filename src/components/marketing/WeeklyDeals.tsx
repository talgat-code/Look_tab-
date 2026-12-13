import { ArrowRight, Percent } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/layout/Container";
import { ru } from "@/content/ru";

const t = ru.landing.finds;

interface WeeklyDealsProps {
  /** Самая большая скидка среди вещей блока, %; 0 — плашку не показываем. */
  maxDiscount: number;
  href: string;
  /** Лента карточек (ProductRail): приходит из страницы. */
  children: ReactNode;
}

/** Главный блок витрины: самые выгодные предложения бутиков на этой неделе. */
export function WeeklyDeals({ maxDiscount, href, children }: WeeklyDealsProps) {
  return (
    <section aria-labelledby="finds-title" className="pt-6 md:pt-10">
      <Container>
        <div className="rounded-xl bg-surface p-4 shadow-card md:p-8">
          <div className="mb-5 flex flex-col gap-3 md:mb-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              {maxDiscount > 0 && (
                <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-sale-soft px-3 py-1 text-sm font-semibold text-sale">
                  <Percent className="size-4" aria-hidden />
                  {t.badge(maxDiscount)}
                </p>
              )}
              <h2 id="finds-title" className="font-display text-display-md">
                {t.title}
              </h2>
              <p className="mt-1 text-base text-muted">{t.lead}</p>
            </div>
            <Link
              href={href}
              aria-label={t.allLabel}
              className="inline-flex h-11 shrink-0 items-center gap-1 self-start rounded-full bg-brand px-5 text-sm font-semibold text-on-brand transition-colors hover:bg-brand-deep md:self-auto"
            >
              {t.all}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          {children}
        </div>
      </Container>
    </section>
  );
}
