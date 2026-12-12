import type { RpcClient } from "@/server/repositories/sql/rpc";
import type { TestDb } from "./pglite";

/**
 * RpcClient поверх PGlite: вызывает те же функции, что Supabase через /rpc,
 * от имени роли anon (как публичный клиент приложения).
 */
export function pgliteRpc(
  t: TestDb,
  role: "anon" | "authenticated" = "anon",
  userId: string | null = null,
): RpcClient {
  return {
    async call<T>(fn: string, args: Record<string, unknown> = {}) {
      const entries = Object.entries(args);
      const params = entries.map(([, value]) =>
        Array.isArray(value) && value.every((v) => typeof v === "string") && fn === "products_json"
          ? value
          : value !== null && typeof value === "object"
            ? JSON.stringify(value)
            : value,
      );
      const placeholders = entries.map(([name, value], i) => {
        const cast =
          fn === "products_json" && name === "ids"
            ? "::uuid[]"
            : value !== null && typeof value === "object"
              ? "::jsonb"
              : "";
        return `${name} => $${i + 1}${cast}`;
      });
      const rows = await t.as<{ r: T }>(
        role,
        userId,
        `select public.${fn}(${placeholders.join(", ")}) as r`,
        params,
      );
      return rows[0]!.r;
    },
  };
}
