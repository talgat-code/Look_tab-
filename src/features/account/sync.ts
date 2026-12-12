/** Чистая логика синхронизации избранного и «моего размера» (тестируется без браузера). */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface ListDiff {
  add: string[];
  remove: string[];
}

export function diffLists(prev: readonly string[], next: readonly string[]): ListDiff {
  const before = new Set(prev);
  const after = new Set(next);
  return {
    add: next.filter((id) => !before.has(id) && UUID.test(id)),
    remove: prev.filter((id) => !after.has(id) && UUID.test(id)),
  };
}

/** Складывает очередь изменений: добавить-и-убрать одного и того же отменяют друг друга. */
export function mergeDiffs(a: ListDiff, b: ListDiff): ListDiff {
  const add = new Set(a.add);
  const remove = new Set(a.remove);
  for (const id of b.add) {
    if (remove.has(id)) remove.delete(id);
    else add.add(id);
  }
  for (const id of b.remove) {
    if (add.has(id)) add.delete(id);
    else remove.add(id);
  }
  return { add: [...add], remove: [...remove] };
}

export const isEmptyDiff = (d: ListDiff) => d.add.length === 0 && d.remove.length === 0;

export interface FirstSyncPatch {
  favorites?: { add: string[]; remove: string[] };
  mySizes?: string[];
}

/**
 * Первый вход на этом устройстве: локальное избранное добавляется к серверному,
 * «мой размер» переносится в профиль, только если в профиле его ещё нет.
 * Дальше правда на сервере.
 */
export function firstSyncPatch(
  local: { favorites: readonly string[]; mySizes: readonly string[] },
  server: { favorites: readonly string[]; mySizes: readonly string[] },
): FirstSyncPatch {
  const patch: FirstSyncPatch = {};
  const known = new Set(server.favorites);
  const add = local.favorites.filter((id) => UUID.test(id) && !known.has(id));
  if (add.length > 0) patch.favorites = { add: add.slice(0, 100), remove: [] };
  if (server.mySizes.length === 0 && local.mySizes.length > 0) patch.mySizes = [...local.mySizes];
  return patch;
}
