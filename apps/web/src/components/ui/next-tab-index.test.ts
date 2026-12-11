import { expect, it } from "vitest";

import { nextTabIndex } from "./next-tab-index";

it("moves with the arrow keys and wraps at both ends", () => {
  expect(nextTabIndex("ArrowRight", 0, 3)).toBe(1);
  expect(nextTabIndex("ArrowRight", 2, 3)).toBe(0);
  expect(nextTabIndex("ArrowLeft", 1, 3)).toBe(0);
  expect(nextTabIndex("ArrowLeft", 0, 3)).toBe(2);
});

it("jumps to the first and last tab with Home and End", () => {
  expect(nextTabIndex("Home", 2, 3)).toBe(0);
  expect(nextTabIndex("End", 0, 3)).toBe(2);
});

it("ignores every other key", () => {
  expect(nextTabIndex("Enter", 1, 3)).toBeNull();
});
