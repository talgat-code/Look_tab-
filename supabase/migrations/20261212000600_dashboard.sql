-- LookTab: кабинет магазина и админка.
-- Функции кабинета — SECURITY INVOKER: права на товары решают политики RLS (can_edit_store),
-- функция лишь собирает несколько изменений в одну транзакцию.
-- Регистрация магазина и модерация меняют то, что пользователю напрямую менять нельзя
-- (роль, статус магазина, модерация товара), поэтому они SECURITY DEFINER с явной проверкой.

-- ───────────────────────── Адреса (slug) ─────────────────────────

-- Латиница из кириллицы (русские и казахские буквы). translate не умеет «ж → zh»,
-- поэтому многобуквенные соответствия заменяются раньше.
create function public.slugify(p text) returns text
language sql immutable set search_path = ''
as $$
  select left(btrim(regexp_replace(
    translate(
      replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(
        lower(coalesce(p, '')),
        'ж', 'zh'), 'х', 'kh'), 'ц', 'ts'), 'ч', 'ch'), 'ш', 'sh'), 'щ', 'shch'),
        'ю', 'yu'), 'я', 'ya'), 'ъ', ''), 'ь', ''),
      'абвгдеёзийклмнопрстуфыэіңғүұқөһә',
      'abvgdeeziiklmnoprstufyeinguukoha'),
    '[^a-z0-9]+', '-', 'g'), '-'), 50);
$$;

-- Свободный адрес: base, base-2, base-3…
create function public.unique_store_slug(base text) returns text
language plpgsql stable security definer set search_path = ''
as $$
declare
  candidate text := coalesce(nullif(public.slugify(base), ''), 'store');
  n integer := 1;
begin
  if length(candidate) < 2 then candidate := candidate || '-store'; end if;
  while exists (select 1 from public.stores where slug = candidate) loop
    n := n + 1;
    candidate := left(public.slugify(base), 45) || '-' || n;
  end loop;
  return candidate;
end;
$$;

-- ───────────────────────── Регистрация магазина ─────────────────────────

-- Пользователь регистрирует магазин: магазин «на проверке», пользователь — владелец,
-- роль profiles → store, заявка в leads для админа. Один магазин на пользователя.
create function public.register_store(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  new_store public.stores;
  city_name text;
  phone text := p ->> 'phone';
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if exists (select 1 from public.store_members m where m.user_id = uid and m.role = 'owner') then
    raise exception 'store already registered' using errcode = '23505';
  end if;
  select c.name into city_name from public.cities c where c.slug = p ->> 'city';
  if city_name is null then
    raise exception 'unknown city' using errcode = '22023';
  end if;

  insert into public.stores (slug, name, city_slug, address, phone, whatsapp, instagram, status)
  values (
    public.unique_store_slug(p ->> 'name'),
    btrim(p ->> 'name'),
    p ->> 'city',
    coalesce(btrim(p ->> 'address'), ''),
    phone,
    substr(phone, 2),
    nullif(p ->> 'instagram', ''),
    'pending')
  returning * into new_store;

  insert into public.store_members (store_id, user_id, role) values (new_store.id, uid, 'owner');
  update public.profiles set role = 'store' where id = uid and role = 'buyer';
  insert into public.leads (store_name, city, contact_name, phone, instagram, message, user_id, store_id)
  values (new_store.name, city_name, btrim(p ->> 'contactName'), phone,
    nullif(p ->> 'instagram', ''), coalesce(p ->> 'message', ''), uid, new_store.id);

  return public.store_json(new_store);
end;
$$;

-- Магазины пользователя (любого статуса) с ролью и числом товаров.
create function public.my_stores() returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select coalesce(jsonb_agg(public.store_json(s) || jsonb_build_object(
      'memberRole', m.role,
      'productCount', (select count(*) from public.products p where p.store_id = s.id))
    order by s.created_at), '[]'::jsonb)
  from public.store_members m
  join public.stores s on s.id = m.store_id
  where m.user_id = (select auth.uid());
$$;

create function public.update_store(p_store uuid, p jsonb) returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  rec public.stores;
begin
  update public.stores set
    name = coalesce(btrim(p ->> 'name'), name),
    address = coalesce(btrim(p ->> 'address'), address),
    phone = coalesce(p ->> 'phone', phone),
    whatsapp = coalesce(p ->> 'whatsapp', whatsapp),
    instagram = case when p ? 'instagram' then nullif(p ->> 'instagram', '') else instagram end,
    working_hours = coalesce(btrim(p ->> 'workingHours'), working_hours),
    description = coalesce(btrim(p ->> 'description'), description),
    logo_path = case when p ? 'logoPath' then p ->> 'logoPath' else logo_path end
  where id = p_store
  returning * into rec;
  if rec.id is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if rec.logo_path is not null and rec.logo_path not like p_store::text || '/%' then
    raise exception 'forbidden logo path' using errcode = '42501';
  end if;
  return public.store_json(rec);
end;
$$;

-- ───────────────────────── Товары в кабинете ─────────────────────────

-- Товар для кабинета: как в каталоге + модерация и фото с id (для удаления и порядка).
create function public.dashboard_product_json(p public.products) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select public.product_json(p) || jsonb_build_object(
    'moderation', p.moderation,
    'imageItems', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', i.id, 'path', i.storage_path, 'alt', i.alt, 'position', i.position)
        order by i.position)
      from public.product_images i where i.product_id = p.id), '[]'::jsonb));
