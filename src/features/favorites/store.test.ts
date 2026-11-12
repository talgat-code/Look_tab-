import { describe, expect, it, vi } from "vitest";
import { FAVORITES_KEY, createFavoritesStore } from "./store";

class FakeStorage {
  data = new Map<string, string>();
  getItem = (key: string) => this.data.get(key) ?? null;
  setItem = (key: string, value: string) => {
    this.data.set(key, value);
  };
}

class FakeWindow {
  private handlers = new Set<(event: { key: string | null }) => void>();
  addEventListener = (_type: "storage", handler: (event: { key: string | null }) => void) => {
    this.handlers.add(handler);
  };
  removeEventListener = (_type: "storage", handler: (event: { key: string | null }) => void) => {
    this.handlers.delete(handler);
  };
  emit(key: string | null) {
    this.handlers.forEach((handler) => handler({ key }));
  }
  get listenerCount() {
    return this.handlers.size;
  }
}

describe("createFavoritesStore", () => {
  it("на сервере и до гидрации отдаёт пустой список", () => {
    const store = createFavoritesStore({ storage: null });
    expect(store.getServerSnapshot()).toEqual([]);
    expect(store.getSnapshot()).toEqual([]);
  });

  it("добавляет и убирает товар, пишет в localStorage", () => {
    const storage = new FakeStorage();
    const store = createFavoritesStore({ storage });
    store.toggle("a");
    store.toggle("b");
    expect(store.getSnapshot()).toEqual(["b", "a"]);
    expect(JSON.parse(storage.data.get(FAVORITES_KEY)!)).toEqual(["b", "a"]);
    store.toggle("b");
    expect(store.getSnapshot()).toEqual(["a"]);
    store.remove("a");
    expect(store.getSnapshot()).toEqual([]);
  });

  it("снимок стабилен, пока данные не менялись (иначе useSyncExternalStore зациклится)", () => {
    const storage = new FakeStorage();
    storage.setItem(FAVORITES_KEY, '["a","b"]');
    const store = createFavoritesStore({ storage });
    expect(store.getSnapshot()).toBe(store.getSnapshot());
    expect(store.getServerSnapshot()).toBe(store.getServerSnapshot());
    const before = store.getSnapshot();
    store.toggle("c");
    expect(store.getSnapshot()).not.toBe(before);
  });

  it("сообщает подписчикам об изменениях в этой вкладке и отписывается", () => {
    const store = createFavoritesStore({ storage: new FakeStorage() });
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.toggle("a");
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    store.toggle("b");
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("подхватывает изменения из другой вкладки по событию storage", () => {
    const storage = new FakeStorage();
    const events = new FakeWindow();
    const store = createFavoritesStore({ storage, events });
    const listener = vi.fn();
    store.subscribe(listener);

    // Другая вкладка записала список и прислала событие.
    storage.setItem(FAVORITES_KEY, '["x","y"]');
    events.emit(FAVORITES_KEY);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.getSnapshot()).toEqual(["x", "y"]);
  });

  it("игнорирует чужие ключи, но реагирует на полную очистку", () => {
    const events = new FakeWindow();
    const store = createFavoritesStore({ storage: new FakeStorage(), events });
    const listener = vi.fn();
    store.subscribe(listener);
    events.emit("other-key");
    expect(listener).not.toHaveBeenCalled();
    events.emit(null);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("подписывается на window один раз и снимает подписку с последним слушателем", () => {
    const events = new FakeWindow();
    const store = createFavoritesStore({ storage: new FakeStorage(), events });
    const off1 = store.subscribe(() => {});
    const off2 = store.subscribe(() => {});
    expect(events.listenerCount).toBe(1);
    off1();
    expect(events.listenerCount).toBe(1);
    off2();
    expect(events.listenerCount).toBe(0);
  });

  it("повреждённые данные в хранилище дают пустой список", () => {
    const storage = new FakeStorage();
    storage.setItem(FAVORITES_KEY, "{oops");
    expect(createFavoritesStore({ storage }).getSnapshot()).toEqual([]);
  });

  it("если localStorage бросает исключения, список живёт в памяти вкладки", () => {
    const broken = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("denied");
      },
    };
    const store = createFavoritesStore({ storage: broken });
    expect(store.getSnapshot()).toEqual([]);
    store.toggle("a");
    expect(store.getSnapshot()).toEqual(["a"]);
  });
});
