import { ru } from "@/content/ru";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../ui/Accordion";
import { Container } from "../layout/Container";

const t = ru.landing.faq;

/** FAQ на Radix Accordion: стрелки, Home/End, Enter и пробел работают из коробки. */
export function FaqSection() {
  return (
    <section id="faq" aria-labelledby="faq-title">
      <Container className="py-section">
        <div className="grid-page gap-y-10">
          <header className="col-span-4 md:col-span-8 lg:col-span-4">
            <p className="mb-3 eyebrow text-muted">{t.eyebrow}</p>
            <h2 id="faq-title" className="font-display text-display-md text-balance">
              {t.title}
            </h2>
          </header>
          <div className="col-span-4 md:col-span-8 lg:col-span-7 lg:col-start-6">
            <Accordion
              type="single"
              collapsible
              className="rounded-xl bg-surface px-5 shadow-card md:px-6"
            >
              {t.items.map((item, index) => (
                <AccordionItem key={item.q} value={`faq-${index}`}>
                  <AccordionTrigger>{item.q}</AccordionTrigger>
                  <AccordionContent>{item.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </Container>
    </section>
  );
}
