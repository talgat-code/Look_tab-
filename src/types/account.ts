export type AccountRole = "buyer" | "store" | "admin";

/** Профиль вошедшего пользователя (таблица profiles). */
export interface AccountProfile {
  id: string;
  /** Адрес из сессии; в профиле не хранится. */
  email: string | null;
  displayName: string | null;
  /** Публичный адрес аватара или null. */
  avatarUrl: string | null;
  city: string | null;
  mySizes: string[];
  role: AccountRole;
  updatedAt: string;
}

export interface ProfilePatch {
  displayName?: string;
  city?: string | null;
  mySizes?: string[];
  avatarPath?: string | null;
}
