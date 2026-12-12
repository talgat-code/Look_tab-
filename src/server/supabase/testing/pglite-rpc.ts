import type { RpcClient } from "@/server/repositories/sql/rpc";
import type { TestDb } from "./pglite";

/** Параметры-массивы UUID (остальные объекты и массивы передаются как jsonb). */
const UUID_ARRAYS = new Set(["ids", "p_add", "p_remove", "p_ids"]);

/**
 * RpcClient поверх PGlite: вызывает те же функции, что Supabase через /rpc,
 * от имени роли anon (как публичный клиент приложения) или вошедшего пользователя.
 * commit: сохранить изменения (по умолчанию транзакция откатывается).
 */
export function pgliteRpc(
  t: TestDb,
  role: "anon" | "authenticated" = "anon",
  userId: string | null = null,
  { commit = false }: { commit?: boolean } = {},
): RpcClient {
  return {
    async call<T>(fn: string, args: Record<string, unknown> = {}) {
      const entries = Object.entries(args);
      const params = entries.map(([name, value]) =>
        UUID_ARRAYS.has(name)
          ? value
          : value !== null && typeof value === "object"
            ? JSON.stringify(value)
            : value,
      );
      const placeholders = entries.map(([name, value], i) => {
        const cast = UUID_ARRAYS.has(name)
          ? "::uuid[]"
          : value !== null && typeof value === "object"
            ? "::jsonb"
            : "";
        return `${name} => $${i + 1}${cast}`;
      });
      const rows = await (commit ? t.asCommit : t.as)<{ r: T }>(
        role,
        userId,
        `select public.${fn}(${placeholders.join(", ")}) as r`,
        params,
      );
      return rows[0]!.r;
    },
  };
}
