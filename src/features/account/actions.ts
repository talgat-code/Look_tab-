"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";
import { getSession } from "@/server/account/session";
import { IMAGE_MIME, sniffImage } from "@/features/media/image-check";
import { profileFormSchema } from "./schema";

const t = ru.profilePage;

export interface ProfileFormState {
  status: "idle" | "saved" | "error";
  errors?: { displayName?: string; form?: string };
  /** Сохранённые размеры: клиент кладёт их в localStorage. */
  mySizes?: string[];
}

export async function saveProfile(
  _prev: ProfileFormState,
  form: FormData,
): Promise<ProfileFormState> {
  const session = await getSession();
  if (!session) return { status: "error", errors: { form: t.form.failed } };

  const parsed = profileFormSchema.safeParse({
    displayName: String(form.get("displayName") ?? ""),
    city: String(form.get("city") ?? ""),
    mySizes: form.getAll("mySizes").map(String),
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return issue?.path[0] === "displayName"
      ? { status: "error", errors: { displayName: issue.message } }
      : { status: "error", errors: { form: t.form.failed } };
  }

  try {
    const profile = await session.api.updateProfile(parsed.data);
    revalidatePath(routes.profile);
    return { status: "saved", mySizes: profile?.mySizes ?? parsed.data.mySizes };
  } catch {
    return { status: "error", errors: { form: t.form.failed } };
  }
}

export type AvatarResult = { ok: true; url: string | null } | { ok: false; error: string };

/** Аватар уже сжат в браузере до 256×256 WebP; сервер проверяет размер и сигнатуру. */
const MAX_AVATAR_BYTES = 300_000;

export async function uploadAvatar(form: FormData): Promise<AvatarResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: t.avatar.failed };

  const file = form.get("avatar");
  if (!(file instanceof File)) return { ok: false, error: t.avatar.wrongType };
  if (file.size > MAX_AVATAR_BYTES) return { ok: false, error: t.avatar.tooBig };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  if (kind !== "webp" && kind !== "jpeg" && kind !== "png") {
    return { ok: false, error: t.avatar.wrongType };
  }

  const before = await session.api.profile().catch(() => null);
  const path = `${session.userId}/${randomUUID()}.${kind === "jpeg" ? "jpg" : kind}`;
  const storage = session.client.storage.from("avatars");
  const { error } = await storage.upload(path, bytes, {
    contentType: IMAGE_MIME[kind],
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) return { ok: false, error: t.avatar.failed };

  try {
    const profile = await session.api.updateProfile({ avatarPath: path });
    await removeOldAvatar(storage, before?.avatarUrl, session.userId);
    revalidatePath(routes.profile);
    return { ok: true, url: profile?.avatarUrl ?? null };
  } catch {
    await storage.remove([path]);
    return { ok: false, error: t.avatar.failed };
  }
}

export async function removeAvatar(): Promise<AvatarResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: t.avatar.failed };
  const before = await session.api.profile().catch(() => null);
  try {
    await session.api.updateProfile({ avatarPath: null });
    await removeOldAvatar(
      session.client.storage.from("avatars"),
      before?.avatarUrl,
      session.userId,
    );
    revalidatePath(routes.profile);
    return { ok: true, url: null };
  } catch {
    return { ok: false, error: t.avatar.failed };
  }
}

/** Старый файл удаляем, только если он в своей папке пользователя. */
async function removeOldAvatar(
  storage: { remove(paths: string[]): Promise<unknown> },
  url: string | null | undefined,
  userId: string,
) {
  const marker = `/avatars/${userId}/`;
  const at = url?.indexOf(marker) ?? -1;
  if (!url || at < 0) return;
  const path = decodeURIComponent(url.slice(at + "/avatars/".length));
  await storage.remove([path]).catch(() => {});
}
