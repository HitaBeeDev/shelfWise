import { describe, expect, it } from "vitest";

import { noIndexFollowMetadata } from "./noIndexFollowMetadata";

describe("noIndexFollowMetadata", () => {
  it("translates the title and keeps the page out of the index", async () => {
    const metadata = await noIndexFollowMetadata("forgot.meta")({
      params: Promise.resolve({ lang: "en" }),
    });
    expect(metadata.robots).toEqual({ index: false, follow: true });
    expect(typeof metadata.title).toBe("string");
    expect(metadata.title).not.toBe("forgot.meta");
  });
});
