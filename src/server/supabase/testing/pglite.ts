import { buildSeedSql } from "../seed";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";

/**
 * Настоящий PostgreSQL в памяти (PGlite) с минимальной имитацией окружения Supabase:
 * роли anon / authenticated / service_role, auth.users и auth.uid(), storage.buckets/objects.
 * На нём применяются те же миграции из supabase/migrations: так RLS и функции каталога
 * проверяются без Docker и без облачного проекта.
 */

const ROOT = process.cwd();
const MIGRATIONS = path.join(ROOT, "supabase", "migrations");

const BOOTSTRAP = `
create role anon nologin noinherit;
create role authenticated nologin noinherit;
create role service_role nologin noinherit bypassrls;

create schema extensions;
grant usage on schema extensions to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;

create schema auth;
grant usage on schema auth to anon, authenticated, service_role;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant execute on function auth.uid() to anon, authenticated, service_role;

create schema storage;
grant usage on schema storage to anon, authenticated, service_role;
create table storage.buckets (
  id text primary key, name text, public boolean,
  file_size_limit bigint, allowed_mime_types text[]
);
create table storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text references storage.buckets (id), name text, owner uuid
);
alter table storage.objects enable row level security;
grant select, insert, update, delete on storage.objects to authenticated, service_role;
create function storage.foldername(name text) returns text[] language sql immutable as $$
  select (string_to_array(name, '/'))[1:greatest(cardinality(string_to_array(name, '/')) - 1, 0)]
$$;
grant execute on function storage.foldername(text) to anon, authenticated, service_role;
`;

export type Role = "anon" | "authenticated" | "service_role";

export interface TestDb {
  db: PGlite;
  /** Выполняет запрос от имени роли (и пользователя) в отдельной транзакции, затем откатывает. */
  as<T = Record<string, unknown>>(
    role: Role,
    userId: string | null,
    sql: string,
    params?: unknown[],
  ): Promise<T[]>;
  /** То же, но изменения сохраняются. */
  asCommit<T = Record<string, unknown>>(
    role: Role,
    userId: string | null,
    sql: string,
    params?: unknown[],
  ): Promise<T[]>;
  /** Создаёт пользователя auth.users (профиль создаст триггер). */
  createUser(id: string, email?: string): Promise<void>;
}

export function migrationFiles(): string[] {
  return readdirSync(MIGRATIONS)
    .filter((file) => file.endsWith(".sql"))
    .sort();
}

export async function createTestDb({ seed = true }: { seed?: boolean } = {}): Promise<TestDb> {
  const db = new PGlite({ extensions: { pg_trgm } });
  await db.exec(BOOTSTRAP);
  for (const file of migrationFiles()) {
    await db.exec(readFileSync(path.join(MIGRATIONS, file), "utf8"));
  }
  // Тестовая база наполняется вымышленным набором (vitest.setup.ts), а не настоящим каталогом.
  if (seed) await db.exec(buildSeedSql());

  async function run<T>(
    commit: boolean,
    role: Role,
    userId: string | null,
    sql: string,
    params: unknown[] = [],
  ): Promise<T[]> {
    return db.transaction(async (tx) => {
      await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userId ?? ""]);
      await tx.exec(`set local role ${role}`);
      const result = await tx.query<T>(sql, params);
      if (!commit) await tx.rollback();
      return result.rows;
    });
  }

  return {
    db,
    as: (role, userId, sql, params) => run(false, role, userId, sql, params),
    asCommit: (role, userId, sql, params) => run(true, role, userId, sql, params),
    async createUser(id, email = `${id.slice(0, 8)}@example.test`) {
      await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, email]);
    },
  };
}
