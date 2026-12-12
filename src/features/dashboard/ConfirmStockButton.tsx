"use client";

import { CheckCheck } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { ru } from "@/content/ru";
import { confirmStock } from "./actions";

const t = ru.dashboard.stale;

/** «Всё в наличии»: одним нажатием подтверждает актуальность всех видимых товаров. */
export function ConfirmStockButton() {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        size="sm"
        loading={pending}
        iconStart={<CheckCheck className="size-4" aria-hidden />}
        onClick={() =>
          startTransition(async () => {
            const result = await confirmStock();
            setMessage(result.ok ? t.confirmed(result.count) : ru.dashboard.products.failed);
          })
        }
      >
        {t.confirm}
      </Button>
      <p role="status" className="text-sm text-muted">
        {message}
      </p>
    </div>
  );
}
