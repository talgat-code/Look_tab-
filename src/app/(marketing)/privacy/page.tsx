import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { Notice } from "@/components/ui/Notice";
import { routes } from "@/config/navigation";
import { contacts } from "@/config/site";
import { ru } from "@/content/ru";

const t = ru.pages.privacy;

export const metadata: Metadata = {
  title: t.meta.title,
  description: t.meta.description,
  alternates: { canonical: routes.privacy },
};

export default function PrivacyPage() {
  return (
    <Container className="py-section">
      <div className="grid-page gap-y-10">
        <header className="col-span-4 md:col-span-8 lg:col-span-9">
          <p className="mb-4 eyebrow text-muted">{t.eyebrow}</p>
          <h1 className="font-display text-display-lg text-balance">{t.title}</h1>
          <p className="mt-4 text-sm text-muted">{t.updated}</p>
        </header>

        <div className="col-span-4 md:col-span-8 lg:col-span-7">
          {/* TODO-пометка видна на странице намеренно: текст нельзя публиковать без юриста. */}
          <Notice tone="warning" className="mb-10">
            {t.draft}
          </Notice>

          <div className="flex flex-col gap-10">
            {t.sections.map((section) => (
              <section key={section.title} className="border-t border-line pt-4">
                <h2 className="mb-3 font-display text-xl font-bold tracking-tight">
                  {section.title}
                </h2>
                <div className="flex max-w-[62ch] flex-col gap-3 text-base">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </section>
            ))}

            <section className="border-t border-line pt-4">
              <h2 className="mb-3 font-display text-xl font-bold tracking-tight">
                {t.contactsTitle}
              </h2>
              <p>
                <a
                  href={`mailto:${contacts.email}`}
                  className="underline underline-offset-4 hover:text-brand"
                >
                  {contacts.email}
                </a>
              </p>
            </section>
          </div>
        </div>
      </div>
    </Container>
  );
}
