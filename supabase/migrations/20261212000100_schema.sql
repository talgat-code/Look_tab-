-- LookTab: основная схема.
-- Правила:
--   * RLS включён на КАЖДОЙ таблице; доступ даётся явными GRANT + политиками.
--   * Публично (anon) читаются только справочники, одобренные магазины и видимые товары.
--   * Служебные операции (заявки, события, лимиты, модерация) выполняет сервер секретным
--     ключом (роль service_role обходит RLS) после собственной проверки прав.
--   * Функции SECURITY DEFINER имеют пустой search_path и полные имена объектов.

create extension if not exists pg_trgm with schema extensions;

-- Нижний регистр, ё → е, лишние пробелы убраны (как normalizeText в коде поиска).
create function public.search_normalize(t text) returns text
language sql immutable parallel safe set search_path = ''
as $$
  select btrim(regexp_replace(translate(lower(coalesce(t, '')), 'ё', 'е'), '\s+', ' ', 'g'));
$$;

-- ───────────────────────── Справочники ─────────────────────────

create table public.cities (
  slug text primary key check (slug ~ '^[a-z0-9-]{2,40}$'),
  name text not null check (length(name) between 1 and 60),
  available boolean not null default false,
  sort integer not null default 0
);

create table public.categories (
  slug text primary key check (slug ~ '^[a-z0-9-]{2,40}$'),
  title text not null check (length(title) between 1 and 60),
  size_system text not null check (size_system in ('letter', 'ru', 'jeans', 'shoes')),
  sort integer not null default 0
);

create table public.colors (
  slug text primary key check (slug ~ '^[a-z0-9-]{2,40}$'),
  title text not null check (length(title) between 1 and 40),
  hex text not null check (hex ~ '^#[0-9a-f]{6}$'),
  sort integer not null default 0
);

create table public.styles (
  slug text primary key check (slug ~ '^[a-z0-9-]{2,40}$'),
  title text not null check (length(title) between 1 and 60),
  description text not null default '' check (length(description) <= 500),
  sort integer not null default 0
);

-- ───────────────────────── Люди ─────────────────────────

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (display_name is null or length(display_name) between 1 and 60),
  avatar_path text check (avatar_path is null or length(avatar_path) <= 300),
  city_slug text references public.cities (slug) on delete set null,
  my_sizes text[] not null default '{}' check (cardinality(my_sizes) <= 20),
  role text not null default 'buyer' check (role in ('buyer', 'store', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────────────────────── Магазины ─────────────────────────

create table public.stores (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  name text not null check (length(name) between 1 and 100),
  city_slug text not null references public.cities (slug),
  address text not null default '' check (length(address) <= 200),
  phone text not null default '' check (phone = '' or phone ~ '^\+7\d{10}$'),
  whatsapp text not null default '' check (whatsapp = '' or whatsapp ~ '^7\d{10}$'),
  instagram text check (instagram is null or instagram ~ '^[A-Za-z0-9._]{1,30}$'),
  logo_path text check (logo_path is null or length(logo_path) <= 300),
  working_hours text not null default '' check (length(working_hours) <= 100),
  description text not null default '' check (length(description) <= 1000),
  lat double precision,
  lng double precision,
  status text not null default 'pending' check (status in ('pending', 'approved', 'blocked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.store_members (
  store_id uuid not null references public.stores (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'editor')),
  created_at timestamptz not null default now(),
  primary key (store_id, user_id)
);
create index store_members_user_idx on public.store_members (user_id);

-- ───────────────────────── Товары ─────────────────────────

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,120}$'),
  store_id uuid not null references public.stores (id) on delete cascade,
  title text not null check (length(title) between 1 and 120),
  description text not null default '' check (length(description) <= 2000),
  category_slug text not null references public.categories (slug),
  gender text not null default 'unisex' check (gender in ('women', 'men', 'unisex')),
  price integer not null check (price between 0 and 100000000),
  old_price integer check (old_price is null or old_price > price),
  status text not null default 'active' check (status in ('active', 'sold_out', 'hidden')),
  -- Модерация администратором: blocked скрывает товар ото всех, кроме магазина.
  moderation text not null default 'ok' check (moderation in ('ok', 'blocked')),
  created_at timestamptz not null default now(),
  -- Когда магазин последний раз подтвердил наличие («обновлено сегодня»).
  updated_at timestamptz not null default now(),
  -- Текст для поиска: название, описание, магазин, категория, стили, цвета (триггеры ниже).
  search_text text not null default '',
  search tsvector generated always as (to_tsvector('russian', public.search_normalize(search_text))) stored
);
create index products_store_idx on public.products (store_id);
create index products_category_idx on public.products (category_slug);
create index products_created_idx on public.products (created_at desc);
create index products_price_idx on public.products (price);
create index products_search_idx on public.products using gin (search);
create index products_search_trgm_idx on public.products using gin (search_text extensions.gin_trgm_ops);

create table public.product_styles (
  product_id uuid not null references public.products (id) on delete cascade,
  style_slug text not null references public.styles (slug) on delete cascade,
  primary key (product_id, style_slug)
);
create index product_styles_style_idx on public.product_styles (style_slug);

-- Размер × цвет и наличие (в коде — ProductVariant).
create table public.product_sizes (
  product_id uuid not null references public.products (id) on delete cascade,
  size text not null check (length(size) between 1 and 10),
  color_slug text not null references public.colors (slug),
  in_stock boolean not null default true,
  position integer not null default 0,
  primary key (product_id, size, color_slug)
);
create index product_sizes_stock_idx on public.product_sizes (product_id) where in_stock;

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  -- Путь в бакете product-images: <store_id>/<product_id>/<file>.webp; null — плейсхолдер.
  storage_path text check (storage_path is null or length(storage_path) <= 300),
  alt text not null default '' check (length(alt) <= 200),
  caption text check (caption is null or length(caption) <= 100),
  position integer not null default 0
);
create index product_images_product_idx on public.product_images (product_id, position);

