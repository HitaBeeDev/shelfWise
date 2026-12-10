import { describe, expect, it } from "vitest";

import { parsePageParam } from "./page-param";

describe("page search param", () => {
  it("keeps a positive whole number", () => {
    expect(parsePageParam("3")).toBe(3);
    expect(parsePageParam(["2", "5"])).toBe(2);
  });

  it("falls back to the first page", () => {
    for (const value of [undefined, "", "0", "-1", "1.5", "abc", []]) {
      expect(parsePageParam(value)).toBe(1);
    }
  });
});
