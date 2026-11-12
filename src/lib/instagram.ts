const HANDLE = /^[A-Za-z0-9._]{1,30}$/;

/**
 * Имя профиля Instagram из того, что пишут люди: «basis.almaty», «@basis.almaty»,
 * «https://instagram.com/basis.almaty/?hl=ru».
 *
 * undefined — поле пустое, null — введено что-то непохожее на профиль.
 */
export function normalizeInstagramHandle(raw: string): string | null | undefined {
  let value = raw.trim();
  if (value === "") return undefined;

  const fromUrl = /^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([^/?#\s]+)/i.exec(value);
  if (fromUrl) value = fromUrl[1]!;
  value = value.replace(/^@/, "");

  return HANDLE.test(value) ? value : null;
}