-- ───────────────────────── Покупатель ─────────────────────────

create table public.favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  -- Без внешнего ключа: удалённый товар остаётся в избранном и показывается как «удалён».
  product_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- ───────────────────────── Служебное ─────────────────────────

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  store_name text not null check (length(store_name) between 1 and 100),
  city text not null check (length(city) between 1 and 60),
  contact_name text not null check (length(contact_name) between 1 and 100),
  phone text not null check (phone ~ '^\+7\d{10}$'),
  instagram text check (instagram is null or length(instagram) <= 30),
  message text not null default '' check (length(message) <= 1000),
  -- Кто подал (если вошёл): заявка превращается в магазин этого пользователя.
  user_id uuid references auth.users (id) on delete set null,
  status text not null default 'new' check (status in ('new', 'approved', 'rejected')),
  store_id uuid references public.stores (id) on delete set null,
  created_at timestamptz not null default now()
);
create index leads_status_idx on public.leads (status, created_at desc);

create table public.events (
  id bigint generated always as identity primary key,
  type text not null check (type in ('card_view', 'favorite_add', 'contact_click', 'store_view')),
  product_id uuid,
  store_id uuid,
  user_id uuid,
  source text check (source is null or length(source) <= 60),
  created_at timestamptz not null default now()
);
create index events_store_idx on public.events (store_id, created_at desc);
create index events_user_idx on public.events (user_id, created_at desc) where user_id is not null;

create table public.rate_limits (
  key text primary key check (length(key) <= 200),
  window_start timestamptz not null,
  hits integer not null
);

-- ───────────────────────── Права: вспомогательные функции ─────────────────────────

create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

create function public.is_store_member(target uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.store_members m
    where m.store_id = target and m.user_id = (select auth.uid())
  );
$$;

-- Товар может править участник магазина, если магазин не заблокирован.
create function public.can_edit_store(target uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.store_members m
    join public.stores s on s.id = m.store_id
    where m.store_id = target and m.user_id = (select auth.uid()) and s.status <> 'blocked'
  );
$$;

create function public.can_edit_product(target uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.products p where p.id = target and public.can_edit_store(p.store_id)
  );
$$;

-- ───────────────────────── Триггеры ─────────────────────────

-- Профиль создаётся вместе с пользователем.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
create trigger stores_touch before update on public.stores
  for each row execute function public.touch_updated_at();

