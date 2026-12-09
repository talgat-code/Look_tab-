"use client";

import { ru } from "@/content/ru";
import { cn } from "@/lib/cn";
import { Dialog, DialogContent, DialogTrigger } from "../ui/Dialog";

const t = ru.productPage.sizeChart;

/** Ссылка «Таблица размеров» и диалог с обхватами для буквенных размеров. */
export function SizeChart({ highlight, className }: { highlight?: string; className?: string }) {
  return (
    <Dialog>
      <DialogTrigger
        className={cn(
          "inline-flex min-h-11 items-center text-sm font-semibold text-brand underline underline-offset-4 hover:text-brand-deep",
          className,
        )}
      >
        {t.open}
      </DialogTrigger>
      <DialogContent title={t.title} description={t.description}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm figures">
            <thead>
              <tr className="border-b border-line text-left text-muted">
                {t.headers.map((header) => (
                  <th key={header} scope="col" className="py-2 pr-3 font-medium">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {t.rows.map(([size, ...cells]) => (
                <tr
                  key={size}
                  className={cn(
                    "border-b border-line last:border-b-0",
                    size === highlight && "bg-brand-soft font-semibold text-brand",
                  )}
                >
                  <th scope="row" className="py-2.5 pr-3 pl-1 text-left font-semibold">
                    {size}
                  </th>
                  {cells.map((cell, index) => (
                    <td key={index} className="py-2.5 pr-3">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DialogContent>
    </Dialog>
  );
}
