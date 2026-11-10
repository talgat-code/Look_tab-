import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { ButtonLink } from "@/components/ui/Button";
import { routes } from "@/config/navigation";
import { isDev } from "@/config/site";
import { ru } from "@/content/ru";

/** Временная заглушка этапа 1. Лендинг — этап 2 (docs/ROADMAP.md). */
export default function HomePage() {
  return (
    <Container className="py-section">
      <div className="grid-page gap-y-8">
        <p className="col-span-4 label-mono text-muted md:col-span-8 lg:col-span-12">
          {ru.home.eyebrow}
        </p>
        <h1 className="col-span-4 font-display text-display-xl text-balance md:col-span-8 lg:col-span-11">
          {ru.home.title}
        </h1>
        <p className="col-span-4 max-w-[44ch] text-lg text-muted md:col-span-5 lg:col-span-5 lg:col-start-1">
          {ru.home.lead}
        </p>
        <div className="col-span-4 flex flex-col gap-4 md:col-span-3 md:col-start-6 lg:col-span-4 lg:col-start-9">
          <p className="border-t border-ink pt-3 figures text-sm">{ru.home.status}</p>
          {isDev && (
            <ButtonLink
              href={routes.design}
              variant="secondary"
              iconEnd={<ArrowUpRight className="size-4" aria-hidden />}
              className="self-start"
            >
              {ru.home.designLink}
            </ButtonLink>
          )}
        </div>
      </div>
    </Container>
  );
}
