import "server-only";
import { getSession } from "../account/session";

/** id вошедшего пользователя или null. */
export async function currentUserId(): Promise<string | null> {
  return (await getSession())?.userId ?? null;
}
