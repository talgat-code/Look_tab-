import type { Metadata } from "next";
import { Heart, LayoutDashboard, LogIn, LogOut, ShieldCheck } from "lucide-react";
import { ProductRail } from "@/components/catalog/ProductRail";
import { Container } from "@/components/layout/Container";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { routes } from "@/config/navigation";
import { cities } from "@/config/site";
import { ru } from "@/content/ru";
import { AvatarEditor } from "@/features/account/AvatarEditor";
import { ProfileForm } from "@/features/account/ProfileForm";
import { signOut } from "@/features/auth/actions";
import { FavoriteButton } from "@/features/favorites/FavoriteButton";
import { getCurrentProfile, getSession } from "@/server/account/session";
import { productRepository } from "@/server/repositories";
import { isSupabaseConfigured } from "@/server/supabase/env";
import type { AccountProfile, ProductWithStore } from "@/types";

const t = ru.profilePage;

export const metadata: Metadata = {
  title: t.meta.title,
  description: t.meta.description,
  robots: { index: false, follow: false },
};

export default async function ProfilePage() {
  const profile = await getCurrentProfile();
  return (
    <Container className="flex max-w-3xl flex-col gap-4 pt-6 pb-section md:pt-section-sm">
      <h1 className="font-display text-display-lg">{t.title}</h1>
      {profile ? <SignedIn profile={profile} /> : <Guest configured={isSupabaseConfigured()} />}
    </Container>
  );
}

function Guest({ configured }: { configured: boolean }) {
  return (
    <>
      <section aria-labelledby="guest-title" className="rounded-lg bg-surface p-5 shadow-card">
        <h2 id="guest-title" className="text-lg">
          {t.guest.title}
        </h2>
        <p className="mt-2 text-base text-muted">{t.guest.text}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          {configured && (
            <ButtonLink
              href={routes.login(routes.profile)}
              iconStart={<LogIn className="size-5" aria-hidden />}
            >
              {t.guest.login}
            </ButtonLink>
          )}
          <ButtonLink
            href={routes.favorites}
            variant="secondary"
            iconStart={<Heart className="size-5" aria-hidden />}
          >
            {t.guest.favorites}
          </ButtonLink>
        </div>
        {!configured && <p className="mt-3 text-sm text-muted">{t.guest.loginUnavailable}</p>}
      </section>
      <StoreInvite register={configured} />
    </>
  );
}

function StoreInvite({ register }: { register: boolean }) {
  return (
    <section aria-labelledby="store-title" className="rounded-lg bg-night p-5 text-on-brand">
      <p className="eyebrow text-night-muted">{t.store.eyebrow}</p>
      <h2 id="store-title" className="mt-2 text-xl text-balance">
        {t.store.title}
      </h2>
      <p className="mt-2 text-base text-night-muted">{t.store.text}</p>
      <ButtonLink href={register ? routes.dashboard : routes.forStores} className="mt-4">
        {register ? t.store.register : t.store.apply}
      </ButtonLink>
    </section>
  );
}

async function recentProducts(): Promise<ProductWithStore[]> {
  const session = await getSession();
  if (!session) return [];
  try {
    const ids = await session.api.recentViews(10);
    const found = await productRepository.listByIds(ids, { includeUnavailable: true });
    const byId = new Map(found.map((p) => [p.id, p]));
    return ids.flatMap((id) => {
      const product = byId.get(id);
      return product && product.status !== "hidden" ? [product] : [];
    });
  } catch {
    return [];
  }
}

async function SignedIn({ profile }: { profile: AccountProfile }) {
  const recent = await recentProducts();
  const name = profile.displayName ?? "";
  const isStore = profile.role === "store" || profile.role === "admin";

  return (
    <>
      <section
        aria-labelledby="me-title"
        className="flex flex-col gap-4 rounded-lg bg-surface p-5 shadow-card sm:flex-row sm:items-center sm:justify-between"
      >
        <AvatarEditor url={profile.avatarUrl} name={name} />
        <div className="min-w-0 sm:text-right">
          <h2 id="me-title" className="truncate text-lg">
            {name || t.card.noName}
          </h2>
          {profile.email && <p className="truncate text-sm text-muted">{profile.email}</p>}
          <Badge className="mt-2">{t.card.roles[profile.role]}</Badge>
        </div>
      </section>

      <section aria-labelledby="settings-title" className="rounded-lg bg-surface p-5 shadow-card">
        <h2 id="settings-title" className="mb-4 text-lg">
          {t.form.title}
        </h2>
        <ProfileForm
          displayName={name}
          city={profile.city}
          mySizes={profile.mySizes}
          cities={cities}
        />
      </section>

      <section aria-labelledby="recent-title" className="rounded-lg bg-surface p-5 shadow-card">
        <h2 id="recent-title" className="mb-4 text-lg">
          {t.recent.title}
        </h2>
        {recent.length > 0 ? (
          <ProductRail
            products={recent}
            labelledBy="recent-title"
            getHref={(p) => routes.product(p.slug)}
            renderAction={(p) => <FavoriteButton productId={p.id} title={p.title} />}
            className="lg:grid-cols-4"
          />
        ) : (
          <p className="text-sm text-muted">{t.recent.empty}</p>
        )}
      </section>

      <section aria-labelledby="account-title" className="rounded-lg bg-surface p-5 shadow-card">
        <h2 id="account-title" className="mb-4 text-lg">
          {t.account.title}
        </h2>
        <div className="flex flex-wrap gap-3">
          <ButtonLink
            href={routes.favorites}
            variant="secondary"
            iconStart={<Heart className="size-5" aria-hidden />}
          >
            {t.account.favorites}
          </ButtonLink>
          {isStore && (
            <ButtonLink
              href={routes.dashboard}
              variant="secondary"
              iconStart={<LayoutDashboard className="size-5" aria-hidden />}
            >
              {t.account.dashboard}
            </ButtonLink>
          )}
          {profile.role === "admin" && (
            <ButtonLink
              href={routes.admin}
              variant="secondary"
              iconStart={<ShieldCheck className="size-5" aria-hidden />}
            >
              {t.account.admin}
            </ButtonLink>
          )}
          <form action={signOut}>
            <Button
              type="submit"
              variant="ghost"
              iconStart={<LogOut className="size-5" aria-hidden />}
            >
              {ru.auth.signOut}
            </Button>
          </form>
        </div>
      </section>

      {profile.role === "buyer" && <StoreInvite register />}
    </>
  );
}
