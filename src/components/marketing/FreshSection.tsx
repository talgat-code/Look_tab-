import type { ReactNode } from "react";
import { ru } from "@/content/ru";
import { routes } from "@/config/navigation";
import { ButtonLink } from "../ui/Button";
import { EmptyState } from "../ui/EmptyState";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/Tabs";
import { Section } from "../layout/Section";

const t = ru.landing.fresh;

export interface FreshTab {
  key: "sale" | "last" | "new";
  label: string;
  total: number;
  href: string;
  linkLabel: string;
  /** Сетка карточек, собранная страницей. */
  content: ReactNode;
}

/** Табы «Скидки / Последние размеры / Новинки». Пустой таб честно говорит, что пуст. */
export function FreshSection({ tabs }: { tabs: readonly FreshTab[] }) {
  const first = tabs.find((tab) => tab.total > 0) ?? tabs[0];

  return (
    <Section
      id="fresh"
      bordered
      eyebrow={t.eyebrow}
      title={t.title}
      aside={
        <ButtonLink href={routes.catalog} variant="secondary">
          {t.allCatalog}
        </ButtonLink>
      }
    >
      <Tabs defaultValue={first?.key}>
        <TabsList>
          {tabs.map((tab) => (
            <TabsTrigger key={tab.key} value={tab.key}>
              {tab.label}
              <span className="ml-2 figures text-xs text-muted">{tab.total}</span>
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map((tab) => (
          <TabsContent key={tab.key} value={tab.key} className="pt-8">
            {tab.total > 0 ? (
              <>
                {tab.content}
                <div className="mt-10">
                  <ButtonLink href={tab.href} variant="secondary">
                    {tab.linkLabel}
                  </ButtonLink>
                </div>
              </>
            ) : (
              <EmptyState
                title={t.empty}
                action={<ButtonLink href={routes.catalog}>{t.allCatalog}</ButtonLink>}
              />
            )}
          </TabsContent>
        ))}
      </Tabs>
    </Section>
  );
}
