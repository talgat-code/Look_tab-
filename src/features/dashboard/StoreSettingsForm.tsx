"use client";

import { ImagePlus } from "lucide-react";
import Image from "next/image";
import { useActionState, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Notice } from "@/components/ui/Notice";
import { Textarea } from "@/components/ui/Textarea";
import { ru } from "@/content/ru";
import { squareWebp } from "@/features/media/compress";
import type { DashboardStore } from "@/types";
import { saveStoreSettings, uploadStoreLogo, type SettingsState } from "./actions";

const t = ru.dashboard.settings;

export function StoreSettingsForm({ store }: { store: DashboardStore }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveStoreSettings, {
    status: "idle",
  });
  const [logo, setLogo] = useState(store.logo ?? null);
  const [logoError, setLogoError] = useState(false);
  const [uploading, startUpload] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const e = state.errors ?? {};

  function onLogo(file: File | undefined) {
    if (!file) return;
    setLogoError(false);
    startUpload(async () => {
      const blob = await squareWebp(file, 512);
      if (!blob) return setLogoError(true);
      const form = new FormData();
      form.set("logo", new File([blob], "logo.webp", { type: "image/webp" }));
      const result = await uploadStoreLogo(form);
      if (result.ok && result.url) setLogo(result.url);
      else setLogoError(true);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-paper-deep">
          {logo && <Image src={logo} alt={t.logo} fill sizes="80px" className="object-cover" />}
        </div>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(event) => {
            onLogo(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <Button
          variant="secondary"
          size="sm"
          loading={uploading}
          iconStart={<ImagePlus className="size-4" aria-hidden />}
          onClick={() => input.current?.click()}
        >
          {t.changeLogo}
        </Button>
        {logoError && (
          <p role="alert" className="text-xs font-medium text-danger">
            {ru.dashboard.editor.errors.photoFailed}
          </p>
        )}
      </div>

      <form action={action} className="flex flex-col gap-4" noValidate>
        <Input
          label={t.name}
          name="name"
          defaultValue={store.name}
          maxLength={100}
          error={e.name}
        />
        <Input
          label={t.address}
          name="address"
          defaultValue={store.address}
          maxLength={200}
          error={e.address}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t.phone}
            name="phone"
            type="tel"
            defaultValue={store.phone}
            error={e.phone}
          />
          <Input
            label={t.whatsapp}
            hint={t.whatsappHint}
            name="whatsapp"
            type="tel"
            defaultValue={store.whatsapp ? `+${store.whatsapp}` : ""}
            error={e.whatsapp}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t.instagram}
            name="instagram"
            defaultValue={store.instagram ? `@${store.instagram}` : ""}
            error={e.instagram}
          />
          <Input
            label={t.workingHours}
            name="workingHours"
            placeholder={t.workingHoursPlaceholder}
            defaultValue={store.workingHours}
            maxLength={100}
            error={e.workingHours}
          />
        </div>
        <Textarea
          label={t.description}
          name="description"
          defaultValue={store.description}
          rows={4}
          maxLength={1000}
          error={e.description}
        />
        <div className="flex flex-wrap items-center gap-3" aria-live="polite">
          <Button type="submit" loading={pending}>
            {t.save}
          </Button>
          {state.status === "saved" && !pending && <p className="text-sm text-muted">{t.saved}</p>}
        </div>
        {state.status === "error" && e.form && (
          <Notice tone="error" role="alert">
            {e.form}
          </Notice>
        )}
      </form>
    </div>
  );
}
