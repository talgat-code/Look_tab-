import { describe, expect, it } from "vitest";
import { plural } from "./plural";

const forms = ["вещь", "вещи", "вещей"] as const;

describe("plural", () => {
  it.each([
    [0, "вещей"],
    [1, "вещь"],
    [2, "вещи"],
    [4, "вещи"],
    [5, "вещей"],
    [11, "вещей"],
    [12, "вещей"],
    [14, "вещей"],
    [21, "вещь"],
    [22, "вещи"],
    [25, "вещей"],
    [101, "вещь"],
    [111, "вещей"],
  ])("%i → %s", (count, expected) => {
    expect(plural(count, forms)).toBe(expected);
  });
});
