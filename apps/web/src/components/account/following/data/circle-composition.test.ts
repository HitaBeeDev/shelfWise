import { expect, it } from "vitest";

import { circleComposition } from "./circle-composition";

it("sets three as profiles, up to twelve as a directory, more as a list", () => {
  expect([1, 3, 4, 12, 13].map(circleComposition)).toEqual([
    "profiles",
    "profiles",
    "directory",
    "directory",
    "list",
  ]);
});
