"use client";

import { useEffect } from "react";
import { track } from "./client";

interface TrackViewProps {
  type: "card_view" | "store_view";
  productId?: string;
  storeId?: string;
  source?: string;
}

/** Невидимый остров: отмечает просмотр карточки товара или страницы магазина. */
export function TrackView({ type, productId, storeId, source }: TrackViewProps) {
  useEffect(() => {
    track(type, { productId, storeId, source });
  }, [type, productId, storeId, source]);
  return null;
}
