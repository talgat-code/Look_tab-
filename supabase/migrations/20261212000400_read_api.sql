-- LookTab: функции чтения для репозиториев приложения (через PostgREST /rpc).
-- SECURITY INVOKER: гость видит ровно то, что разрешает RLS.

create function public.product_by_slug(p_slug text) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select public.product_json(p) from public.products p where p.slug = p_slug;
$$;

create function public.store_json(s public.stores) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select jsonb_build_object(
    'id', s.id, 'slug', s.slug, 'name', s.name, 'city', s.city_slug, 'address', s.address,
    'phone', s.phone, 'whatsapp', s.whatsapp, 'instagram', s.instagram,
    'logoPath', s.logo_path, 'workingHours', s.working_hours, 'description', s.description,
    'lat', s.lat, 'lng', s.lng, 'status', s.status);
$$;

-- Магазины: публично только одобренные (участник видит и свой неодобренный через store_by_*).
create function public.stores_list(p_city text default null) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select coalesce(jsonb_agg(public.store_json(s) order by s.name), '[]'::jsonb)
  from public.stores s
  where s.status = 'approved' and (p_city is null or s.city_slug = p_city);
$$;

create function public.store_by_slug(p_slug text) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select public.store_json(s) from public.stores s where s.slug = p_slug and s.status = 'approved';
$$;

create function public.store_by_id(p_id uuid) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select public.store_json(s) from public.stores s where s.id = p_id and s.status = 'approved';
$$;

-- Справочники одним запросом.
create function public.dictionaries() returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select jsonb_build_object(
    'categories', coalesce((select jsonb_agg(jsonb_build_object(
      'slug', c.slug, 'title', c.title, 'sizeSystem', c.size_system) order by c.sort, c.slug)
      from public.categories c), '[]'::jsonb),
    'colors', coalesce((select jsonb_agg(jsonb_build_object(
      'slug', c.slug, 'title', c.title, 'hex', c.hex) order by c.sort, c.slug)
      from public.colors c), '[]'::jsonb),
    'styles', coalesce((select jsonb_agg(jsonb_build_object(
      'slug', s.slug, 'title', s.title, 'description', s.description) order by s.sort, s.slug)
      from public.styles s), '[]'::jsonb),
    'cities', coalesce((select jsonb_agg(jsonb_build_object(
      'slug', c.slug, 'name', c.name, 'available', c.available) order by c.sort, c.slug)
      from public.cities c), '[]'::jsonb)
  );
$$;

grant execute on function
  public.product_by_slug(text),
  public.store_json(public.stores),
  public.stores_list(text),
  public.store_by_slug(text),
  public.store_by_id(uuid),
  public.dictionaries()
to anon, authenticated, service_role;
