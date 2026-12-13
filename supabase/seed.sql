-- Демо-данные LookTab. Файл сгенерирован из src/data/mock: не правьте вручную,
-- запустите `npm run db:seed`. Повторное применение безопасно (on conflict do nothing).

insert into public.cities (slug, name, available, sort) values
  ('almaty', 'Алматы', true, 0),
  ('astana', 'Астана', false, 1),
  ('shymkent', 'Шымкент', false, 2)
on conflict (slug) do nothing;

insert into public.categories (slug, title, size_system, sort) values
  ('tshirts', 'Футболки и лонгсливы', 'letter', 0),
  ('hoodies', 'Худи и свитшоты', 'letter', 1),
  ('shirts', 'Рубашки', 'letter', 2),
  ('pants', 'Брюки', 'letter', 3),
  ('jeans', 'Джинсы', 'jeans', 4),
  ('knitwear', 'Трикотаж', 'letter', 5),
  ('outerwear', 'Верхняя одежда', 'letter', 6),
  ('sportswear', 'Спортивная одежда', 'letter', 7),
  ('suits', 'Костюмы', 'ru', 8),
  ('dresses', 'Платья', 'letter', 9),
  ('shoes', 'Обувь', 'shoes', 10)
on conflict (slug) do nothing;

insert into public.colors (slug, title, hex, sort) values
  ('white', 'белый', '#f8f7f3', 0),
  ('milk', 'молочный', '#efe6d5', 1),
  ('beige', 'бежевый', '#d9c4a5', 2),
  ('grey', 'серый', '#a3a19c', 3),
  ('dark-grey', 'тёмно-серый', '#56575a', 4),
  ('graphite', 'графит', '#3d3f42', 5),
  ('black', 'чёрный', '#1c1b1a', 6),
  ('chocolate', 'шоколадный', '#5a3b2b', 7),
  ('brown', 'коричневый', '#7a5236', 8),
  ('khaki', 'хаки', '#7c7653', 9),
  ('olive', 'оливковый', '#6b6b3a', 10),
  ('green', 'зелёный', '#2f6b45', 11),
  ('blue', 'синий', '#2c4a8a', 12),
  ('navy', 'тёмно-синий', '#1f2a44', 13),
  ('indigo', 'индиго', '#2f3a66', 14),
  ('light-blue', 'голубой', '#8fb4d9', 15),
  ('red', 'красный', '#b3322b', 16)
on conflict (slug) do nothing;

insert into public.styles (slug, title, description, sort) values
  ('basic-wardrobe', 'Базовый гардероб', 'Вещи, на которых держится остальное: однотонные, плотные, без лишнего декора.', 0),
  ('streetwear', 'Streetwear', 'Худи, карго и широкие джинсы из магазинов, где знают, что сейчас носят.', 1),
  ('classic', 'Классика', 'Пальто, рубашки и брюки со стрелкой: то, что не выходит из моды.', 2),
  ('sport', 'Спорт', 'Одежда для движения: от пробежки до зала.', 3),
  ('relaxed-fit', 'Свободный крой', 'Оверсайз и прямые силуэты, в которых удобно весь день.', 4),
  ('for-study', 'Для учёбы', 'Практичные вещи на каждый день: удобно в аудитории и по дороге домой.', 5),
  ('warm-layer', 'Тёплый слой', 'Шерсть, трикотаж и стёганые куртки для алматинской зимы.', 6),
  ('budget-finds', 'Находки до 10 000 ₸', 'Хорошие вещи дешевле десяти тысяч тенге.', 7)
on conflict (slug) do nothing;

