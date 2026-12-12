-- LookTab: поиск по каталогу, счётчики фильтров, JSON товаров для API.
-- Все функции каталога SECURITY INVOKER: RLS действует как для обычного запроса,
-- гость видит только то, что разрешают политики из первой миграции.
--
-- Параметры запроса (jsonb) повторяют ProductQuery из src/types/query.ts:
--   text, city, storeId, stores[], category, gender, sizes[], colors[], styles[],
--   priceMin, priceMax, onlyDiscounted, onlyLastSize, onlyNew, sort, page, pageSize.

-- ───────────────────────── Вспомогательные ─────────────────────────

-- «W32» и «32» — один размер (как sizeKey в lib/sizes.ts).
create function public.size_key(s text) returns text
language sql immutable parallel safe set search_path = ''
as $$
  select regexp_replace(upper(btrim(s)), '^W(\d{2})$', '\1');
$$;

-- Сетка размера, если она однозначна (как sizeSystemOf в lib/sizes.ts).
create function public.size_system_of(s text) returns text
language sql immutable parallel safe set search_path = ''
as $$
  select case when cardinality(arr) = 1 then arr[1] end
  from (
    select array_remove(array[
      case when s in ('XS', 'S', 'M', 'L', 'XL', 'XXL') then 'letter' end,
      case when s ~ '^\d{2}$' then
        case when s::integer between 40 and 56 and s::integer % 2 = 0 then 'ru' end end,
      case when s ~ '^W\d{2}$' then
        case when substr(s, 2)::integer between 26 and 38 then 'jeans' end end,
      case when s ~ '^\d{2}$' then
        case when s::integer between 35 and 46 then 'shoes' end end
    ], null) as arr
  ) t;
$$;

-- Сетка товара: по большинству однозначных размеров, иначе по категории.
create function public.product_size_system(p_id uuid, p_fallback text) returns text
language sql stable set search_path = ''
as $$
  select coalesce(
    (select public.size_system_of(z.size) as sys
       from public.product_sizes z
      where z.product_id = p_id and public.size_system_of(z.size) is not null
      group by 1 order by count(*) desc, 1 limit 1),
    p_fallback);
$$;

-- Все слова запроса (с грубой основой, как stem в коде) встречаются в тексте,
-- либо срабатывает русский полнотекстовый поиск.
create function public.text_matches(p_search tsvector, p_text text, p_query text) returns boolean
language sql immutable parallel safe set search_path = ''
as $$
  select case
    when public.search_normalize(p_query) = '' then true
    else
      p_search @@ websearch_to_tsquery('russian', public.search_normalize(p_query))
      or not exists (
        select 1
        from unnest(string_to_array(public.search_normalize(p_query), ' ')) as tok
        where position(
          case when length(tok) > 5 then left(tok, length(tok) - 2) else tok end
          in public.search_normalize(p_text)) = 0
      )
  end;
$$;

create function public.jsonb_text_array(v jsonb) returns text[]
language sql immutable parallel safe set search_path = ''
as $$
  select case when jsonb_typeof(v) = 'array'
    then array(select jsonb_array_elements_text(v)) else '{}'::text[] end;
$$;

-- ───────────────────────── Вселенная каталога ─────────────────────────

