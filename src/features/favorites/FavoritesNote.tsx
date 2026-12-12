"use client";

import Link from "next/link";
import { routes } from "@/config/navigation";
import { ru } from "@/content/ru";
import { useAccount } from "@/features/account/account-store";

const t = ru.favorites;

/** Где хранится список: в браузере (гость) или в аккаунте. */
export function FavoritesNote({ loginEnabled }: { loginEnabled: boolean }) {
  const account = useAccount();
  if (account.status === "user") return <p className="mt-4 text-sm text-muted">{t.noteSynced}</p>;
  return (
    <p className="mt-4 text-sm text-muted">
      {t.noteGuest}{" "}
      {loginEnabled && (
        <Link
          href={routes.login(routes.favorites)}
          className="font-medium text-brand underline underline-offset-4"
        >
          {t.noteLogin}
        </Link>
      )}
    </p>
  );
}
