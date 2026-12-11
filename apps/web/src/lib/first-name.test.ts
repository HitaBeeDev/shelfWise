import { expect, it } from "vitest";

import { firstName } from "./first-name";

it("greets by first name, or not at all", () => {
  expect(firstName("Rosa Lindqvist")).toBe("Rosa");
  expect(firstName("  ")).toBeNull();
  expect(firstName(undefined)).toBeNull();
});