-- Доступные товары (active, есть размер в наличии, магазин одобрен, без блокировки)
-- города и магазина из запроса, с признаками для фильтров. Остальные условия применяются выше.
create function public.catalog_universe(q jsonb)
returns table (
  id uuid,
  store_id uuid,
  store_slug text,
  category text,
  gender text,
  price integer,
  discount integer,
  last_size boolean,
  is_new boolean,
  created_at timestamptz,
  updated_at timestamptz,
  styles text[],
  sizes text[],
  size_keys text[],
  colors text[],
  size_system text,
  text_match boolean
)
language sql stable security invoker set search_path = ''
as $$
  select
    p.id, s.id, s.slug, p.category_slug, p.gender, p.price,
    case when p.old_price > p.price
      then round(100.0 * (p.old_price - p.price) / p.old_price)::integer else 0 end,
    st.sizes_count = 1,
    -- Новинка: не старше 14 календарных суток по времени Алматы (как isNewProduct в коде).
    ((now() at time zone 'Asia/Almaty')::date - (p.created_at at time zone 'Asia/Almaty')::date) between 0 and 14,
    p.created_at, p.updated_at,
    coalesce((select array_agg(ps.style_slug) from public.product_styles ps where ps.product_id = p.id), '{}'),
    st.sizes, st.size_keys, st.colors,
    public.product_size_system(p.id, c.size_system),
    public.text_matches(p.search, p.search_text, q ->> 'text')
  from public.products p
  join public.stores s on s.id = p.store_id
  join public.categories c on c.slug = p.category_slug
  cross join lateral (
    select
      count(distinct z.size) as sizes_count,
      coalesce(array_agg(distinct z.size), '{}') as sizes,
      coalesce(array_agg(distinct public.size_key(z.size)), '{}') as size_keys,
      coalesce(array_agg(distinct z.color_slug), '{}') as colors
    from public.product_sizes z
    where z.product_id = p.id and z.in_stock
  ) st
  where p.status = 'active'
    and p.moderation = 'ok'
    and s.status = 'approved'
    and st.sizes_count > 0
    and (q ->> 'city' is null or s.city_slug = q ->> 'city')
    and (q ->> 'storeId' is null or s.id::text = q ->> 'storeId');
$$;

-- Признаки «подходит по измерению» для каждой строки вселенной.
create function public.catalog_flags(q jsonb)
returns table (
  id uuid,
  store_id uuid,
  store_slug text,
  category text,
  gender text,
  price integer,
  discount integer,
  last_size boolean,
  is_new boolean,
  created_at timestamptz,
  updated_at timestamptz,
  styles text[],
  sizes text[],
  size_keys text[],
  colors text[],
  size_system text,
  m_text boolean,
  m_stores boolean,
  m_category boolean,
  m_gender boolean,
  m_sizes boolean,
  m_colors boolean,
  m_styles boolean,
  m_price boolean,
  m_sale boolean,
  m_last boolean,
  m_new boolean
)
language sql stable security invoker set search_path = ''
as $$
  with params as (
    select
      public.jsonb_text_array(q -> 'stores') as stores,
      public.jsonb_text_array(q -> 'styles') as styles,
      public.jsonb_text_array(q -> 'colors') as colors,
      array(select public.size_key(x) from unnest(public.jsonb_text_array(q -> 'sizes')) x) as size_keys,
      q ->> 'category' as category,
      q ->> 'gender' as gender,
      (q ->> 'priceMin')::integer as price_min,
      (q ->> 'priceMax')::integer as price_max,
      coalesce((q ->> 'onlyDiscounted')::boolean, false) as only_sale,
      coalesce((q ->> 'onlyLastSize')::boolean, false) as only_last,
      coalesce((q ->> 'onlyNew')::boolean, false) as only_new
  )
  select
    u.id, u.store_id, u.store_slug, u.category, u.gender, u.price, u.discount, u.last_size,
    u.is_new, u.created_at, u.updated_at, u.styles, u.sizes, u.size_keys, u.colors, u.size_system,
    u.text_match,
    cardinality(pr.stores) = 0 or u.store_slug = any(pr.stores),
    pr.category is null or u.category = pr.category,
    pr.gender is null or u.gender = pr.gender or u.gender = 'unisex',
    cardinality(pr.size_keys) = 0 or u.size_keys && pr.size_keys,
    cardinality(pr.colors) = 0 or u.colors && pr.colors,
    cardinality(pr.styles) = 0 or u.styles && pr.styles,
    (pr.price_min is null or u.price >= pr.price_min) and (pr.price_max is null or u.price <= pr.price_max),
    not pr.only_sale or u.discount > 0,
    not pr.only_last or u.last_size,
    not pr.only_new or u.is_new
  from public.catalog_universe(q) u, params pr;
