import { describe, expect, it } from "vitest";
import { diffLists, firstSyncPatch, isEmptyDiff, mergeDiffs } from "./sync";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
const C = "00000000-0000-4000-8000-00000000000c";

describe("синхронизация аккаунта", () => {
  it("diff: добавленные и убранные, старые id моков игнорируются", () => {
    expect(diffLists([A, "p-001"], [B, A, "p-002"])).toEqual({ add: [B], remove: [] });
    expect(diffLists([A, B], [B])).toEqual({ add: [], remove: [A] });
  });

  it("очередь: добавить и сразу убрать — ничего не отправлять", () => {
    const merged = mergeDiffs({ add: [A], remove: [] }, { add: [], remove: [A] });
    expect(isEmptyDiff(merged)).toBe(true);
    expect(mergeDiffs({ add: [], remove: [B] }, { add: [B, C], remove: [] })).toEqual({
      add: [C],
      remove: [],
    });
  });

  it("первый вход: локальное избранное добавляется, размер — только если в профиле пусто", () => {
    expect(
      firstSyncPatch(
        { favorites: [A, B, "p-001"], mySizes: ["M"] },
        { favorites: [B], mySizes: [] },
      ),
    ).toEqual({ favorites: { add: [A], remove: [] }, mySizes: ["M"] });
    expect(
      firstSyncPatch({ favorites: [B], mySizes: ["M"] }, { favorites: [B], mySizes: ["L"] }),
    ).toEqual({});
  });
});
