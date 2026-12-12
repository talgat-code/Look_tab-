import Link from "next/link";
import type { ReactNode } from "react";
import { ru } from "@/content/ru";
import { Container } from "../layout/Container";

const t = ru.landing.stores;

function Block({ title, items }: { title: string; items: readonly string[] }) {
  return (
    <div className="border-t border-line pt-4">
      <h3 className="mb-4 eyebrow text-muted">{title}</h3>
      <ul className="flex flex-col gap-3">
        {items.map((item) => (
          <li key={item} className="grid grid-cols-[auto_1fr] gap-3 text-base">
            <span aria-hidden className="mt-2.5 size-1.5 rounded-full bg-brand" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Блок для магазинов с якорем #for-stores. Форма заявки приходит слотом;
 * registerHref — ссылка на самостоятельную регистрацию (есть, когда подключена база).
 */
export function ForStores({ form, registerHref }: { form: ReactNode; registerHref?: string }) {
  return (
    <section
      id="for-stores"
      aria-labelledby="for-stores-title"
      className="mt-section-sm scroll-mt-16 bg-paper-deep"
    >
      <Container className="py-section">
        <div className="grid-page gap-y-12">
          <div className="col-span-4 md:col-span-8 lg:col-span-6">
            <p className="mb-4 eyebrow text-muted">{t.eyebrow}</p>
            <h2 id="for-stores-title" className="font-display text-display-md text-balance">
              {t.title}
            </h2>
            <p className="mt-5 max-w-[50ch] text-lg text-muted">{t.lead}</p>

            <div className="mt-10 flex flex-col gap-8">
              <Block title={t.gets.title} items={t.gets.items} />
              <Block title={t.needs.title} items={t.needs.items} />
              <div className="border-t border-line pt-4">
                <h3 className="mb-4 eyebrow text-muted">{t.help.title}</h3>
                <p className="max-w-[52ch] text-base">{t.help.text}</p>
              </div>
            </div>
          </div>

          <div className="col-span-4 md:col-span-8 lg:col-span-5 lg:col-start-8">
            <div className="rounded-xl bg-surface p-5 shadow-card md:p-8 lg:sticky lg:top-24">
              <h3 className="font-display text-2xl font-bold tracking-tight">{t.formTitle}</h3>
              <p className="mt-2 mb-6 text-sm text-muted">{t.formLead}</p>
              {form}
              {registerHref && (
                <p className="mt-6 border-t border-line pt-4 text-sm text-muted">
                  {t.register.text}{" "}
                  <Link
                    href={registerHref}
                    className="font-medium text-brand underline underline-offset-4"
                  >
                    {t.register.link}
                  </Link>
                </p>
              )}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
