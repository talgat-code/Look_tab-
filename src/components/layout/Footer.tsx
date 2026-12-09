import Link from "next/link";
import { contacts, isDemoData } from "@/config/site";
import { footerLinks, navItems } from "@/config/navigation";
import { ru } from "@/content/ru";
import { Container } from "./Container";
import { Wordmark } from "./Wordmark";

interface FooterProps {
  year: number;
}

const linkClass = "inline-flex h-11 items-center text-base transition-colors hover:text-brand";

/** В подвале разделы без «Главной» и «Профиля»: они есть в шапке и нижнем меню. */
const SECTION_KEYS = new Set(["catalog", "stores", "favorites"]);

export function Footer({ year }: FooterProps) {
  const sections = [
    ...navItems
      .filter((item) => SECTION_KEYS.has(item.key))
      .map((item) => ({ key: item.key, href: item.href, label: ru.nav[item.key] })),
    ...footerLinks.map((item) => ({ key: item.key, href: item.href, label: ru.nav[item.key] })),
  ];

  return (
    <footer className="mt-section-sm border-t border-line bg-surface">
      <Container className="py-section-sm">
        <div className="grid-page gap-y-10">
          <div className="col-span-4 md:col-span-8 lg:col-span-5">
            <Wordmark size="lg" />
            <p className="mt-4 max-w-[36ch] text-base text-muted">{ru.footer.about}</p>
            <p className="mt-3 max-w-[36ch] text-sm text-muted">{ru.footer.stage}</p>
          </div>

          <nav
            aria-label={ru.common.footerNav}
            className="col-span-4 md:col-span-4 lg:col-span-3 lg:col-start-7"
          >
            <p className="mb-3 eyebrow text-muted">{ru.footer.sections}</p>
            <ul>
              {sections.map((item) => (
                <li key={item.key}>
                  <Link href={item.href} className={linkClass}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="col-span-4 md:col-span-4 lg:col-span-3 lg:col-start-10">
            <p className="mb-3 eyebrow text-muted">{ru.footer.contactsTitle}</p>
            <ul>
              <li>
                <a href={`mailto:${contacts.email}`} className={linkClass}>
                  {contacts.email}
                </a>
              </li>
              <li>
                <a
                  href={`https://instagram.com/${contacts.instagram}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  {ru.footer.contactInstagram}: @{contacts.instagram}
                  <span className="sr-only"> ({ru.common.opensInNewTab})</span>
                </a>
              </li>
              <li>
                <a
                  href={`https://wa.me/${contacts.whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  {ru.footer.contactWhatsapp}: {contacts.whatsappDisplay}
                  <span className="sr-only"> ({ru.common.opensInNewTab})</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-line pt-5 text-muted">
          {isDemoData && (
            <p className="text-sm">
              <span className="mr-2 inline-flex h-6 items-center rounded-full border border-line-strong px-2.5 eyebrow text-ink">
                {ru.demo.label}
              </span>
              {ru.footer.demo}
            </p>
          )}
          <div className="flex flex-wrap justify-between gap-x-6 gap-y-2 eyebrow">
            <span>{ru.footer.rights(year)}</span>
            <span>{ru.footer.city}</span>
          </div>
        </div>
      </Container>
    </footer>
  );
}