insert into public.stores (id, slug, name, city_slug, address, phone, whatsapp, instagram, logo_path, working_hours, description, lat, lng, status) values
  ('ad25f7a3-1b69-5910-b384-bc72e70c1282', 'step-bright', 'Step Bright', 'almaty', 'ул. Наурызбай батыра, 50, Алматы', '+77064284599', '77064284599', 'step_bright', '/images/stores/step-bright.jpg', 'Ежедневно, 10:00–21:00', 'Мужская одежда в Алматы. Доставка по Казпочте бесплатно. Шымкент филиал @shym_stepbright.', 43.2566, 76.9286, 'approved'),
  ('fa678f2d-e75a-5ad8-9978-81dc30678927', 'a-dress-boutique', 'A Dress Boutique', 'almaty', 'ТРЦ Grand Park, 7 блок, линия Е, бутик 24, Алматы', '+77000000002', '77000000002', 'a_dress_boutique', '/images/stores/a-dress-boutique.jpg', 'Ежедневно, 10:00–22:00', 'Женская одежда премиального качества по лучшим ценам. Стиль · Качество · Комфорт.', 43.2336, 76.9566, 'approved'),
  ('19ad6d0b-5f7f-5b61-822b-3dd134f90329', 'goldandblack', 'Gold & Black', 'almaty', 'ТРЦ GrandPark, Алматы', '+77075551619', '77075551619', 'goldandblack_almaty', '/images/stores/goldandblack.jpg', 'Ежедневно, 10:00–22:00', 'Магазин мужской одежды. Подбираем размер по росту и весу. Доставка по РК и СНГ.', 43.2336, 76.9566, 'approved'),
  ('2f91a6d3-9a43-50db-a1f0-58b12bd6a363', 'msw', 'MSW', 'almaty', 'ул. Рихарда Зорге, 18 и ТРЦ Grand Park, Алматы', '', '', 'msw_shop', '/images/stores/msw.jpg', 'Ежедневно, 10:00–22:00', 'Мужская одежда: костюмы, трикотаж на молнии, брюки. Цены и наличие — в Instagram магазина.', null, null, 'approved'),
  ('1d9bc820-9fab-5994-90ac-850f60bd70a7', 'dess', 'DESS', 'almaty', 'ТРЦ Grand Park, 6 блок, бутик 18, Алматы', '', '', null, '/images/stores/dess.jpg', '', 'Женская обувь: стиль, комфорт, качество.', null, null, 'approved'),
  ('b292c516-e7ff-535f-ba4e-f4d966fff06e', 'steppe', 'STEPPE', 'almaty', '', '', '', null, '/images/stores/steppe.jpg', '', 'Бутик-партнёр LookTab. Вещи и контакты появятся после обновления каталога.', null, null, 'approved')
on conflict (id) do nothing;

