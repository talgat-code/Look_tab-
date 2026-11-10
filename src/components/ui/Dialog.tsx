"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;
export const DialogTitle = DialogPrimitive.Title;
export const DialogDescription = DialogPrimitive.Description;
export const DialogPortal = DialogPrimitive.Portal;

/** Затемнение без размытия. */
export function DialogOverlay({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      className={cn("fixed inset-0 z-50 animate-fade-in bg-ink/60", className)}
      {...props}
    />
  );
}

export function DialogCloseButton({ className }: { className?: string }) {
  return (
    <DialogPrimitive.Close
      aria-label={ru.common.close}
      className={cn(
        "inline-flex size-11 items-center justify-center rounded-sm text-ink transition-colors hover:bg-paper-deep",
        className,
      )}
    >
      <X className="size-5" aria-hidden />
    </DialogPrimitive.Close>
  );
}

interface DialogContentProps {
  title: string;
  description?: string;
  children?: ReactNode;
  className?: string;
}

/**
 * Модальное окно: на телефоне прижато к низу экрана, на десктопе по центру.
 * Заголовок обязателен: Radix требует его для скринридеров, фокус удерживается внутри.
 */
export function DialogContent({ title, description, children, className }: DialogContentProps) {
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 max-h-[90dvh] animate-sheet-in overflow-y-auto border-t border-ink bg-paper p-6",
          "md:inset-x-auto md:top-1/2 md:bottom-auto md:left-1/2 md:w-[min(32rem,calc(100vw-2rem))] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-sm md:border",
          className,
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <DialogPrimitive.Title className="font-display text-xl leading-tight tracking-[-0.03em]">
            {title}
          </DialogPrimitive.Title>
          <DialogCloseButton className="-mt-2 -mr-3 shrink-0" />
        </div>
        {description ? (
          <DialogPrimitive.Description className="mb-6 text-base text-muted">
            {description}
          </DialogPrimitive.Description>
        ) : (
          <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
        )}
        {children}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}
