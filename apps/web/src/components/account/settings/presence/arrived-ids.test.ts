import { expect, it } from "vitest";

import { arrivedIds } from "./arrived-ids";

const shown = (...ids: string[]) => ids.map((id) => ({ item: { id }, leaving: false }));

it("lists only the ids that were not shown before", () => {
  expect(arrivedIds(shown("a", "b"), [{ id: "b" }, { id: "n" }, { id: "a" }])).toEqual(
    new Set(["n"]),
  );
});

it("counts a leaving item as already shown", () => {
  const previous = [{ item: { id: "a" }, leaving: true }];
  expect(arrivedIds(previous, [{ id: "a" }])).toEqual(new Set());
});