insert into public.products (id, slug, store_id, title, description, category_slug, gender, price, old_price, status, created_at, updated_at) values
  ('6519738a-9a28-52e9-82be-41f175b3e8c0', 'futbolka-chernaya-bazovaya', 'fa678f2d-e75a-5ad8-9978-81dc30678927', 'Чёрная базовая футболка', 'Прямой крой, круглый вырез. Скидка 50% — остался размер S.', 'tshirts', 'unisex', 4495, 8990, 'active', now() - interval '1 days', now()),
  ('16905f54-0687-5f81-9c40-1303effc81dd', 'kurtka-rubashka-s-karmanami', 'fa678f2d-e75a-5ad8-9978-81dc30678927', 'Куртка-рубашка с карманами', 'Четыре накладных кармана, кулиска на талии. Скидка 70% — остался размер L.', 'outerwear', 'unisex', 8997, 29990, 'active', now() - interval '1 days', now()),
  ('63d2ed93-cf48-5156-9738-5a1ab969bed4', 'zhaket-bez-vorotnika-temno-sinij', 'fa678f2d-e75a-5ad8-9978-81dc30678927', 'Жакет без воротника', 'Тёмно-синий жакет свободного кроя на подкладке. Скидка 70%, размеры XL и XXL.', 'outerwear', 'women', 10497, 34990, 'active', now() - interval '1 days', now()),
  ('34dd08d4-591e-5d15-a0f4-e724bc3df8ec', 'rubashka-v-polosku-s-vyshivkoj', 'ad25f7a3-1b69-5910-b384-bc72e70c1282', 'Рубашка в полоску с вышивкой', 'Голубая полоска, нагрудные карманы, вышивка на груди и манжете. Размер M.', 'shirts', 'men', 11893, 16990, 'active', now() - interval '2 days', now()),
  ('f9c8aca0-9756-572e-bf20-8e083da380a8', 'longsliv-henli-molochnyj', 'ad25f7a3-1b69-5910-b384-bc72e70c1282', 'Лонгслив-хенли', 'Молочный лонгслив с планкой на пуговицах. Скидка 50% — размер XXL.', 'tshirts', 'men', 8495, 16990, 'active', now() - interval '2 days', now()),
  ('56ae86ee-7064-56a0-a847-6ebd6374b4ea', 'kurtka-olivkovaya-iz-denima', 'ad25f7a3-1b69-5910-b384-bc72e70c1282', 'Оливковая куртка из денима', 'Классическая джинсовая куртка в оливковом цвете. Скидка 70% — размер XL.', 'outerwear', 'men', 5997, 19990, 'active', now() - interval '2 days', now()),
  ('3b32e298-2ad8-57f3-8409-5a2fe0bae389', 'bomber-chernyj-na-molnii', 'ad25f7a3-1b69-5910-b384-bc72e70c1282', 'Чёрный бомбер на молнии', 'Воротник-стойка, карманы на молниях, трикотажные манжеты. Размеры XL и XXL.', 'outerwear', 'men', 11893, 16990, 'active', now() - interval '2 days', now()),
  ('ab22ec76-6e9c-538a-8961-ef85bff612df', 'oksfordy-korichnevye', 'ad25f7a3-1b69-5910-b384-bc72e70c1282', 'Коричневые оксфорды', 'Классические туфли на шнуровке. Скидка 50% — размеры 45 и 46.', 'shoes', 'men', 11995, 23990, 'active', now() - interval '2 days', now()),
  ('aea62c1d-f83b-50cd-90b7-069415cb444e', 'chelsi-korichnevye', 'ad25f7a3-1b69-5910-b384-bc72e70c1282', 'Коричневые челси', 'Ботинки челси на рифлёной подошве, резинки по бокам. Скидка 50% — размер 44.', 'shoes', 'men', 12995, 25990, 'active', now() - interval '2 days', now())
on conflict (id) do nothing;

insert into public.product_styles (product_id, style_slug) values
  ('6519738a-9a28-52e9-82be-41f175b3e8c0', 'basic-wardrobe'),
  ('6519738a-9a28-52e9-82be-41f175b3e8c0', 'budget-finds'),
  ('16905f54-0687-5f81-9c40-1303effc81dd', 'streetwear'),
  ('16905f54-0687-5f81-9c40-1303effc81dd', 'budget-finds'),
  ('63d2ed93-cf48-5156-9738-5a1ab969bed4', 'classic'),
  ('63d2ed93-cf48-5156-9738-5a1ab969bed4', 'relaxed-fit'),
  ('34dd08d4-591e-5d15-a0f4-e724bc3df8ec', 'streetwear'),
  ('34dd08d4-591e-5d15-a0f4-e724bc3df8ec', 'for-study'),
  ('f9c8aca0-9756-572e-bf20-8e083da380a8', 'basic-wardrobe'),
  ('f9c8aca0-9756-572e-bf20-8e083da380a8', 'budget-finds'),
  ('56ae86ee-7064-56a0-a847-6ebd6374b4ea', 'streetwear'),
  ('56ae86ee-7064-56a0-a847-6ebd6374b4ea', 'budget-finds'),
  ('3b32e298-2ad8-57f3-8409-5a2fe0bae389', 'streetwear'),
  ('3b32e298-2ad8-57f3-8409-5a2fe0bae389', 'warm-layer'),
  ('ab22ec76-6e9c-538a-8961-ef85bff612df', 'classic'),
  ('aea62c1d-f83b-50cd-90b7-069415cb444e', 'classic'),
  ('aea62c1d-f83b-50cd-90b7-069415cb444e', 'warm-layer')
on conflict do nothing;

