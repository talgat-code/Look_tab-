"use client";

import { useState } from "react";
import {
  FilterPanel,
  type FilterValue,
  type PriceRangeChoice,
} from "@/components/catalog/FilterPanel";
import { SizePicker } from "@/components/catalog/SizePicker";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/Accordion";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Chip } from "@/components/ui/Chip";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/Dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { Textarea } from "@/components/ui/Textarea";
import { cities } from "@/config/site";
import { ru } from "@/content/ru";
import type { CatalogFacets } from "@/types";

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
        <p className="mb-3 eyebrow text-muted">{t.chips.styles}</p>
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
        <p className="mb-3 eyebrow text-muted">{t.chips.sizePicker}</p>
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
  facets,
  priceRanges,
}: {
  facets: CatalogFacets;
  priceRanges: readonly PriceRangeChoice[];
}) {
  const [value, setValue] = useState<FilterValue>({ sizes: ["L"], priceMax: 18000 });

  return (
    <div className="max-w-sm border border-line p-4">
      <FilterPanel
        idPrefix="design"
        value={value}
        onChange={setValue}
        facets={facets}
        priceRanges={priceRanges}
        cities={cities}
        defaultCity="almaty"
      />
    </div>
  );
}

export function CheckboxDemo() {
  const [checked, setChecked] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <Checkbox
        label={t.forms2.checkbox}
        checked={checked}
        onChange={(event) => setChecked(event.target.checked)}
      />
      <Checkbox label={t.forms2.checkbox} error={t.forms2.checkboxError} />
      <Checkbox label={t.forms2.checkbox} disabled />
      <Textarea label={t.forms2.textareaLabel} hint={t.forms2.textareaHint} />
    </div>
  );
}

export function AccordionDemo() {
  return (
    <Accordion type="single" collapsible defaultValue="a" className="max-w-xl border-t border-ink">
      <AccordionItem value="a">
        <AccordionTrigger>{t.accordion.q1}</AccordionTrigger>
        <AccordionContent>{t.accordion.a1}</AccordionContent>
      </AccordionItem>
      <AccordionItem value="b">
        <AccordionTrigger>{t.accordion.q2}</AccordionTrigger>
        <AccordionContent>{t.accordion.a2}</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
