"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { Notice } from "@/components/ui/Notice";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { ru } from "@/content/ru";
import { maskKzPhone } from "@/lib/phone";
import type { City } from "@/types";
import { registerStore, type RegisterState } from "./actions";

const t = ru.dashboard.register;

/** Регистрация магазина: те же поля, что в заявке, плюс город из списка и адрес. */
export function RegisterStoreForm({
  cities,
  defaultCity,
}: {
  cities: readonly City[];
  defaultCity: string;
}) {
  const [state, action, pending] = useActionState<RegisterState, FormData>(registerStore, {});
  const [phone, setPhone] = useState("");
  const e = state.errors ?? {};

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      {e.form && (
        <Notice tone="error" role="alert">
          {e.form}
        </Notice>
      )}
      <Input label={t.name} name="storeName" maxLength={100} required error={e.storeName} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label={t.city} name="city" defaultValue={defaultCity} error={e.city}>
          {cities.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </Select>
        <Input
          label={t.address}
          name="address"
          placeholder={t.addressPlaceholder}
          maxLength={200}
          error={e.address}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label={t.contactName}
          name="contactName"
          autoComplete="name"
          maxLength={100}
          required
          error={e.contactName}
        />
        <Input
          label={t.phone}
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={phone}
          onChange={(event) => setPhone(maskKzPhone(event.target.value))}
          placeholder="+7 (7__) ___-__-__"
          required
          error={e.phone}
        />
      </div>
      <Input
        label={`${t.instagram} (${ru.common.optional})`}
        name="instagram"
        placeholder="@"
        maxLength={60}
        error={e.instagram}
      />
      <Textarea
        label={`${t.message} (${ru.common.optional})`}
        name="message"
        rows={3}
        maxLength={1000}
        error={e.message}
      />
      <Checkbox label={t.consent} name="consent" required error={e.consent} />
      <Button type="submit" size="lg" loading={pending} className="self-start">
        {t.submit}
      </Button>
    </form>
  );
}