$$;

-- ───────────────────────── JSON товара ─────────────────────────

create function public.product_json(p public.products) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select jsonb_build_object(
    'id', p.id,
    'slug', p.slug,
    'storeId', p.store_id,
    'title', p.title,
    'description', p.description,
    'category', p.category_slug,
    'gender', p.gender,
    'price', p.price,
    'oldPrice', p.old_price,
    'status', p.status,
    'createdAt', p.created_at,
    'updatedAt', p.updated_at,
    'store', (
      select jsonb_build_object(
        'id', s.id, 'slug', s.slug, 'name', s.name, 'city', s.city_slug, 'address', s.address,
        'phone', s.phone, 'whatsapp', s.whatsapp, 'instagram', s.instagram,
        'logoPath', s.logo_path, 'workingHours', s.working_hours, 'description', s.description,
        'lat', s.lat, 'lng', s.lng)
      from public.stores s where s.id = p.store_id),
    'styles', coalesce((
      select jsonb_agg(ps.style_slug order by ps.style_slug)
      from public.product_styles ps where ps.product_id = p.id), '[]'::jsonb),
    'variants', coalesce((
      select jsonb_agg(jsonb_build_object('size', z.size, 'color', z.color_slug, 'inStock', z.in_stock)
        order by z.position, z.color_slug, z.size)
      from public.product_sizes z where z.product_id = p.id), '[]'::jsonb),
    'colors', coalesce((
      select jsonb_agg(jsonb_build_object('slug', co.slug, 'title', co.title, 'hex', co.hex)
        order by first_pos)
      from (
        select z.color_slug, min(z.position) as first_pos
        from public.product_sizes z where z.product_id = p.id group by z.color_slug
      ) used
      join public.colors co on co.slug = used.color_slug), '[]'::jsonb),
    'images', coalesce((
      select jsonb_agg(jsonb_build_object('path', i.storage_path, 'alt', i.alt, 'caption', i.caption)
        order by i.position)
      from public.product_images i where i.product_id = p.id), '[]'::jsonb)
  );
$$;

-- Товары по списку id в том же порядке; невидимые (RLS) пропускаются.
create function public.products_json(ids uuid[]) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select coalesce(jsonb_agg(public.product_json(p) order by array_position(ids, p.id)), '[]'::jsonb)
  from public.products p
  where p.id = any(ids);
$$;

-- ───────────────────────── Поиск ─────────────────────────

create function public.catalog_search(q jsonb) returns jsonb
language plpgsql stable security invoker set search_path = ''
as $$
declare
  v_page_size integer := least(greatest(coalesce((q ->> 'pageSize')::integer, 12), 1), 60);
  v_total integer;
  v_page_count integer;
  v_page integer;
  v_ids uuid[];
begin
  select count(*) into v_total
  from public.catalog_flags(q) f
  where f.m_text and f.m_stores and f.m_category and f.m_gender and f.m_sizes and f.m_colors
    and f.m_styles and f.m_price and f.m_sale and f.m_last and f.m_new;

  v_page_count := greatest(ceil(v_total::numeric / v_page_size)::integer, 1);
  v_page := least(greatest(coalesce((q ->> 'page')::integer, 1), 1), v_page_count);

  select coalesce(array_agg(x.id order by x.ord), '{}') into v_ids
  from (
    select f.id, row_number() over (order by
      case when q ->> 'sort' = 'price_asc' then f.price end asc,
      case when q ->> 'sort' = 'price_desc' then f.price end desc,
      case when q ->> 'sort' = 'discount' then f.discount end desc,
      f.created_at desc, f.updated_at desc, f.id) as ord
    from public.catalog_flags(q) f
    where f.m_text and f.m_stores and f.m_category and f.m_gender and f.m_sizes and f.m_colors
      and f.m_styles and f.m_price and f.m_sale and f.m_last and f.m_new
    order by ord
    offset (v_page - 1) * v_page_size
    limit v_page_size
  ) x;

  return jsonb_build_object(
    'items', public.products_json(v_ids),
    'total', v_total,
    'page', v_page,
    'pageSize', v_page_size,
    'pageCount', v_page_count
  );