$$;

create function public.require_store_member(p_store uuid) returns void
language plpgsql stable security invoker set search_path = ''
as $$
begin
  if not (public.is_store_member(p_store) or public.is_admin()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
end;
$$;

create function public.dashboard_products(p_store uuid) returns jsonb
language plpgsql stable security invoker set search_path = ''
as $$
begin
  perform public.require_store_member(p_store);
  return (
    select coalesce(jsonb_agg(public.dashboard_product_json(p) order by p.updated_at desc, p.id), '[]'::jsonb)
    from public.products p where p.store_id = p_store);
end;
$$;

create function public.dashboard_product(p_product uuid) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select public.dashboard_product_json(p) from public.products p
  where p.id = p_product and (public.is_store_member(p.store_id) or public.is_admin());
$$;

-- Создать (p_product = null) или изменить товар вместе со стилями и размерами.
-- p: {title, description, category, gender, price, oldPrice, status, styles[], variants[{size,color,inStock}]}
create function public.save_product(p_store uuid, p_product uuid, p jsonb) returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  rec public.products;
  base_slug text;
begin
  if p_product is null then
    base_slug := coalesce(nullif(public.slugify(p ->> 'title'), ''), 'item');
    insert into public.products (slug, store_id, title, description, category_slug, gender,
      price, old_price, status, updated_at)
    values (
      left(base_slug, 100) || '-' || substr(md5(gen_random_uuid()::text), 1, 6),
      p_store, btrim(p ->> 'title'), coalesce(btrim(p ->> 'description'), ''), p ->> 'category',
      coalesce(p ->> 'gender', 'unisex'), (p ->> 'price')::integer,
      nullif(p ->> 'oldPrice', '')::integer, coalesce(p ->> 'status', 'active'), now())
    returning * into rec;
  else
    update public.products set
      title = btrim(p ->> 'title'),
      description = coalesce(btrim(p ->> 'description'), ''),
      category_slug = p ->> 'category',
      gender = coalesce(p ->> 'gender', 'unisex'),
      price = (p ->> 'price')::integer,
      old_price = nullif(p ->> 'oldPrice', '')::integer,
      status = coalesce(p ->> 'status', status),
      updated_at = now()
    where id = p_product and store_id = p_store
    returning * into rec;
  end if;
  if rec.id is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p ? 'styles' then
    delete from public.product_styles where product_id = rec.id;
    insert into public.product_styles (product_id, style_slug)
    select rec.id, s from jsonb_array_elements_text(p -> 'styles') s
    on conflict do nothing;
  end if;

  if p ? 'variants' then
    delete from public.product_sizes where product_id = rec.id;
    insert into public.product_sizes (product_id, size, color_slug, in_stock, position)
    select rec.id, v ->> 'size', v ->> 'color', coalesce((v ->> 'inStock')::boolean, true), (n - 1)::integer
    from jsonb_array_elements(p -> 'variants') with ordinality as x (v, n)
    on conflict (product_id, size, color_slug) do nothing;
  end if;

  select * into rec from public.products where id = rec.id;
  return public.dashboard_product_json(rec);
end;
$$;

-- «Размер распродан» в одно нажатие. Наличие подтверждено сейчас; статус товара
-- следует за размерами: последний размер продан → sold_out, вернулся → active.
create function public.set_variant_stock(p_product uuid, p_size text, p_color text, p_in_stock boolean)
returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  rec public.products;
  any_left boolean;
begin
  update public.product_sizes set in_stock = p_in_stock
  where product_id = p_product and size = p_size and color_slug = p_color;
  if not found then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select exists (select 1 from public.product_sizes where product_id = p_product and in_stock)
    into any_left;
  update public.products set
    updated_at = now(),
    status = case
      when status = 'active' and not any_left then 'sold_out'
      when status = 'sold_out' and any_left then 'active'
      else status end
  where id = p_product
  returning * into rec;
  return public.dashboard_product_json(rec);
end;
$$;

create function public.set_product_status(p_product uuid, p_status text) returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  rec public.products;
begin
  update public.products set status = p_status, updated_at = now()
  where id = p_product returning * into rec;
  if rec.id is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return public.dashboard_product_json(rec);
end;
$$;

-- «Всё в наличии»: подтвердить актуальность всех видимых товаров магазина одним нажатием.
create function public.confirm_stock(p_store uuid) returns integer
language plpgsql security invoker set search_path = ''
as $$
declare
  n integer;
begin
  perform public.require_store_member(p_store);
  update public.products set updated_at = now()
  where store_id = p_store and status <> 'hidden';
  get diagnostics n = row_count;
  return n;
end;
$$;

-- Удаление товара; возвращает пути фото, чтобы сервер удалил файлы из Storage.
create function public.delete_product(p_product uuid) returns text[]
language plpgsql security invoker set search_path = ''
as $$
declare
  paths text[];
begin
  select coalesce(array_agg(i.storage_path) filter (where i.storage_path is not null), '{}')
    into paths from public.product_images i where i.product_id = p_product;
  delete from public.products where id = p_product;
  if not found then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return paths;
end;
$$;

-- ───────────────────────── Фото товара ─────────────────────────

create function public.add_product_image(p_product uuid, p_path text, p_alt text default '')
returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  rec public.products;
begin
  select * into rec from public.products where id = p_product;
  if rec.id is null or not public.can_edit_store(rec.store_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  -- Файл только из папки этого товара: <store_id>/<product_id>/…
  if p_path not like rec.store_id::text || '/' || rec.id::text || '/%' then
    raise exception 'forbidden image path' using errcode = '42501';
  end if;
  if (select count(*) from public.product_images where product_id = p_product) >= 8 then
    raise exception 'too many images' using errcode = '22023';
  end if;
  insert into public.product_images (product_id, storage_path, alt, position)
  values (p_product, p_path, left(coalesce(p_alt, ''), 200),
    coalesce((select max(position) + 1 from public.product_images where product_id = p_product), 0));
  update public.products set updated_at = now() where id = p_product returning * into rec;
  return public.dashboard_product_json(rec);
end;
$$;

create function public.remove_product_image(p_image uuid) returns text
language plpgsql security invoker set search_path = ''
as $$
declare
  path text;
begin
  delete from public.product_images where id = p_image returning storage_path into path;
  if not found then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return path;
end;
$$;

-- Новый порядок фото: первое станет обложкой.
create function public.reorder_product_images(p_product uuid, p_ids uuid[]) returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  rec public.products;
begin
  update public.product_images i set position = x.n - 1
  from unnest(p_ids) with ordinality as x (id, n)
  where i.id = x.id and i.product_id = p_product;
  select * into rec from public.products where id = p_product;
  if rec.id is null or not public.can_edit_store(rec.store_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return public.dashboard_product_json(rec);
end;
$$;

-- ───────────────────────── Статистика по дням ─────────────────────────

create function public.store_stats_daily(p_store uuid, p_days integer default 14) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not (public.is_store_member(p_store) or public.is_admin()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
        'day', d.day, 'views', coalesce(e.views, 0), 'contacts', coalesce(e.contacts, 0))
      order by d.day), '[]'::jsonb)
    from (
      select (timezone('Asia/Almaty', now())::date - g) as day
      from generate_series(0, least(greatest(p_days, 1), 90) - 1) g
    ) d
    left join (
      select timezone('Asia/Almaty', ev.created_at)::date as day,
        count(*) filter (where ev.type in ('card_view', 'store_view')) as views,
        count(*) filter (where ev.type = 'contact_click') as contacts
      from public.events ev
      where ev.store_id = p_store and ev.created_at >= now() - make_interval(days => p_days + 1)
      group by 1
    ) e on e.day = d.day
  );
