import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ButtonLink } from "@/components/ui/Button";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";

export const metadata: Metadata = {
  title: ru.errors.notFoundTitle,
  robots: { index: false },
};

export default function NotFound() {
  return (
    <Container className="py-section">
      <div className="grid-page gap-y-6">
        <p className="col-span-4 font-display text-display-xl text-brand md:col-span-8 lg:col-span-12">
          {ru.errors.notFoundCode}
        </p>
        <div className="col-span-4 flex flex-col items-start gap-4 border-t border-line pt-4 md:col-span-5 lg:col-span-5">
          <h1 className="font-display text-display-md text-balance">{ru.errors.notFoundTitle}</h1>
          <p className="max-w-[40ch] text-base text-muted">{ru.errors.notFoundText}</p>
          <ButtonLink href={routes.home}>{ru.common.backToHome}</ButtonLink>
        </div>
      </div>
    </Container>
  );
}
