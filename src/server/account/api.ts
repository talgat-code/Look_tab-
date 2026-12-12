import type { AccountProfile, AccountRole, ProfilePatch } from "@/types";
import { isUuid, type RpcClient } from "../repositories/sql/rpc";

interface ProfileRow {
  id: string;
  displayName: string | null;
  avatarPath: string | null;
  city: string | null;
  mySizes: string[] | null;
  role: AccountRole;
  updatedAt: string;
}

export interface AccountApi {
  profile(): Promise<AccountProfile | null>;
  updateProfile(patch: ProfilePatch): Promise<AccountProfile | null>;
  favorites(): Promise<string[]>;
  syncFavorites(add: readonly string[], remove: readonly string[]): Promise<string[]>;
  recentViews(limit?: number): Promise<string[]>;
}

interface Options {
  email?: string | null;
  /** Путь в бакете avatars → публичный адрес. */
  avatarUrl?: (path: string) => string;
}

/**
 * Данные вошедшего пользователя через функции Postgres (миграция account.sql).
 * Клиент должен нести сессию пользователя: права проверяет RLS по auth.uid().
 */
export function createAccountApi(
  rpc: RpcClient,
  { email = null, avatarUrl = (p) => p }: Options = {},
): AccountApi {
  const map = (row: ProfileRow | null): AccountProfile | null =>
    row
      ? {
          id: row.id,
          email,
          displayName: row.displayName,
          avatarUrl: row.avatarPath ? avatarUrl(row.avatarPath) : null,
          city: row.city,
          mySizes: row.mySizes ?? [],
          role: row.role,
          updatedAt: row.updatedAt,
        }
      : null;

  const uuids = (ids: readonly string[]) => [...new Set(ids.filter(isUuid))];

  return {
    async profile() {
      return map(await rpc.call<ProfileRow | null>("my_profile"));
    },
    async updateProfile(patch) {
      return map(await rpc.call<ProfileRow | null>("update_my_profile", { p_patch: patch }));
    },
    async favorites() {
      return (await rpc.call<string[] | null>("my_favorites")) ?? [];
    },
    async syncFavorites(add, remove) {
      return (
        (await rpc.call<string[] | null>("sync_favorites", {
          p_add: uuids(add),
          p_remove: uuids(remove),
        })) ?? []
      );
    },
    async recentViews(limit = 12) {
      return (await rpc.call<string[] | null>("my_recent_views", { p_limit: limit })) ?? [];
    },
  };
}
