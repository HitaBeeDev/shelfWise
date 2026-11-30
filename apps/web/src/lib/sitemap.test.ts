import { describe, expect, it } from "vitest";

import { buildSitemap } from "./sitemap";

const SITE = "https://shop.example";
const genre = (slug: string, children: { slug: string }[] = []) => ({
  id: slug,
  slug,
  name: slug,
  parentId: null,
  bookCount: 1,
  children: children.map((c) => ({ ...c, id: c.slug, name: c.slug, parentId: slug, bookCount: 1 })),
});

describe("buildSitemap", () => {
  const map = buildSitemap(
    SITE,
    {
      books: [{ slug: "good-omens", updatedAt: "2026-11-05T00:00:00.000Z" }],
      authors: [{ slug: "neil-gaiman", updatedAt: "2026-11-05T00:00:00.000Z" }],
      series: [{ slug: "discworld", updatedAt: "2026-11-01T00:00:00.000Z" }],
    },
    [genre("fiction", [{ slug: "mystery" }])],
    { items: [{ slug: "winter-reads" }] } as never,
  );
  const urls = map.map((e) => e.url);

  it("lists every page in English (unprefixed) and German (/de)", () => {
    for (const path of [
      "/books/fiction",
      "/books/mystery",
      "/collections/winter-reads",
      "/book/good-omens",
      "/authors/neil-gaiman",
      "/series/discworld",
      "/prices",
    ]) {
      expect(urls).toContain(`${SITE}${path}`);
      expect(urls).toContain(`${SITE}/de${path}`);
    }
    expect(urls).toContain(SITE + "/");
    expect(urls).toContain(`${SITE}/de`);
  });

  it("pairs both languages with hreflang, English as x-default", () => {
    const de = map.find((e) => e.url === `${SITE}/de/book/good-omens`);
    expect(de?.alternates?.languages).toEqual({
      en: `${SITE}/book/good-omens`,
      de: `${SITE}/de/book/good-omens`,
      "x-default": `${SITE}/book/good-omens`,
    });
    expect(de?.lastModified).toBe("2026-11-05T00:00:00.000Z");
  });

  it("leaves out private and endless pages", () => {
    expect(urls.some((u) => /\/(search|cart|checkout|account|auth|admin)\b/.test(u))).toBe(false);
  });
});