end;
$$;

-- ───────────────────────── Счётчики фильтров ─────────────────────────

-- Счётчик измерения считается по остальным условиям без самого измерения.
-- Подписи (названия, оттенки) и выбранные значения без товаров добавляет код приложения.
-- ranges: [{"min":..,"max":..}, ...] — быстрые ценовые диапазоны.
create function public.catalog_facets(q jsonb, ranges jsonb default '[]'::jsonb) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  with f as (select * from public.catalog_flags(q)),
  w as (
    select f.*,
      (m_text and m_stores and m_category and m_sizes and m_colors and m_styles and m_price and m_sale and m_last and m_new) as w_gender,
      (m_text and m_stores and m_gender and m_sizes and m_colors and m_styles and m_price and m_sale and m_last and m_new) as w_category,
      (m_text and m_stores and m_category and m_gender and m_colors and m_styles and m_price and m_sale and m_last and m_new) as w_sizes,
      (m_text and m_stores and m_category and m_gender and m_sizes and m_styles and m_price and m_sale and m_last and m_new) as w_colors,
      (m_text and m_stores and m_category and m_gender and m_sizes and m_colors and m_price and m_sale and m_last and m_new) as w_styles,
      (m_text and m_category and m_gender and m_sizes and m_colors and m_styles and m_price and m_sale and m_last and m_new) as w_stores,
      (m_text and m_stores and m_category and m_gender and m_sizes and m_colors and m_styles and m_sale and m_last and m_new) as w_price,
      (m_text and m_stores and m_category and m_gender and m_sizes and m_colors and m_styles and m_price and m_last and m_new) as w_sale,
      (m_text and m_stores and m_category and m_gender and m_sizes and m_colors and m_styles and m_price and m_sale and m_new) as w_last,
      (m_text and m_stores and m_category and m_gender and m_sizes and m_colors and m_styles and m_price and m_sale and m_last) as w_new
    from f
  )
  select jsonb_build_object(
    'genders', (
      select jsonb_agg(jsonb_build_object('value', g, 'count',
        (select count(*) from w where w.w_gender and (w.gender = g or w.gender = 'unisex'))) order by ord)
      from unnest(array['women', 'men']) with ordinality as t(g, ord)
      where exists (select 1 from w where w.gender = g or w.gender = 'unisex')),
    'categories', (
      select jsonb_object_agg(v, n) from (
        select w.category as v, count(*) filter (where w.w_category) as n from w group by w.category) x),
    'sizes', (
      select jsonb_agg(jsonb_build_object('value', v, 'count', n, 'system', sys)) from (
        select sz as v,
          coalesce(public.size_system_of(sz), min(w.size_system)) as sys,
          (select count(*) from w w2 where w2.w_sizes and public.size_key(sz) = any(w2.size_keys)) as n
        from w, unnest(w.sizes) as sz group by sz) x),
    'colors', (
      select jsonb_object_agg(v, n) from (
        select c as v, count(*) filter (where w.w_colors) as n from w, unnest(w.colors) c group by c) x),
    'styles', (
      select jsonb_object_agg(v, n) from (
        select s as v, count(*) filter (where w.w_styles) as n from w, unnest(w.styles) s group by s) x),
    'stores', (
      select jsonb_object_agg(v, n) from (
        select w.store_slug as v, count(*) filter (where w.w_stores) as n from w group by w.store_slug) x),
    'flags', jsonb_build_object(
      'sale', (select count(*) from w where w.w_sale and w.discount > 0),
      'last', (select count(*) from w where w.w_last and w.last_size),
      'new', (select count(*) from w where w.w_new and w.is_new)),
    'priceRanges', coalesce((
      select jsonb_agg((
        select count(*) from w
        where w.w_price
          and (r ->> 'min' is null or w.price >= (r ->> 'min')::integer)
          and (r ->> 'max' is null or w.price <= (r ->> 'max')::integer)) order by ord)
      from jsonb_array_elements(case when jsonb_typeof(ranges) = 'array' then ranges else '[]'::jsonb end)
        with ordinality as t(r, ord)), '[]'::jsonb),
    'priceMin', (select min(w.price) from w where w.w_price),
    'priceMax', (select max(w.price) from w where w.w_price)
  );
