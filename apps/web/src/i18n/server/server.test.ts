import { describe, expect, it } from "vitest";

import { localeAlternates } from "./locale-alternates";
import { publicPageMetadata } from "./public-page-metadata";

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

describe("publicPageMetadata", () => {
  it("gives link previews the page's own title, URL and the share image in its language", () => {
    const meta = publicPageMetadata("/support", "de", {
      title: "Preise",
      description: "Alles zu Preisen",
    });
    expect(meta.openGraph).toMatchObject({
      siteName: "Shelfwise",
      locale: "de_DE",
      alternateLocale: ["en_IE"],
      title: "Preise",
      description: "Alles zu Preisen",
      url: "/de/support",
      images: [{ url: "/og/de.png", width: 1200, height: 630 }],
    });
    expect(meta.alternates?.canonical).toBe("/de/support");
  });
});
