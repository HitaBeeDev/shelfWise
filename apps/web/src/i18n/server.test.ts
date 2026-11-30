import { describe, expect, it } from "vitest";

import { localeAlternates } from "./server";

describe("localeAlternates", () => {
  it("gives a German page its own canonical and both language versions", () => {
    expect(localeAlternates("/book/good-omens", "de")).toEqual({
      canonical: "/de/book/good-omens",
      languages: {
        en: "/book/good-omens",
        de: "/de/book/good-omens",
        "x-default": "/book/good-omens",
      },
    });
  });

  it("keeps English unprefixed, home included", () => {
    expect(localeAlternates("/", "en")).toEqual({
      canonical: "/",
      languages: { en: "/", de: "/de", "x-default": "/" },
    });
  });
});
