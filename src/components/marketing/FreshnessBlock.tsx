import { TriangleAlert } from "lucide-react";
import { ru } from "@/content/ru";
import { Container } from "../layout/Container";

const t = ru.landing.freshness;

/**
 * Блок про актуальность данных. Единственный тёмный блок страницы: он ломает ритм
 * светлых секций там, где нужно остановить взгляд. Тексты на ink только paper и paper/80
 * (контраст выше 8:1); акцент на тёмном не используется.
 */
export function FreshnessBlock() {
  return (
    <section id="freshness" aria-labelledby="freshness-title" className="bg-ink text-paper">
      <Container className="py-section">
        <div className="grid-page gap-y-12">
          <div className="col-span-4 md:col-span-8 lg:col-span-6">
            <p className="mb-4 label-mono text-paper/70">{t.eyebrow}</p>
            <h2 id="freshness-title" className="font-display text-display-lg text-balance">
              {t.title}
            </h2>
            <p className="mt-6 max-w-[46ch] text-lg text-paper/80">{t.lead}</p>

            <ul className="mt-10 max-w-[52ch] border-t border-paper/30">
              {t.rules.map((rule, index) => (
                <li
                  key={rule}
                  className="grid grid-cols-[auto_1fr] gap-4 border-b border-paper/30 py-4"
                >
                  <span aria-hidden className="figures text-paper/70">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-span-4 md:col-span-6 lg:col-span-4 lg:col-start-9">
            <p className="mb-4 label-mono text-paper/70">{t.exampleLabel}</p>
            <ul className="border border-paper/40">
              {t.examples.map((when, index) => {
                const stale = index === t.examples.length - 1;
                return (
                  <li key={when} className="border-b border-paper/40 p-4 last:border-b-0">
                    <p className="figures text-sm">{ru.product.updated(when)}</p>
                    {stale && (
                      <p className="mt-2 flex items-start gap-2 text-sm font-medium">
                        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                        {t.exampleStale}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </Container>
    </section>
  );
}
