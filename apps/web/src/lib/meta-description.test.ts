import { describe, expect, it } from "vitest";

import { metaDescription } from "./meta-description";

describe("metaDescription", () => {
  it("keeps short text and drops empty text", () => {
    expect(metaDescription("A short blurb.")).toBe("A short blurb.");
    expect(metaDescription("")).toBeUndefined();
  });

  it("cuts long text to 160 characters with an ellipsis", () => {
    const cut = metaDescription("x".repeat(200));
    expect(cut).toHaveLength(158);
    expect(cut?.endsWith("…")).toBe(true);
    expect(metaDescription("y".repeat(160))).toBe("y".repeat(160));
  });
});
