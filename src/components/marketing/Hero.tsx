import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ru } from "@/content/ru";
import { Container } from "../layout/Container";

const t = ru.landing.hero;

export interface HeroExample {
  label: string;
  href: string;
}

interface HeroProps {
  /** Форма поиска (клиентский компонент). */
  search: ReactNode;
  examples: readonly HeroExample[];
}

/**
 * Первый экран. Композиция: заголовок на всю ширину, подзаголовок со смещением вправо,
 * поиск полосой с вертикальными разделителями, ниже примеры запросов.
 */
export function Hero({ search, examples }: HeroProps) {
  return (
    <section aria-labelledby="hero-title">
      <Container className="pt-section pb-section-sm">
        <p className="mb-6 label-mono text-muted">{t.eyebrow}</p>
        <h1 id="hero-title" className="font-display text-display-lg text-balance lg:max-w-[22ch]">
          {t.title}
        </h1>

        <div className="mt-8 mb-10 grid-page lg:mt-12">
          <p className="col-span-4 max-w-[46ch] text-lg text-muted md:col-span-6 lg:col-span-5 lg:col-start-8">
            {t.lead}
          </p>
        </div>

        {search}

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-1">
          <p className="label-mono text-muted">{t.examplesLabel}</p>
          <ul className="flex flex-wrap gap-x-6 gap-y-1">
            {examples.map((example) => (
              <li key={example.label}>
                <Link
                  href={example.href}
                  className="group inline-flex min-h-11 items-center gap-1.5 text-base underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
                >
                  {example.label}
                  <ArrowUpRight
                    className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
