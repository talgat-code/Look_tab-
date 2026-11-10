"use client";

import { useState } from "react";
import { FilterBar, type FilterValue } from "@/components/catalog/FilterBar";
import { SizePicker } from "@/components/catalog/SizePicker";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/Dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { ru } from "@/content/ru";

const t = ru.design;

const demoSizes = [
  { size: "XS", inStock: false },
  { size: "S", inStock: true },
  { size: "M", inStock: true },
  { size: "L", inStock: true },
  { size: "XL", inStock: false },
];

export function ChipsDemo({ styles }: { styles: readonly string[] }) {
  const [selectedStyles, setSelectedStyles] = useState<string[]>(styles.slice(0, 1));
  const [size, setSize] = useState("M");

  return (
    <div className="grid-page gap-y-10">
      <div className="col-span-4 md:col-span-8 lg:col-span-7">
        <p className="mb-3 label-mono text-muted">{t.chips.styles}</p>
        <div className="flex flex-wrap gap-2">
          {styles.map((style) => (
            <Chip
              key={style}
              selected={selectedStyles.includes(style)}
              onClick={() =>
                setSelectedStyles((current) =>
                  current.includes(style)
                    ? current.filter((x) => x !== style)
                    : [...current, style],
                )
              }
            >
              {style}
            </Chip>
          ))}
          <Chip disabled>{t.chips.disabled}</Chip>
        </div>
      </div>

      <div className="col-span-4 md:col-span-8 lg:col-span-5">
        <p className="mb-3 label-mono text-muted">{t.chips.sizePicker}</p>
        <SizePicker sizes={demoSizes} value={size} onValueChange={setSize} />
      </div>
    </div>
  );
}

export function TabsDemo() {
  return (
    <Tabs defaultValue="about" className="max-w-xl">
      <TabsList>
        <TabsTrigger value="about">{t.tabs.about}</TabsTrigger>
        <TabsTrigger value="items">{t.tabs.items}</TabsTrigger>
        <TabsTrigger value="contacts">{t.tabs.contacts}</TabsTrigger>
      </TabsList>
      <TabsContent value="about">{t.tabs.aboutText}</TabsContent>
      <TabsContent value="items">{t.tabs.itemsText}</TabsContent>
      <TabsContent value="contacts">{t.tabs.contactsText}</TabsContent>
    </Tabs>
  );
}

export function DialogDemo() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="secondary">{t.dialog.open}</Button>
      </DialogTrigger>
      <DialogContent title={t.dialog.title} description={t.dialog.description}>
        <div className="flex flex-wrap gap-3">
          <DialogClose asChild>
            <Button>{t.dialog.confirm}</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button variant="ghost">{t.dialog.cancel}</Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function FilterDemo({
  styleOptions,
  sizeOptions,
  resultCount,
}: {
  styleOptions: readonly { slug: string; title: string }[];
  sizeOptions: readonly string[];
  resultCount: number;
}) {
  const [value, setValue] = useState<FilterValue>({ sizes: ["L"], priceMax: 18000 });

  return (
    <FilterBar
      value={value}
      onChange={setValue}
      styleOptions={styleOptions}
      sizeOptions={sizeOptions}
      resultCount={resultCount}
    />
  );
}
