import { ArrowRight } from "lucide-react";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";
import { HangerIcon } from "../ui/HangerIcon";
import { ButtonLink } from "../ui/Button";

const t = ru.landing.banner;

/** Вешалки на штанге: рисунок вместо фото, пока у бутиков нет общих съёмок. */
function Rack({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none select-none", className)}>
      <div className="h-1 rounded-full bg-night-muted" />
      <div className="-mt-1.5 flex justify-between px-2 text-night-muted">
        {Array.from({ length: 5 }, (_, index) => (
          <HangerIcon key={index} strokeWidth={1.25} className="size-16 md:size-20" />
        ))}
      </div>
    </div>
  );
}

/** Тёмный баннер главной: «Локальные бутики» и вход в каталог. */
export function PromoBanner({ className }: { className?: string }) {
  return (
    <section
      aria-labelledby="promo-title"
      className={cn("relative overflow-hidden rounded-xl bg-night text-on-brand", className)}
    >
      <div className="relative z-[1] flex flex-col items-start gap-3 p-5 pb-28 md:max-w-[60%] md:p-10 md:pb-10 lg:p-12">
        <p className="eyebrow text-night-muted">{t.eyebrow}</p>
        <h1 id="promo-title" className="font-display text-display-lg text-balance">
          {t.title}
        </h1>
        <p className="max-w-[36ch] text-base text-night-muted md:text-lg">{t.lead}</p>
        <ButtonLink
          href={routes.catalog}
          className="mt-2"
          iconEnd={<ArrowRight className="size-4" aria-hidden />}
        >
          {t.cta}
        </ButtonLink>
      </div>
      <Rack className="absolute right-4 bottom-4 w-60 opacity-40 md:top-1/2 md:right-10 md:bottom-auto md:w-80 md:-translate-y-1/2 lg:w-96" />
    </section>
  );
}