$$;

-- Сколько доступных товаров у каждого магазина и в каждом стиле (главная, список магазинов).
create function public.catalog_counts(q jsonb) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  with u as (select * from public.catalog_universe(q))
  select jsonb_build_object(
    'stores', coalesce((select jsonb_object_agg(k, n) from (
      select u.store_id::text as k, count(*) as n from u group by u.store_id) x), '{}'::jsonb),
    'styles', coalesce((select jsonb_object_agg(k, n) from (
      select s as k, count(*) as n from u, unnest(u.styles) s group by s) x), '{}'::jsonb)
  );
$$;

-- Похожие вещи: общий стиль, другой магазин, только доступные; больше общих стилей — выше.
create function public.catalog_similar(p_id uuid, p_limit integer default 4) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  with base as (
    select p.id, p.store_id,
      coalesce((select array_agg(ps.style_slug) from public.product_styles ps where ps.product_id = p.id), '{}') as styles
    from public.products p where p.id = p_id
  ),
  ranked as (
    select u.id,
      cardinality(array(select unnest(u.styles) intersect select unnest(b.styles))) as shared,
      u.created_at, u.updated_at
    from public.catalog_universe('{}'::jsonb) u, base b
    where u.id <> b.id and u.store_id <> b.store_id
  )
  select public.products_json(coalesce(array(
    select r.id from ranked r where r.shared > 0
    order by r.shared desc, r.created_at desc, r.updated_at desc, r.id
    limit greatest(p_limit, 0)), '{}'));
$$;

-- ───────────────────────── Статистика магазина ─────────────────────────

-- Агрегаты событий за N дней. Только для участника магазина или админа;
-- идентификаторы покупателей наружу не выходят.
create function public.store_stats(p_store uuid, p_days integer default 30) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not (public.is_store_member(p_store) or public.is_admin()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return (
    select jsonb_build_object(
      'days', p_days,
      'totals', coalesce((select jsonb_object_agg(type, n) from (
        select e.type, count(*) as n from public.events e
        where e.store_id = p_store and e.created_at >= now() - make_interval(days => p_days)
        group by e.type) t), '{}'::jsonb),
      'topProducts', coalesce((select jsonb_agg(jsonb_build_object(
          'productId', x.product_id, 'views', x.views, 'contacts', x.contacts) order by x.views desc)
        from (
          select e.product_id,
            count(*) filter (where e.type = 'card_view') as views,
            count(*) filter (where e.type = 'contact_click') as contacts
          from public.events e
          where e.store_id = p_store and e.product_id is not null
            and e.created_at >= now() - make_interval(days => p_days)
          group by e.product_id order by 2 desc limit 10) x), '[]'::jsonb)
    )
  );
end;
$$;

revoke all on function public.store_stats(uuid, integer) from public, anon;
grant execute on function public.store_stats(uuid, integer) to authenticated;

grant execute on function
  public.search_normalize(text),
  public.size_key(text),
  public.size_system_of(text),
  public.product_size_system(uuid, text),
  public.text_matches(tsvector, text, text),
  public.jsonb_text_array(jsonb),
  public.catalog_universe(jsonb),
  public.catalog_flags(jsonb),
  public.product_json(public.products),
  public.products_json(uuid[]),
  public.catalog_search(jsonb),
  public.catalog_facets(jsonb, jsonb),
  public.catalog_counts(jsonb),
  public.catalog_similar(uuid, integer)
to anon, authenticated;

grant execute on all functions in schema public to service_role;
