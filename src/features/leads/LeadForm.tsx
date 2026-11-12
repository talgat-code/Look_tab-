"use client";

import Link from "next/link";
import { useId, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { Notice } from "@/components/ui/Notice";
import { Textarea } from "@/components/ui/Textarea";
import { routes } from "@/config/navigation";
import { cities, siteConfig } from "@/config/site";
import { ru } from "@/content/ru";
import { maskKzPhone } from "@/lib/phone";
import { HONEYPOT_FIELD } from "./process-lead";
import { LEAD_FIELD_ORDER, parseLead, type LeadErrors, type LeadFieldName } from "./schema";

const t = ru.leads;

interface Values {
  storeName: string;
  city: string;
  contactName: string;
  phone: string;
  instagram: string;
  message: string;
  consent: boolean;
  [HONEYPOT_FIELD]: string;
}

type Status =
  { kind: "idle" } | { kind: "sending" } | { kind: "success" } | { kind: "error"; message: string };

const initialValues = (): Values => ({
  storeName: "",
  city: cities.find((city) => city.slug === siteConfig.defaultCity)?.name ?? "",
  contactName: "",
  phone: "",
  instagram: "",
  message: "",
  consent: false,
  [HONEYPOT_FIELD]: "",
});

const fieldId = (name: LeadFieldName) => `lead-${name}`;

/**
 * Форма «Подключить магазин». Проверка на клиенте нужна для подсказок, окончательную решает
 * сервер (тот же zod-схема). Доступность: ошибки в aria-live, фокус на первое неверное поле,
 * итог отправки получает фокус и озвучивается.
 */
export function LeadForm({ className }: { className?: string }) {
  const [values, setValues] = useState<Values>(initialValues);
  const [errors, setErrors] = useState<LeadErrors>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const summaryRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const citiesListId = useId();

  const sending = status.kind === "sending";

  function set<K extends keyof Values>(key: K, value: Values[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    if (key in errors) setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function focusSoon(element: () => HTMLElement | null) {
    // Ждём отрисовки сообщения, иначе фокусировать пока нечего.
    requestAnimationFrame(() => element()?.focus());
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;

    const parsed = parseLead(values);
    if (!parsed.ok) {
      setErrors(parsed.errors);
      setStatus({ kind: "idle" });
      const first = LEAD_FIELD_ORDER.find((name) => parsed.errors[name]);
      focusSoon(() => (first ? document.getElementById(fieldId(first)) : summaryRef.current));
      return;
    }

    setErrors({});
    setStatus({ kind: "sending" });
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(values),
      });
      if (response.ok) {
        setStatus({ kind: "success" });
        focusSoon(() => resultRef.current);
        return;
      }
      const body = (await response.json().catch(() => null)) as {
        code?: string;
        errors?: LeadErrors;
      } | null;
      if (response.status === 400 && body?.errors && Object.keys(body.errors).length > 0) {
        setErrors(body.errors);
        setStatus({ kind: "error", message: t.errors.invalid });
      } else if (response.status === 429) {
        setStatus({ kind: "error", message: t.errors.rateLimited });
      } else {
        setStatus({ kind: "error", message: t.errors.server });
      }
    } catch {
      setStatus({ kind: "error", message: t.errors.network });
    }
    focusSoon(() => resultRef.current);
  }

  if (status.kind === "success") {
    return (
      <div className={className}>
        <div ref={resultRef} tabIndex={-1} role="status" className="outline-offset-4">
          <Notice tone="success" title={t.success.title}>
            {t.success.text}
          </Notice>
        </div>
        <Button
          variant="secondary"
          className="mt-4"
          onClick={() => {
            setValues(initialValues());
            setStatus({ kind: "idle" });
          }}
        >
          {t.success.again}
        </Button>
      </div>
    );
  }

  const errorList = LEAD_FIELD_ORDER.filter((name) => errors[name]);

  return (
    <form
      noValidate
      onSubmit={submit}
      aria-busy={sending}
      className={className}
      aria-label={t.legend}
    >
      {/* Ошибки проверки: сводка с переходом к полям. aria-live озвучивает её при появлении. */}
      <div
        ref={summaryRef}
        tabIndex={-1}
        role="alert"
        aria-live="assertive"
        className="outline-offset-4"
      >
        {errorList.length > 0 && (
          <Notice tone="error" title={t.errorSummary} className="mb-6">
            <ul className="list-disc pl-5">
              {errorList.map((name) => (
                <li key={name}>
                  <a href={`#${fieldId(name)}`} className="underline underline-offset-2">
                    {errors[name]}
                  </a>
                </li>
              ))}
            </ul>
          </Notice>
        )}
      </div>

      <div className="flex flex-col gap-5">
        <Input
          id={fieldId("storeName")}
          label={t.fields.storeName}
          name="storeName"
          autoComplete="organization"
          required
          value={values.storeName}
          error={errors.storeName}
          onChange={(event) => set("storeName", event.target.value)}
        />

        <Input
          id={fieldId("city")}
          label={t.fields.city}
          name="city"
          autoComplete="address-level2"
          list={citiesListId}
          required
          value={values.city}
          error={errors.city}
          onChange={(event) => set("city", event.target.value)}
        />
        <datalist id={citiesListId}>
          {cities.map((city) => (
            <option key={city.slug} value={city.name} />
          ))}
        </datalist>

        <Input
          id={fieldId("contactName")}
          label={t.fields.contactName}
          name="contactName"
          autoComplete="name"
          required
          value={values.contactName}
          error={errors.contactName}
          onChange={(event) => set("contactName", event.target.value)}
        />

        <Input
          id={fieldId("phone")}
          label={t.fields.phone}
          hint={t.fields.phoneHint}
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+7 (700) 000-00-00"
          required
          className="figures"
          value={values.phone}
          error={errors.phone}
          onChange={(event) => set("phone", maskKzPhone(event.target.value))}
        />

        <Input
          id={fieldId("instagram")}
          label={`${t.fields.instagram} (${ru.common.optional})`}
          hint={t.fields.instagramHint}
          name="instagram"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={values.instagram}
          error={errors.instagram}
          onChange={(event) => set("instagram", event.target.value)}
        />

        <Textarea
          id={fieldId("message")}
          label={`${t.fields.message} (${ru.common.optional})`}
          hint={t.fields.messageHint}
          name="message"
          value={values.message}
          error={errors.message}
          onChange={(event) => set("message", event.target.value)}
        />

        {/* Ловушка для ботов: скрыта от людей и скринридеров, в табуляции не участвует. */}
        <div aria-hidden className="sr-only">
          <input
            type="text"
            name={HONEYPOT_FIELD}
            tabIndex={-1}
            autoComplete="off"
            value={values[HONEYPOT_FIELD]}
            onChange={(event) => set(HONEYPOT_FIELD, event.target.value)}
          />
        </div>

        <Checkbox
          id={fieldId("consent")}
          name="consent"
          required
          checked={values.consent}
          error={errors.consent}
          onChange={(event) => set("consent", event.target.checked)}
          label={
            <>
              {t.consent.before}
              <Link
                href={routes.privacy}
                className="underline underline-offset-2 hover:text-accent"
              >
                {t.consent.link}
              </Link>
              {t.consent.after}
            </>
          }
        />
      </div>

      <div
        ref={status.kind === "error" ? resultRef : undefined}
        tabIndex={-1}
        role="alert"
        className="outline-offset-4"
      >
        {status.kind === "error" && (
          <Notice tone="error" title={t.errors.title} className="mt-6">
            {status.message}
          </Notice>
        )}
      </div>

      <Button type="submit" size="lg" loading={sending} className="mt-6 w-full sm:w-auto">
        {sending ? t.sending : t.submit}
      </Button>
    </form>
  );
}