insert into public.product_sizes (product_id, size, color_slug, in_stock, position) values
  ('6519738a-9a28-52e9-82be-41f175b3e8c0', 'S', 'black', true, 0),
  ('6519738a-9a28-52e9-82be-41f175b3e8c0', 'M', 'black', false, 1),
  ('6519738a-9a28-52e9-82be-41f175b3e8c0', 'L', 'black', false, 2),
  ('6519738a-9a28-52e9-82be-41f175b3e8c0', 'XL', 'black', false, 3),
  ('6519738a-9a28-52e9-82be-41f175b3e8c0', 'XXL', 'black', false, 4),
  ('16905f54-0687-5f81-9c40-1303effc81dd', 'S', 'black', false, 0),
  ('16905f54-0687-5f81-9c40-1303effc81dd', 'M', 'black', false, 1),
  ('16905f54-0687-5f81-9c40-1303effc81dd', 'L', 'black', true, 2),
  ('16905f54-0687-5f81-9c40-1303effc81dd', 'XL', 'black', false, 3),
  ('16905f54-0687-5f81-9c40-1303effc81dd', 'XXL', 'black', false, 4),
  ('63d2ed93-cf48-5156-9738-5a1ab969bed4', 'S', 'navy', false, 0),
  ('63d2ed93-cf48-5156-9738-5a1ab969bed4', 'M', 'navy', false, 1),
  ('63d2ed93-cf48-5156-9738-5a1ab969bed4', 'L', 'navy', false, 2),
  ('63d2ed93-cf48-5156-9738-5a1ab969bed4', 'XL', 'navy', true, 3),
  ('63d2ed93-cf48-5156-9738-5a1ab969bed4', 'XXL', 'navy', true, 4),
  ('34dd08d4-591e-5d15-a0f4-e724bc3df8ec', 'S', 'light-blue', false, 0),
  ('34dd08d4-591e-5d15-a0f4-e724bc3df8ec', 'M', 'light-blue', true, 1),
  ('34dd08d4-591e-5d15-a0f4-e724bc3df8ec', 'L', 'light-blue', false, 2),
  ('34dd08d4-591e-5d15-a0f4-e724bc3df8ec', 'XL', 'light-blue', false, 3),
  ('34dd08d4-591e-5d15-a0f4-e724bc3df8ec', 'XXL', 'light-blue', false, 4),
  ('f9c8aca0-9756-572e-bf20-8e083da380a8', 'S', 'milk', false, 0),
  ('f9c8aca0-9756-572e-bf20-8e083da380a8', 'M', 'milk', false, 1),
  ('f9c8aca0-9756-572e-bf20-8e083da380a8', 'L', 'milk', false, 2),
  ('f9c8aca0-9756-572e-bf20-8e083da380a8', 'XL', 'milk', false, 3),
  ('f9c8aca0-9756-572e-bf20-8e083da380a8', 'XXL', 'milk', true, 4),
  ('56ae86ee-7064-56a0-a847-6ebd6374b4ea', 'S', 'olive', false, 0),
  ('56ae86ee-7064-56a0-a847-6ebd6374b4ea', 'M', 'olive', false, 1),
  ('56ae86ee-7064-56a0-a847-6ebd6374b4ea', 'L', 'olive', false, 2),
  ('56ae86ee-7064-56a0-a847-6ebd6374b4ea', 'XL', 'olive', true, 3),
  ('56ae86ee-7064-56a0-a847-6ebd6374b4ea', 'XXL', 'olive', false, 4),
  ('3b32e298-2ad8-57f3-8409-5a2fe0bae389', 'S', 'black', false, 0),
  ('3b32e298-2ad8-57f3-8409-5a2fe0bae389', 'M', 'black', false, 1),
  ('3b32e298-2ad8-57f3-8409-5a2fe0bae389', 'L', 'black', false, 2),
  ('3b32e298-2ad8-57f3-8409-5a2fe0bae389', 'XL', 'black', true, 3),
  ('3b32e298-2ad8-57f3-8409-5a2fe0bae389', 'XXL', 'black', true, 4),
  ('ab22ec76-6e9c-538a-8961-ef85bff612df', '40', 'brown', false, 0),
  ('ab22ec76-6e9c-538a-8961-ef85bff612df', '41', 'brown', false, 1),
  ('ab22ec76-6e9c-538a-8961-ef85bff612df', '42', 'brown', false, 2),
  ('ab22ec76-6e9c-538a-8961-ef85bff612df', '43', 'brown', false, 3),
  ('ab22ec76-6e9c-538a-8961-ef85bff612df', '44', 'brown', false, 4),
  ('ab22ec76-6e9c-538a-8961-ef85bff612df', '45', 'brown', true, 5),
  ('ab22ec76-6e9c-538a-8961-ef85bff612df', '46', 'brown', true, 6),
  ('aea62c1d-f83b-50cd-90b7-069415cb444e', '40', 'brown', false, 0),
  ('aea62c1d-f83b-50cd-90b7-069415cb444e', '41', 'brown', false, 1),
  ('aea62c1d-f83b-50cd-90b7-069415cb444e', '42', 'brown', false, 2),
  ('aea62c1d-f83b-50cd-90b7-069415cb444e', '43', 'brown', false, 3),
  ('aea62c1d-f83b-50cd-90b7-069415cb444e', '44', 'brown', true, 4),
  ('aea62c1d-f83b-50cd-90b7-069415cb444e', '45', 'brown', false, 5),
  ('aea62c1d-f83b-50cd-90b7-069415cb444e', '46', 'brown', false, 6)
