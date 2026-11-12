import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ButtonLink } from "@/components/ui/Button";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";

const t = ru.pages.about;

export const metadata: Metadata = {
  title: t.meta.title,
  description: t.meta.description,
  alternates: { canonical: routes.about },
};

export default function AboutPage() {
  return (
    <Container className="py-section">
      <div className="grid-page gap-y-12">
        <header className="col-span-4 md:col-span-8 lg:col-span-9">
          <p className="mb-4 label-mono text-muted">{t.eyebrow}</p>
          <h1 className="font-display text-display-lg text-balance">{t.title}</h1>
        </header>

        <div className="col-span-4 flex flex-col gap-5 text-lg md:col-span-6 lg:col-span-5 lg:col-start-1">
          {t.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>

        <section
          aria-labelledby="stage-title"
          className="col-span-4 border-t border-ink pt-4 md:col-span-6 lg:col-span-5 lg:col-start-8"
        >
          <h2 id="stage-title" className="mb-4 label-mono text-muted">
            {t.stageTitle}
          </h2>
          <div className="flex flex-col gap-4 text-base">
            {t.stage.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="principles-title"
          className="col-span-4 md:col-span-8 lg:col-span-7 lg:col-start-1"
        >
          <h2 id="principles-title" className="mb-4 label-mono text-muted">
            {t.principlesTitle}
          </h2>
          <ol className="border-t border-ink">
            {t.principles.map((principle, index) => (
              <li
                key={principle}
                className="grid grid-cols-[auto_1fr] gap-5 border-b border-line py-5 text-lg"
              >
                <span aria-hidden className="figures text-muted">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span>{principle}</span>
              </li>
            ))}
          </ol>
        </section>

        <div className="col-span-4 flex flex-col gap-3 sm:flex-row md:col-span-8">
          <ButtonLink href={routes.catalog} size="lg">
            {t.catalogCta}
          </ButtonLink>
          <ButtonLink href={routes.forStores} size="lg" variant="secondary">
            {t.storesCta}
          </ButtonLink>
        </div>
      </div>
    </Container>
  );
}
