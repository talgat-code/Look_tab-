-- LookTab: аккаунт покупателя — профиль, «мой размер», избранное, недавно просмотренные.
-- Все функции SECURITY INVOKER и работают с auth.uid(): RLS по-прежнему решает,
-- что пользователю можно. Гостю (anon) они недоступны.

create function public.profile_json(p public.profiles) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select jsonb_build_object(
    'id', p.id,
    'displayName', p.display_name,
    'avatarPath', p.avatar_path,
    'city', p.city_slug,
    'mySizes', to_jsonb(p.my_sizes),
    'role', p.role,
    'updatedAt', p.updated_at);
$$;

create function public.my_profile() returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select public.profile_json(p) from public.profiles p where p.id = (select auth.uid());
$$;

-- Частичное обновление: меняются только переданные ключи
-- (displayName, city, mySizes, avatarPath). Пустая строка имени = сбросить.
create function public.update_my_profile(p_patch jsonb) returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  avatar text := p_patch ->> 'avatarPath';
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  -- Аватар только из своей папки бакета avatars: «<uid>/…».
  if p_patch ? 'avatarPath' and avatar is not null and avatar not like uid::text || '/%' then
    raise exception 'forbidden avatar path' using errcode = '42501';
  end if;

  update public.profiles set
    display_name = case when p_patch ? 'displayName'
      then nullif(btrim(p_patch ->> 'displayName'), '') else display_name end,
    city_slug = case when p_patch ? 'city' then p_patch ->> 'city' else city_slug end,
    my_sizes = case when p_patch ? 'mySizes'
      then coalesce(array(select jsonb_array_elements_text(p_patch -> 'mySizes')), '{}')
      else my_sizes end,
    avatar_path = case when p_patch ? 'avatarPath' then avatar else avatar_path end
  where id = uid;

  return public.my_profile();
end;
$$;

-- Избранное: свежие сверху.
create function public.my_favorites() returns uuid[]
language sql stable security invoker set search_path = ''
as $$
  select coalesce(array_agg(f.product_id order by f.created_at desc, f.product_id), '{}')
  from public.favorites f where f.user_id = (select auth.uid());
$$;

-- Добавить и убрать одним вызовом (слияние с localStorage после входа, кнопка-сердечко).
-- Добавленные получают текущее время: они окажутся сверху. Не больше 200 вещей на человека.
create function public.sync_favorites(p_add uuid[] default '{}', p_remove uuid[] default '{}')
returns uuid[]
language plpgsql security invoker set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if cardinality(p_add) > 100 or cardinality(p_remove) > 100 then
    raise exception 'too many items' using errcode = '22023';
  end if;

  delete from public.favorites where user_id = uid and product_id = any (p_remove);
  -- Порядок массива сохраняется: первый элемент — самый свежий.
  insert into public.favorites (user_id, product_id, created_at)
  select uid, a.id, now() - (a.n * interval '1 millisecond')
  from unnest(p_add) with ordinality as a (id, n)
  where not (a.id = any (p_remove))
  on conflict (user_id, product_id) do nothing;

  delete from public.favorites
  where user_id = uid and product_id in (
    select product_id from public.favorites where user_id = uid
    order by created_at desc offset 200);

  return public.my_favorites();
end;
$$;

-- Недавно просмотренные карточки (по событиям card_view), без повторов.
create function public.my_recent_views(p_limit integer default 12) returns uuid[]
language sql stable security invoker set search_path = ''
as $$
  select coalesce(array_agg(v.product_id order by v.seen desc), '{}')
  from (
    select e.product_id, max(e.created_at) as seen
    from public.events e
    where e.user_id = (select auth.uid()) and e.type = 'card_view' and e.product_id is not null
    group by e.product_id
    order by seen desc
    limit least(greatest(coalesce(p_limit, 12), 1), 50)
  ) v;
$$;

revoke all on function public.profile_json(public.profiles) from public, anon;
revoke all on function public.my_profile() from public, anon;
revoke all on function public.update_my_profile(jsonb) from public, anon;
revoke all on function public.my_favorites() from public, anon;
revoke all on function public.sync_favorites(uuid[], uuid[]) from public, anon;
revoke all on function public.my_recent_views(integer) from public, anon;
grant execute on function public.profile_json(public.profiles) to authenticated;
grant execute on function public.my_profile() to authenticated;
grant execute on function public.update_my_profile(jsonb) to authenticated;
grant execute on function public.my_favorites() to authenticated;
grant execute on function public.sync_favorites(uuid[], uuid[]) to authenticated;
grant execute on function public.my_recent_views(integer) to authenticated;
grant execute on all functions in schema public to service_role;

-- Удаление файла через Storage API сначала находит объект: нужна политика чтения.
-- Бакеты и так публичные на чтение по ссылке; политика открывает только свои файлы.
create policy "avatars: own read"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'avatars'
    and public.try_uuid((storage.foldername(name))[1]) = (select auth.uid())
  );

create policy "product-images: store members read"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'product-images'
    and public.can_edit_store(public.try_uuid((storage.foldername(name))[1]))
  );
