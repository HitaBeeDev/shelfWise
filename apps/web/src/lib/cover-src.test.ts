import { describe, expect, it } from "vitest";

import { coverSrc } from "./cover-src";

describe("coverSrc", () => {
  it("serves Open Library covers from our own route", () => {
    expect(coverSrc("https://covers.openlibrary.org/b/id/15138983-L.jpg")).toBe(
      "/api/covers/15138983-L.jpg",
    );
  });

  it("leaves other images and missing covers alone", () => {
    const upload = "https://res.cloudinary.com/demo/image/upload/cover.jpg";
    expect(coverSrc(upload)).toBe(upload);
    expect(coverSrc(null)).toBeNull();
  });
});
