import { ru } from "@/content/ru";
import { Container } from "../layout/Container";

const t = ru.landing.how;

/**
 * Три шага. Композиция отличается от соседних блоков: заголовок слева «прилипает»,
 * шаги справа идут столбиком, номера крупные и моноширинные, иконок нет.
 */
export function HowItWorks() {
  return (
    <section id="how" aria-labelledby="how-title" className="border-t border-line">
      <Container className="py-section">
        <div className="grid-page gap-y-10">
          <header className="col-span-4 md:col-span-8 lg:col-span-4">
            <div className="lg:sticky lg:top-24">
              <p className="mb-3 label-mono text-muted">{t.eyebrow}</p>
              <h2 id="how-title" className="font-display text-display-md text-balance">
                {t.title}
              </h2>
            </div>
          </header>

          <div className="col-span-4 md:col-span-8 lg:col-span-7 lg:col-start-6">
            <ol>
              {t.steps.map((step, index) => (
                <li
                  key={step.title}
                  className="grid grid-cols-[auto_1fr] items-baseline gap-x-5 border-t border-ink py-6 md:gap-x-10 md:py-8"
                >
                  <span aria-hidden className="figures text-display-lg leading-none tabular-nums">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3 className="text-xl font-medium text-balance md:text-2xl">{step.title}</h3>
                    <p className="mt-2 max-w-[48ch] text-base text-muted">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="border-t border-ink pt-5 text-lg font-medium">
              <span className="block max-w-[40ch] text-balance">{t.note}</span>
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}
