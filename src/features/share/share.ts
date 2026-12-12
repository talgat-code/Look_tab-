"use client";

export type ShareOutcome = "shared" | "copied" | "cancelled" | "failed";

/** Системное меню «Поделиться» (Web Share API), без него — копирование ссылки. */
export async function shareOrCopy({
  title,
  url,
}: {
  title: string;
  url: string;
}): Promise<ShareOutcome> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ title, url });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "failed";
  }
}
