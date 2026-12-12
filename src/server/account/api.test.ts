import { beforeAll, describe, expect, it } from "vitest";
import { mockUuid } from "../supabase/seed";
import { pgliteRpc } from "../supabase/testing/pglite-rpc";
import { createTestDb, type TestDb } from "../supabase/testing/pglite";
import { createAccountApi } from "./api";

/** Функции аккаунта на настоящем Postgres: каждый видит и меняет только своё. */
const ANNA = "00000000-0000-4000-8000-0000000000a1";
const BEKA = "00000000-0000-4000-8000-0000000000b2";
const P1 = mockUuid("p-001");
const P2 = mockUuid("p-002");
const P3 = mockUuid("p-003");

let t: TestDb;

beforeAll(async () => {
  t = await createTestDb();
  await t.createUser(ANNA);
  await t.createUser(BEKA);
});

const rpcFor = (userId: string) => pgliteRpc(t, "authenticated", userId);
const committed = (userId: string) => pgliteRpc(t, "authenticated", userId, { commit: true });

describe("аккаунт: профиль", () => {
  it("профиль создаётся при регистрации и читается только свой", async () => {
    const anna = await createAccountApi(rpcFor(ANNA), { email: "anna@example.test" }).profile();
    expect(anna).toMatchObject({
      id: ANNA,
      email: "anna@example.test",
      role: "buyer",
      mySizes: [],
    });
  });

  it("частичное обновление: имя, город, размеры", async () => {
    const api = createAccountApi(committed(ANNA), { avatarUrl: (p) => `https://cdn/${p}` });
    const updated = await api.updateProfile({
      displayName: "  Анна ",
      city: "almaty",
      mySizes: ["M", "40"],
    });
    expect(updated).toMatchObject({ displayName: "Анна", city: "almaty", mySizes: ["M", "40"] });
    const again = await api.updateProfile({ mySizes: [] });
    expect(again).toMatchObject({ displayName: "Анна", city: "almaty", mySizes: [] });
  });

  it("аватар только из своей папки", async () => {
    const api = createAccountApi(committed(ANNA), { avatarUrl: (p) => `https://cdn/${p}` });
    const ok = await api.updateProfile({ avatarPath: `${ANNA}/avatar.webp` });
    expect(ok?.avatarUrl).toBe(`https://cdn/${ANNA}/avatar.webp`);
    await expect(api.updateProfile({ avatarPath: `${BEKA}/avatar.webp` })).rejects.toThrow(
      /forbidden/,
    );
  });

  it("роль через update_my_profile не меняется", async () => {
    const api = createAccountApi(committed(BEKA));
    await api.updateProfile({ role: "admin" } as never);
    expect((await api.profile())?.role).toBe("buyer");
  });

  it("гостю функции недоступны", async () => {
    await expect(t.as("anon", null, "select public.my_profile()")).rejects.toThrow(
      /permission denied/,
    );
  });
});

describe("аккаунт: избранное", () => {
  it("слияние: свежие сверху, повторы и чужие id отброшены", async () => {
    const api = createAccountApi(committed(ANNA));
    expect(await api.syncFavorites([P1, "p-legacy"], [])).toEqual([P1]);
    expect(await api.syncFavorites([P2, P3, P1], [])).toEqual([P2, P3, P1]);
    expect(await api.syncFavorites([], [P3])).toEqual([P2, P1]);
  });

  it("у каждого своё избранное", async () => {
    expect(await createAccountApi(committed(BEKA)).favorites()).toEqual([]);
  });
});

describe("аккаунт: недавно смотрели", () => {
  it("по событиям card_view, без повторов, свежие сверху", async () => {
    await t.db.exec(`
      insert into public.events (type, product_id, user_id, created_at) values
        ('card_view', '${P1}', '${ANNA}', now() - interval '3 hours'),
        ('card_view', '${P2}', '${ANNA}', now() - interval '2 hours'),
        ('card_view', '${P1}', '${ANNA}', now() - interval '1 hour'),
        ('contact_click', '${P3}', '${ANNA}', now()),
        ('card_view', '${P3}', '${BEKA}', now());
    `);
    expect(await createAccountApi(rpcFor(ANNA)).recentViews()).toEqual([P1, P2]);
    expect(await createAccountApi(rpcFor(BEKA)).recentViews(1)).toEqual([P3]);
  });
});
