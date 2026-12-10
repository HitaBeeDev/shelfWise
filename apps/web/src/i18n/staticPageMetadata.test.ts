import { describe, expect, it } from "vitest";

import { staticPageMetadata } from "./staticPageMetadata";

describe("staticPageMetadata", () => {
  it("translates the title and description for a public page", async () => {
    const metadata = await staticPageMetadata(
      "/books",
      "catalog.meta.title",
      "catalog.meta.description",
    )({ params: Promise.resolve({ lang: "en" }) });
    expect(metadata.title).not.toBe("catalog.meta.title");
    expect(metadata.description).not.toBe("catalog.meta.description");
    expect(metadata.robots).toBeUndefined();
  });
});