on conflict do nothing;

insert into public.product_images (id, product_id, storage_path, alt, caption, position) values
  ('cc20931f-2c01-5cfb-88f4-34ea3fb0939c', '6519738a-9a28-52e9-82be-41f175b3e8c0', '/images/products/futbolka-chernaya-bazovaya/1.webp', 'Чёрная базовая футболка, фото 1', null, 0),
  ('bbfea2e1-8ec0-5749-a4e8-d786a8006e8b', '16905f54-0687-5f81-9c40-1303effc81dd', '/images/products/kurtka-rubashka-s-karmanami/1.webp', 'Куртка-рубашка с карманами, фото 1', null, 0),
  ('81408253-cdad-5c71-87d8-c8d796511cd6', '63d2ed93-cf48-5156-9738-5a1ab969bed4', '/images/products/zhaket-bez-vorotnika-temno-sinij/1.webp', 'Жакет без воротника, фото 1', null, 0),
  ('275c97b8-ce72-51e7-bdad-56f887de83ca', '34dd08d4-591e-5d15-a0f4-e724bc3df8ec', '/images/products/rubashka-v-polosku-s-vyshivkoj/1.webp', 'Рубашка в полоску с вышивкой, фото 1', null, 0),
  ('ce77eeca-1679-5f12-953d-de731a079099', 'f9c8aca0-9756-572e-bf20-8e083da380a8', '/images/products/longsliv-henli-molochnyj/1.webp', 'Лонгслив-хенли, фото 1', null, 0),
  ('edf52e96-f098-5417-b758-01c584ea56bb', '56ae86ee-7064-56a0-a847-6ebd6374b4ea', '/images/products/kurtka-olivkovaya-iz-denima/1.webp', 'Оливковая куртка из денима, фото 1', null, 0),
  ('23fa3ed2-9754-53db-a35e-c291b9d772e7', '3b32e298-2ad8-57f3-8409-5a2fe0bae389', '/images/products/bomber-chernyj-na-molnii/1.webp', 'Чёрный бомбер на молнии, фото 1', null, 0),
  ('6dc231e7-b953-5a6e-b1e5-331f61c85457', 'ab22ec76-6e9c-538a-8961-ef85bff612df', '/images/products/oksfordy-korichnevye/1.webp', 'Коричневые оксфорды, фото 1', null, 0),
  ('7af2ead4-37e3-514a-ae09-58f0e481951a', 'aea62c1d-f83b-50cd-90b7-069415cb444e', '/images/products/chelsi-korichnevye/1.webp', 'Коричневые челси, фото 1', null, 0)
on conflict (id) do nothing;
