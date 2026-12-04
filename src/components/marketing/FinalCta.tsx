import { ArrowRight } from "lucide-react";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";
import { Container } from "../layout/Container";
import { ButtonLink } from "../ui/Button";

const t = ru.landing.final;

export function FinalCta() {
  return (
    <section aria-labelledby="final-title" className="relative overflow-hidden border-t border-ink">
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden
        style={{
          background:
            "radial-gradient(ellipse 50% 80% at 80% 50%, rgba(186, 56, 32, 0.05) 0%, transparent 70%)",
        }}
      />
      <Container className="relative py-section">
        <p className="mb-6 label-mono text-muted">{t.eyebrow}</p>
        <h2 id="final-title" className="font-display text-display-xl text-balance lg:max-w-[16ch]">
          {t.title}
        </h2>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <ButtonLink
            href={routes.catalog}
            size="lg"
            iconEnd={<ArrowRight className="size-5" aria-hidden />}
          >
            {t.findCta}
          </ButtonLink>
          <ButtonLink href={routes.forStores} size="lg" variant="secondary">
            {t.storeCta}
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
