"use client";

import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";
import { Notice } from "@/components/ui/Notice";
import { Select } from "@/components/ui/Select";
import { ru } from "@/content/ru";
import { mySizeStore } from "@/features/catalog/use-my-size";
import { SIZE_SYSTEMS, SIZE_SYSTEM_ORDER, sortSizes } from "@/lib/sizes";
import type { City } from "@/types";
import { saveProfile, type ProfileFormState } from "./actions";

const t = ru.profilePage.form;

interface ProfileFormProps {
  displayName: string;
  city: string | null;
  mySizes: readonly string[];
  cities: readonly City[];
}

/** Имя, город и «мой размер». Размеры после сохранения сразу попадают и в localStorage. */
export function ProfileForm({ displayName, city, mySizes, cities }: ProfileFormProps) {
  const [state, action, pending] = useActionState<ProfileFormState, FormData>(saveProfile, {
    status: "idle",
  });
  const [sizes, setSizes] = useState<string[]>([...mySizes]);

  useEffect(() => {
    if (state.status === "saved" && state.mySizes) mySizeStore.write(state.mySizes);
  }, [state]);

  const toggle = (size: string) =>
    setSizes((current) =>
      current.includes(size) ? current.filter((s) => s !== size) : sortSizes([...current, size]),
    );

  return (
    <form action={action} className="flex flex-col gap-5">
      <Input
        label={t.name}
        name="displayName"
        autoComplete="given-name"
        placeholder={t.namePlaceholder}
        defaultValue={displayName}
        maxLength={60}
        error={state.errors?.displayName}
      />
      <Select label={t.city} name="city" defaultValue={city ?? ""}>
        {cities.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.name}
          </option>
        ))}
      </Select>

      <fieldset className="flex flex-col gap-3">
        <legend className="text-sm font-medium">{t.sizes}</legend>
        <p className="-mt-1 text-xs text-muted">{t.sizesHint}</p>
        {SIZE_SYSTEM_ORDER.map((system) => (
          <div key={system} className="flex flex-col gap-2">
            <p className="text-xs text-muted" aria-hidden>
              {t.sizeGroups[system]}
            </p>
            <div className="flex flex-wrap gap-2" role="group" aria-label={t.sizeGroups[system]}>
              {SIZE_SYSTEMS[system].map((size) => (
                <Chip key={size} mono selected={sizes.includes(size)} onClick={() => toggle(size)}>
                  {size}
                </Chip>
              ))}
            </div>
          </div>
        ))}
        {sizes.map((size) => (
          <input key={size} type="hidden" name="mySizes" value={size} />
        ))}
      </fieldset>

      <div className="flex flex-wrap items-center gap-3" aria-live="polite">
        <Button type="submit" loading={pending}>
          {t.save}
        </Button>
        {state.status === "saved" && !pending && <p className="text-sm text-muted">{t.saved}</p>}
      </div>
      {state.errors?.form && (
        <Notice tone="error" role="alert">
          {state.errors.form}
        </Notice>
      )}
    </form>
  );
}
