"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { PriceTag } from "@/components/catalog/PriceTag";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Notice } from "@/components/ui/Notice";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";
import { formatShortDate } from "@/lib/format-date";
import type { AdminLead, AdminStore, DashboardProduct } from "@/types";
import { setLeadStatus, setModeration, setStoreStatus } from "./actions";

const t = ru.admin;

interface AdminPanelProps {
  stores: readonly AdminStore[];
  leads: readonly AdminLead[];
  products: readonly DashboardProduct[];
  query: string;
  tab: "stores" | "leads" | "products";
}

/** Админка: одобрение магазинов, заявки, модерация товаров. Права проверяет база. */
export function AdminPanel({ stores, leads, products, query, tab }: AdminPanelProps) {
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  const [storeState, setStores] = useState(stores);
  const [leadState, setLeads] = useState(leads);
  const [productState, setProducts] = useState(products);

  function act(run: () => Promise<{ ok: boolean }>, onOk: () => void) {
    setFailed(false);
    startTransition(async () => {
      const result = await run();
      if (result.ok) onOk();
      else setFailed(true);
    });
  }

  const pendingCount = storeState.filter((s) => s.status === "pending").length;
  const newLeads = leadState.filter((l) => l.status === "new").length;

  return (
    <div className="flex flex-col gap-4">
      {failed && (
        <Notice tone="error" role="alert">
          {t.failed}
        </Notice>
      )}
      <Tabs defaultValue={tab}>
        <TabsList>
          <TabsTrigger value="stores">
            {t.tabs.stores}
            {pendingCount > 0 && ` · ${pendingCount}`}
          </TabsTrigger>
          <TabsTrigger value="leads">
            {t.tabs.leads}
            {newLeads > 0 && ` · ${newLeads}`}
          </TabsTrigger>
          <TabsTrigger value="products">{t.tabs.products}</TabsTrigger>
        </TabsList>

        <TabsContent value="stores" className="pt-4">
          {storeState.length === 0 ? (
            <p className="text-sm text-muted">{t.stores.empty}</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {storeState.map((store) => {
                const set = (status: AdminStore["status"]) =>
                  act(
                    () => setStoreStatus(store.id, status),
                    () =>
                      setStores((list) =>
                        list.map((s) => (s.id === store.id ? { ...s, status } : s)),
                      ),
                  );
                return (
                  <li
                    key={store.id}
                    className="flex flex-col gap-3 rounded-lg bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          tone={
                            store.status === "approved"
                              ? "brand"
                              : store.status === "blocked"
                                ? "sale"
                                : "outline"
                          }
                        >
                          {t.stores.status[store.status]}
                        </Badge>
                        <span className="text-xs text-muted figures">
                          {formatShortDate(store.createdAt)} ·{" "}
                          {t.stores.products(store.productCount)}
                        </span>
                      </div>
                      <p className="mt-1 truncate font-medium">{store.name}</p>
                      <p className="truncate text-sm text-muted">
                        {store.address || store.city} · {store.phone}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      {store.status !== "approved" && (
                        <Button size="sm" disabled={pending} onClick={() => set("approved")}>
                          {t.stores.approve}
                        </Button>
                      )}
                      {store.status !== "blocked" ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={pending}
                          onClick={() => set("blocked")}
                        >
                          {t.stores.block}
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={pending}
                          onClick={() => set("pending")}
                        >
                          {t.stores.unblock}
                        </Button>
                      )}
                      {store.status === "approved" && (
                        <Link
                          href={routes.store(store.slug)}
                          className="inline-flex h-11 items-center px-2 text-sm font-medium underline underline-offset-4"
                        >
                          {t.stores.open}
                        </Link>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="leads" className="pt-4">
          {leadState.length === 0 ? (
            <p className="text-sm text-muted">{t.leads.empty}</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {leadState.map((lead) => {
                const set = (status: AdminLead["status"]) =>
                  act(
                    () => setLeadStatus(lead.id, status),
                    () =>
                      setLeads((list) =>
                        list.map((l) => (l.id === lead.id ? { ...l, status } : l)),
                      ),
                  );
                return (
                  <li key={lead.id} className="rounded-lg bg-surface p-4 shadow-card">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={lead.status === "new" ? "brand" : "outline"}>
                        {t.leads.status[lead.status]}
                      </Badge>
                      <span className="text-xs text-muted">
                        {lead.registered ? t.leads.registered : t.leads.fromForm} ·{" "}
                        {formatShortDate(lead.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 font-medium">
                      {lead.storeName} · {lead.city}
                    </p>
                    <p className="text-sm text-muted">
                      {lead.contactName} ·{" "}
                      <a href={`tel:${lead.phone}`} className="underline underline-offset-2">
                        {lead.phone}
                      </a>
                      {lead.instagram && ` · @${lead.instagram}`}
                    </p>
                    {lead.message && <p className="mt-2 text-sm">{lead.message}</p>}
                    {lead.status === "new" && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button size="sm" disabled={pending} onClick={() => set("approved")}>
                          {t.leads.approve}
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={pending}
                          onClick={() => set("rejected")}
                        >
                          {t.leads.reject}
                        </Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="products" className="flex flex-col gap-4 pt-4">
          <form method="get" action={routes.admin} className="flex items-end gap-2">
            <input type="hidden" name="tab" value="products" />
            <Input
              label={t.products.search}
              name="q"
              type="search"
              defaultValue={query}
              wrapperClassName="flex-1"
            />
            <Button type="submit" variant="secondary">
              {t.products.submit}
            </Button>
          </form>
          {productState.length === 0 ? (
            <p className="text-sm text-muted">{t.products.empty}</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {productState.map((product) => {
                const blocked = product.moderation === "blocked";
                return (
                  <li
                    key={product.id}
                    className="flex flex-col gap-3 rounded-lg bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      {blocked && <Badge tone="sale">{t.products.blocked}</Badge>}
                      <p className="mt-1 truncate font-medium">
                        <Link
                          href={routes.product(product.slug)}
                          className="hover:text-brand hover:underline"
                        >
                          {product.title}
                        </Link>
                      </p>
                      <p className="truncate text-sm text-muted">{product.store.name}</p>
                      <PriceTag price={product.price} oldPrice={product.oldPrice} size="sm" />
                    </div>
                    <Button
                      size="sm"
                      variant={blocked ? "primary" : "secondary"}
                      disabled={pending}
                      onClick={() =>
                        act(
                          () => setModeration(product.id, blocked ? "ok" : "blocked"),
                          () =>
                            setProducts((list) =>
                              list.map((p) =>
                                p.id === product.id
                                  ? { ...p, moderation: blocked ? "ok" : "blocked" }
                                  : p,
                              ),
                            ),
                        )
                      }
                    >
                      {blocked ? t.products.unblock : t.products.block}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