-- Текст поиска товара: свои поля + магазин, категория, стили и цвета в наличии.
create function public.build_search_text(
  p_id uuid, p_title text, p_description text, p_store uuid, p_category text
) returns text
language sql stable security definer set search_path = ''
as $$
  select concat_ws(' ',
    p_title, p_description,
    (select s.name from public.stores s where s.id = p_store),
    (select c.title from public.categories c where c.slug = p_category),
    (select string_agg(st.title, ' ') from public.product_styles ps
       join public.styles st on st.slug = ps.style_slug where ps.product_id = p_id),
    (select string_agg(distinct co.title, ' ') from public.product_sizes sz
       join public.colors co on co.slug = sz.color_slug
       where sz.product_id = p_id and sz.in_stock)
  );
$$;

create function public.products_before_write() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  new.search_text := public.build_search_text(
    new.id, new.title, new.description, new.store_id, new.category_slug);
  return new;
end;
$$;

create trigger products_search before insert or update of title, description, category_slug, store_id
  on public.products for each row execute function public.products_before_write();

-- Стили и размеры меняются отдельными строками: пересобираем текст родительского товара.
create function public.refresh_product_search() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  target uuid := case when tg_op = 'DELETE' then old.product_id else new.product_id end;
begin
  update public.products p
     set search_text = public.build_search_text(p.id, p.title, p.description, p.store_id, p.category_slug)
   where p.id = target;
  return null;
end;
$$;

create trigger product_styles_search after insert or update or delete on public.product_styles
  for each row execute function public.refresh_product_search();
create trigger product_sizes_search after insert or update or delete on public.product_sizes
  for each row execute function public.refresh_product_search();

create function public.refresh_store_products_search() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.name is distinct from old.name then
    update public.products p
       set search_text = public.build_search_text(p.id, p.title, p.description, p.store_id, p.category_slug)
     where p.store_id = new.id;
  end if;
  return null;
end;
$$;

create trigger stores_search after update of name on public.stores
  for each row execute function public.refresh_store_products_search();

-- ───────────────────────── RLS ─────────────────────────

alter table public.cities enable row level security;
alter table public.categories enable row level security;
alter table public.colors enable row level security;
alter table public.styles enable row level security;
alter table public.profiles enable row level security;
alter table public.stores enable row level security;
alter table public.store_members enable row level security;
alter table public.products enable row level security;
alter table public.product_styles enable row level security;
alter table public.product_sizes enable row level security;
alter table public.product_images enable row level security;
alter table public.favorites enable row level security;
alter table public.leads enable row level security;
alter table public.events enable row level security;
alter table public.rate_limits enable row level security;

-- Справочники: чтение всем.
grant select on public.cities, public.categories, public.colors, public.styles to anon, authenticated;
create policy "cities: read" on public.cities for select to anon, authenticated using (true);
create policy "categories: read" on public.categories for select to anon, authenticated using (true);
create policy "colors: read" on public.colors for select to anon, authenticated using (true);
create policy "styles: read" on public.styles for select to anon, authenticated using (true);

-- Профиль: только свой. Роль меняет только сервер (колонка не входит в GRANT UPDATE).
grant select on public.profiles to authenticated;
grant update (display_name, avatar_path, city_slug, my_sizes) on public.profiles to authenticated;
create policy "profiles: own read" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy "profiles: own update" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Магазины: одобренные видят все; свои — участники; все — админ.
-- Создание и смена статуса — только сервер (регистрация и модерация).
grant select on public.stores to anon, authenticated;
grant update (name, address, phone, whatsapp, instagram, logo_path, working_hours, description, lat, lng)
  on public.stores to authenticated;
create policy "stores: public read" on public.stores for select to anon, authenticated
  using (status = 'approved' or public.is_store_member(id) or public.is_admin());
create policy "stores: members update" on public.stores for update to authenticated
  using (public.can_edit_store(id)) with check (public.can_edit_store(id));

grant select on public.store_members to authenticated;
create policy "store_members: own read" on public.store_members for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- Товары: публично — активные и проданные товары одобренных магазинов без блокировки модерацией.
grant select on public.products to anon, authenticated;
grant insert (slug, store_id, title, description, category_slug, gender, price, old_price, status, updated_at)
  on public.products to authenticated;
grant update (title, description, category_slug, gender, price, old_price, status, updated_at)
  on public.products to authenticated;
grant delete on public.products to authenticated;

