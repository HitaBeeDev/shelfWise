import { describe, expect, it } from "vitest";

import { mergePresence } from "./merge-presence";
import type { Shown } from "./shown.types";

const shown = (...ids: string[]): Shown<{ id: string }>[] =>
  ids.map((id) => ({ item: { id }, leaving: false }));

describe("mergePresence", () => {
  it("keeps a removed item at its old place, marked leaving", () => {
    expect(mergePresence(shown("a", "b", "c"), [{ id: "a" }, { id: "c" }])).toEqual([
      { item: { id: "a" }, leaving: false },
      { item: { id: "b" }, leaving: true },
      { item: { id: "c" }, leaving: false },
    ]);
  });

  it("follows the server's new order and adds new items", () => {
    expect(mergePresence(shown("a", "b"), [{ id: "b" }, { id: "a" }, { id: "n" }])).toEqual(
      shown("b", "a", "n"),
    );
  });

  it("keeps a removed last item at the end", () => {
    expect(mergePresence(shown("a"), [])).toEqual([{ item: { id: "a" }, leaving: true }]);
  });
});
