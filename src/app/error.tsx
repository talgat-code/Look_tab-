"use client";

import { useEffect } from "react";
import { Container } from "@/components/layout/Container";
import { Button, ButtonLink } from "@/components/ui/Button";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Подключить сюда отчёты об ошибках, когда появится аналитика (этап 7).
    console.error(error);
  }, [error]);

  return (
    <Container className="py-section">
      <div className="grid-page gap-y-6">
        <p className="col-span-4 label-mono text-muted md:col-span-8 lg:col-span-12">
          {ru.errors.errorCode}
        </p>
        <div className="col-span-4 flex flex-col items-start gap-4 border-t border-ink pt-4 md:col-span-6 lg:col-span-6">
          <h1 className="font-display text-display-lg text-balance">{ru.errors.errorTitle}</h1>
          <p className="max-w-[44ch] text-base text-muted">{ru.errors.errorText}</p>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => retry()}>{ru.common.tryAgain}</Button>
            <ButtonLink href={routes.home} variant="secondary">
              {ru.common.backToHome}
            </ButtonLink>
          </div>
        </div>
      </div>
    </Container>
  );
}
