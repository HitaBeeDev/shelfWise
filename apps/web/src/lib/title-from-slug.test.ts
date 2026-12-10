import { describe, expect, it } from "vitest";

import { titleFromSlug } from "./title-from-slug";

describe("titleFromSlug", () => {
  it("capitalises the first letter and turns dashes into spaces", () => {
    expect(titleFromSlug("science-fiction")).toBe("Science fiction");
    expect(titleFromSlug("poetry")).toBe("Poetry");
    expect(titleFromSlug("")).toBe("");
  });
});
