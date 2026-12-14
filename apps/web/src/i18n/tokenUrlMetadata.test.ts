import { describe, expect, it } from "vitest";

import { tokenUrlMetadata } from "./tokenUrlMetadata";

describe("tokenUrlMetadata", () => {
  it("keeps token pages out of the index and the Referer header", async () => {
    const metadata = await tokenUrlMetadata("signin.meta")({
      params: Promise.resolve({ lang: "en" }),
    });
    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(metadata.referrer).toBe("no-referrer");
    expect(metadata.title).not.toBe("signin.meta");
  });
});
