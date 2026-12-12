-- LookTab: хранилище фото.
--   product-images/<store_id>/<product_id>/<file>.webp  — фото товаров и логотип магазина
--   avatars/<user_id>/<file>.webp                         — аватар покупателя
-- Бакеты публичные на чтение (картинки отдаются по прямой ссылке через CDN),
-- запись — только владельцу папки. Размер и типы ограничены на уровне бакета.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images', 'product-images', true, 5242880, array['image/webp', 'image/jpeg', 'image/png', 'image/avif']),
  ('avatars', 'avatars', true, 1048576, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Безопасное приведение к uuid: мусор в пути даёт null, а не ошибку внутри политики.
create function public.try_uuid(v text) returns uuid
language plpgsql immutable set search_path = ''
as $$
begin
  return v::uuid;
exception when others then
  return null;
end;
$$;
grant execute on function public.try_uuid(text) to anon, authenticated;

create policy "product-images: store members write"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'product-images'
    and public.can_edit_store(public.try_uuid((storage.foldername(name))[1]))
  );

create policy "product-images: store members update"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'product-images'
    and public.can_edit_store(public.try_uuid((storage.foldername(name))[1]))
  );

create policy "product-images: store members delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'product-images'
    and public.can_edit_store(public.try_uuid((storage.foldername(name))[1]))
  );

create policy "avatars: own write"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and public.try_uuid((storage.foldername(name))[1]) = (select auth.uid())
  );

create policy "avatars: own update"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'avatars'
    and public.try_uuid((storage.foldername(name))[1]) = (select auth.uid())
  );

create policy "avatars: own delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatars'
    and public.try_uuid((storage.foldername(name))[1]) = (select auth.uid())
  );
