import { describe, expect, it } from "vitest";

import { firstParam } from "./first-param";

describe("first search param value", () => {
  it("returns a single value as is", () => {
    expect(firstParam("a")).toBe("a");
    expect(firstParam(undefined)).toBeUndefined();
  });

  it("takes the first of repeated values", () => {
    expect(firstParam(["a", "b"])).toBe("a");
    expect(firstParam([])).toBeUndefined();
  });
});