create policy "products: public read" on public.products for select to anon, authenticated
  using (
    (status in ('active', 'sold_out') and moderation = 'ok'
      and exists (select 1 from public.stores s where s.id = store_id and s.status = 'approved'))
    or public.is_store_member(store_id)
    or public.is_admin()
  );
create policy "products: members insert" on public.products for insert to authenticated
  with check (public.can_edit_store(store_id));
create policy "products: members update" on public.products for update to authenticated
  using (public.can_edit_store(store_id)) with check (public.can_edit_store(store_id));
create policy "products: members delete" on public.products for delete to authenticated
  using (public.can_edit_store(store_id));

-- Связанные с товаром таблицы видны, если виден товар (RLS products действует и в подзапросе).
grant select on public.product_styles, public.product_sizes, public.product_images to anon, authenticated;
grant insert, update, delete on public.product_styles, public.product_sizes, public.product_images
  to authenticated;

create policy "product_styles: read" on public.product_styles for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id));
create policy "product_styles: members write" on public.product_styles for all to authenticated
  using (public.can_edit_product(product_id)) with check (public.can_edit_product(product_id));

create policy "product_sizes: read" on public.product_sizes for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id));
create policy "product_sizes: members write" on public.product_sizes for all to authenticated
  using (public.can_edit_product(product_id)) with check (public.can_edit_product(product_id));

create policy "product_images: read" on public.product_images for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id));
create policy "product_images: members write" on public.product_images for all to authenticated
  using (public.can_edit_product(product_id)) with check (public.can_edit_product(product_id));

-- Избранное: только своё.
grant select, insert, delete on public.favorites to authenticated;
create policy "favorites: own read" on public.favorites for select to authenticated
  using (user_id = (select auth.uid()));
create policy "favorites: own insert" on public.favorites for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "favorites: own delete" on public.favorites for delete to authenticated
  using (user_id = (select auth.uid()));

-- Заявки: пишет сервер; читает админ.
grant select on public.leads to authenticated;
create policy "leads: admin read" on public.leads for select to authenticated using (public.is_admin());

-- События: пишет сервер; покупатель читает свои (просмотренные товары), админ — все.
-- Магазин получает только агрегаты (функция store_stats), без идентификаторов покупателей.
grant select on public.events to authenticated;
create policy "events: read own" on public.events for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- rate_limits: без политик — доступ только у сервера (service_role).

-- ───────────────────────── Лимит запросов ─────────────────────────

-- Фиксированное окно: атомарно увеличивает счётчик ключа и говорит, можно ли продолжать.
-- Вызывает только сервер (service_role): у anon и authenticated права нет.
create function public.hit_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns table (allowed boolean, retry_after_seconds integer)
language plpgsql security definer set search_path = ''
as $$
declare
  rec public.rate_limits;
begin
  insert into public.rate_limits as r (key, window_start, hits)
  values (p_key, now(), 1)
  on conflict (key) do update
    set window_start = case
          when r.window_start < now() - make_interval(secs => p_window_seconds) then now()
          else r.window_start end,
        hits = case
          when r.window_start < now() - make_interval(secs => p_window_seconds) then 1
          else r.hits + 1 end
  returning * into rec;

  allowed := rec.hits <= p_limit;
  retry_after_seconds := case when allowed then 0 else
    greatest(ceil(extract(epoch from rec.window_start
      + make_interval(secs => p_window_seconds) - now()))::integer, 1) end;
  return next;
end;
$$;

revoke all on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;

-- Функции прав вызываются из политик, в том числе для гостя (anon): им нужен EXECUTE.
-- Они отвечают только про текущего пользователя, поэтому ничего не раскрывают.
revoke all on function public.is_admin() from public;
revoke all on function public.is_store_member(uuid) from public;
revoke all on function public.can_edit_store(uuid) from public;
revoke all on function public.can_edit_product(uuid) from public;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_store_member(uuid) to anon, authenticated;
grant execute on function public.can_edit_store(uuid) to authenticated;
grant execute on function public.can_edit_product(uuid) to authenticated;
revoke all on function public.build_search_text(uuid, text, text, uuid, text) from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;

-- Сервер (секретный ключ, роль service_role) работает со всеми таблицами и функциями:
-- при выключенной автоматической выдаче прав в проекте их нужно дать явно.
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