end;
$$;

-- ───────────────────────── Админка ─────────────────────────

create function public.require_admin() returns void
language plpgsql stable security invoker set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
end;
$$;

create function public.admin_overview() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  return jsonb_build_object(
    'leads', coalesce((select jsonb_agg(jsonb_build_object(
        'id', l.id, 'storeName', l.store_name, 'city', l.city, 'contactName', l.contact_name,
        'phone', l.phone, 'instagram', l.instagram, 'message', l.message, 'status', l.status,
        'storeId', l.store_id, 'registered', l.user_id is not null, 'createdAt', l.created_at)
      order by l.created_at desc)
      from (select * from public.leads order by created_at desc limit 100) l), '[]'::jsonb),
    'stores', coalesce((select jsonb_agg(public.store_json(s) || jsonb_build_object(
        'productCount', (select count(*) from public.products p where p.store_id = s.id),
        'createdAt', s.created_at)
      order by (s.status = 'pending') desc, s.created_at desc)
      from public.stores s), '[]'::jsonb));
end;
$$;

create function public.admin_set_store_status(p_store uuid, p_status text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  rec public.stores;
begin
  perform public.require_admin();
  update public.stores set status = p_status, updated_at = now()
  where id = p_store returning * into rec;
  if rec.id is null then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  update public.leads set status = case p_status
      when 'approved' then 'approved' when 'blocked' then 'rejected' else 'new' end
  where store_id = p_store;
  return public.store_json(rec);
end;
$$;

create function public.admin_set_lead_status(p_lead uuid, p_status text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  update public.leads set status = p_status where id = p_lead;
end;
$$;

-- Товары для модерации: последние изменённые, с поиском по названию и магазину.
create function public.admin_products(p_q text default null, p_limit integer default 50) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  return (
    select coalesce(jsonb_agg(public.dashboard_product_json(p) order by p.updated_at desc), '[]'::jsonb)
    from (
      select pr.* from public.products pr
      where p_q is null or p_q = ''
        or public.search_normalize(pr.search_text) like '%' || public.search_normalize(p_q) || '%'
      order by pr.updated_at desc
      limit least(greatest(coalesce(p_limit, 50), 1), 200)
    ) p
  );
end;
$$;

create function public.admin_set_moderation(p_product uuid, p_moderation text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform public.require_admin();
  update public.products set moderation = p_moderation where id = p_product;
  if not found then
    raise exception 'not found' using errcode = 'P0002';
  end if;
end;
$$;

-- ───────────────────────── Права ─────────────────────────

revoke all on function
  public.slugify(text),
  public.unique_store_slug(text),
  public.register_store(jsonb),
  public.my_stores(),
  public.update_store(uuid, jsonb),
  public.dashboard_product_json(public.products),
  public.require_store_member(uuid),
  public.dashboard_products(uuid),
  public.dashboard_product(uuid),
  public.save_product(uuid, uuid, jsonb),
  public.set_variant_stock(uuid, text, text, boolean),
  public.set_product_status(uuid, text),
  public.confirm_stock(uuid),
  public.delete_product(uuid),
  public.add_product_image(uuid, text, text),
  public.remove_product_image(uuid),
  public.reorder_product_images(uuid, uuid[]),
  public.store_stats_daily(uuid, integer),
  public.require_admin(),
  public.admin_overview(),
  public.admin_set_store_status(uuid, text),
  public.admin_set_lead_status(uuid, text),
  public.admin_products(text, integer),
  public.admin_set_moderation(uuid, text)
from public, anon;

grant execute on function
  public.slugify(text),
  public.register_store(jsonb),
  public.my_stores(),
  public.update_store(uuid, jsonb),
  public.dashboard_product_json(public.products),
  public.require_store_member(uuid),
  public.dashboard_products(uuid),
  public.dashboard_product(uuid),
  public.save_product(uuid, uuid, jsonb),
  public.set_variant_stock(uuid, text, text, boolean),
  public.set_product_status(uuid, text),
  public.confirm_stock(uuid),
  public.delete_product(uuid),
  public.add_product_image(uuid, text, text),
  public.remove_product_image(uuid),
  public.reorder_product_images(uuid, uuid[]),
  public.store_stats_daily(uuid, integer),
  public.require_admin(),
  public.admin_overview(),
  public.admin_set_store_status(uuid, text),
  public.admin_set_lead_status(uuid, text),
  public.admin_products(text, integer),
  public.admin_set_moderation(uuid, text)
to authenticated;

grant execute on all functions in schema public to service_role;
