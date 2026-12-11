import { expect, it } from "vitest";

import { pickStarters } from "./pick-starters";

const w = (slug: string, photo = false) => ({ slug, photo: photo ? {} : null });

it("turns daily through the pool and puts writers with portraits first", () => {
  const ranked = [w("a"), w("b", true), w("c"), w("d")];
  expect(pickStarters(ranked, 0, 3).map((x) => x.slug)).toEqual(["b", "a", "c"]);
  expect(pickStarters(ranked, 2, 3).map((x) => x.slug)).toEqual(["b", "c", "d"]);
  expect(pickStarters([], 5)).toEqual([]);
});
