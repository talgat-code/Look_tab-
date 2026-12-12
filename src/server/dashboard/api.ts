import type {
  AdminLead,
  AdminStore,
  DashboardProduct,
  DashboardStore,
  Moderation,
  ProductInput,
  ProductStatus,
  StoreStats,
  StoreStatus,
} from "@/types";
import {
  mapProduct,
  mapStore,
  passThroughUrls,
  type ImageUrlResolver,
  type ProductRow,
  type StoreRow,
} from "../repositories/sql/mappers";
import type { RpcClient } from "../repositories/sql/rpc";

type DashboardProductRow = ProductRow & {
  moderation: Moderation;
  imageItems: { id: string; path: string | null; alt: string; position: number }[];
};
type DashboardStoreRow = StoreRow & {
  status: StoreStatus;
  memberRole: "owner" | "editor";
  productCount: number;
};
type AdminStoreRow = StoreRow & { status: StoreStatus; productCount: number; createdAt: string };

export interface RegisterStoreInput {
  name: string;
  city: string;
  address: string;
  phone: string;
  instagram: string | null;
  contactName: string;
  message: string;
}

export interface StoreSettingsInput {
  name?: string;
  address?: string;
  phone?: string;
  whatsapp?: string;
  instagram?: string | null;
  workingHours?: string;
  description?: string;
  logoPath?: string | null;
}

/**
 * Кабинет магазина и админка через функции Postgres (миграция dashboard.sql).
 * Клиент несёт сессию пользователя: что можно менять, решают RLS и проверки в функциях.
 */
export function createDashboardApi(rpc: RpcClient, toUrl: ImageUrlResolver = passThroughUrls) {
  const product = (row: DashboardProductRow): DashboardProduct => ({
    ...mapProduct(row, toUrl),
    moderation: row.moderation,
    imageItems: row.imageItems.map((i) => ({
      id: i.id,
      path: i.path,
      alt: i.alt,
      url: i.path ? (i.path.startsWith("/") ? i.path : toUrl(i.path, "product-images")) : null,
    })),
  });
  const store = (row: DashboardStoreRow): DashboardStore => ({
    ...mapStore(row, toUrl),
    status: row.status,
    memberRole: row.memberRole,
    productCount: row.productCount,
  });

  return {
    async registerStore(input: RegisterStoreInput) {
      return mapStore(await rpc.call<StoreRow>("register_store", { p: input }), toUrl);
    },
    async myStores(): Promise<DashboardStore[]> {
      return ((await rpc.call<DashboardStoreRow[] | null>("my_stores")) ?? []).map(store);
    },
    async updateStore(storeId: string, input: StoreSettingsInput) {
      return mapStore(
        await rpc.call<StoreRow>("update_store", { p_store: storeId, p: input }),
        toUrl,
      );
    },
    async products(storeId: string): Promise<DashboardProduct[]> {
      const rows = await rpc.call<DashboardProductRow[] | null>("dashboard_products", {
        p_store: storeId,
      });
      return (rows ?? []).map(product);
    },
    async product(productId: string): Promise<DashboardProduct | null> {
      const row = await rpc.call<DashboardProductRow | null>("dashboard_product", {
        p_product: productId,
      });
      return row ? product(row) : null;
    },
    async saveProduct(storeId: string, productId: string | null, input: ProductInput) {
      return product(
        await rpc.call<DashboardProductRow>("save_product", {
          p_store: storeId,
          p_product: productId,
          p: input,
        }),
      );
    },
    async setVariantStock(productId: string, size: string, color: string, inStock: boolean) {
      return product(
        await rpc.call<DashboardProductRow>("set_variant_stock", {
          p_product: productId,
          p_size: size,
          p_color: color,
          p_in_stock: inStock,
        }),
      );
    },
    async setStatus(productId: string, status: ProductStatus) {
      return product(
        await rpc.call<DashboardProductRow>("set_product_status", {
          p_product: productId,
          p_status: status,
        }),
      );
    },
    async confirmStock(storeId: string): Promise<number> {
      return rpc.call<number>("confirm_stock", { p_store: storeId });
    },
    async deleteProduct(productId: string): Promise<string[]> {
      return (await rpc.call<string[] | null>("delete_product", { p_product: productId })) ?? [];
    },
    async addImage(productId: string, path: string, alt: string) {
      return product(
        await rpc.call<DashboardProductRow>("add_product_image", {
          p_product: productId,
          p_path: path,
          p_alt: alt,
        }),
      );
    },
    async removeImage(imageId: string): Promise<string | null> {
      return rpc.call<string | null>("remove_product_image", { p_image: imageId });
    },
    async reorderImages(productId: string, ids: readonly string[]) {
      return product(
        await rpc.call<DashboardProductRow>("reorder_product_images", {
          p_product: productId,
          p_ids: ids,
        }),
      );
    },
    async stats(storeId: string, days = 30): Promise<StoreStats> {
      const [summary, daily] = await Promise.all([
        rpc.call<Omit<StoreStats, "daily">>("store_stats", { p_store: storeId, p_days: days }),
        rpc.call<StoreStats["daily"]>("store_stats_daily", { p_store: storeId, p_days: 14 }),
      ]);
      return { ...summary, daily };
    },

    // Админка: функции сами проверяют роль admin.
    async adminOverview(): Promise<{ leads: AdminLead[]; stores: AdminStore[] }> {
      const data = await rpc.call<{ leads: AdminLead[]; stores: AdminStoreRow[] }>(
        "admin_overview",
      );
      return {
        leads: data.leads,
        stores: data.stores.map((s) => ({
          ...mapStore(s, toUrl),
          status: s.status,
          productCount: s.productCount,
          createdAt: s.createdAt,
        })),
      };
    },
    async adminSetStoreStatus(storeId: string, status: StoreStatus) {
      await rpc.call("admin_set_store_status", { p_store: storeId, p_status: status });
    },
    async adminSetLeadStatus(leadId: string, status: AdminLead["status"]) {
      await rpc.call("admin_set_lead_status", { p_lead: leadId, p_status: status });
    },
    async adminProducts(q = "", limit = 50): Promise<DashboardProduct[]> {
      const rows = await rpc.call<DashboardProductRow[] | null>("admin_products", {
        p_q: q || null,
        p_limit: limit,
      });
      return (rows ?? []).map(product);
    },
    async adminSetModeration(productId: string, moderation: Moderation) {
      await rpc.call("admin_set_moderation", { p_product: productId, p_moderation: moderation });
    },
  };
}

export type DashboardApi = ReturnType<typeof createDashboardApi>;
