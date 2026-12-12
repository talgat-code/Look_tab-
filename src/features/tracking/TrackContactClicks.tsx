"use client";

import type { ComponentProps } from "react";
import { track } from "./client";

interface TrackContactClicksProps extends ComponentProps<"div"> {
  storeId: string;
  productId?: string;
  source?: string;
}

/**
 * Обёртка для серверных ссылок на продавца (WhatsApp, звонок, Instagram):
 * любой клик по ссылке внутри считается переходом к магазину.
 */
export function TrackContactClicks({
  storeId,
  productId,
  source,
  onClickCapture,
  ...props
}: TrackContactClicksProps) {
  return (
    <div
      {...props}
      onClickCapture={(event) => {
        onClickCapture?.(event);
        if ((event.target as HTMLElement).closest("a[href]")) {
          track("contact_click", { storeId, productId, source });
        }
      }}
    />
  );
}
