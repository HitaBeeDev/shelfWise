import type { Author, ProductSummary, SeriesDetail } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { SITE_URL } from "@/lib/env";

import { authorGraph } from "./AuthorJsonLd";
import { seriesGraph } from "./SeriesJsonLd";

describe("authorGraph", () => {
  const author: Author = {
    id: "1",
    slug: "ursula-k-le-guin",
    name: "Ursula K. Le Guin",
    openLibraryKey: "OL30241A",
    bio: "American author.",
    photo: {
      url: "https://upload.wikimedia.org/x.jpg",
      width: 400,
      height: 500,
      credit: "Jane Doe",
      licence: "CC BY-SA 4.0",
      licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:X.jpg",
    },
  };

  it("is a ProfilePage about the Person, with portrait credit and Open Library", () => {
    const graph = authorGraph(author, "en");
    expect(graph["@type"]).toBe("ProfilePage");
    expect(graph.mainEntity).toMatchObject({
      "@type": "Person",
      name: "Ursula K. Le Guin",
      url: `${SITE_URL}/authors/ursula-k-le-guin`,
      description: "American author.",
      image: {
        contentUrl: "https://upload.wikimedia.org/x.jpg",
        creditText: "Jane Doe",
        license: "https://creativecommons.org/licenses/by-sa/4.0/",
        acquireLicensePage: "https://commons.wikimedia.org/wiki/File:X.jpg",
      },
      sameAs: ["https://openlibrary.org/authors/OL30241A"],
    });
  });

  it("leaves out what isn't known, and keys that aren't Open Library ids", () => {
    const graph = authorGraph(
      { ...author, bio: null, photo: null, openLibraryKey: "name:x" },
      "de",
    );
    expect(graph.mainEntity).not.toHaveProperty("description");
    expect(graph.mainEntity).not.toHaveProperty("image");
    expect(graph.mainEntity).not.toHaveProperty("sameAs");
    expect(graph.url).toBe(`${SITE_URL}/de/authors/ursula-k-le-guin`);
  });
});

describe("seriesGraph", () => {
  const book = (slug: string) => ({ slug, authorNames: "Ursula K. Le Guin" }) as ProductSummary;
  const series = {
    slug: "earthsea",
    name: "Earthsea",
    volumes: [
      {
        workId: "w1",
        title: "A Wizard of Earthsea",
        position: 1,
        readingPosition: null,
        books: [book("wizard")],
      },
      {
        workId: "w2",
        title: "The Tombs of Atuan",
        position: 2,
        readingPosition: null,
        books: [book("tombs")],
      },
    ],
    missing: [3],
    hasReadingOrder: false,
    boxSets: [],
    companions: [],
  } as SeriesDetail;

  it("is a BookSeries with its numbered volumes", () => {
    expect(seriesGraph(series, "en")).toEqual({
      "@context": "https://schema.org",
      "@type": "BookSeries",
      name: "Earthsea",
      url: `${SITE_URL}/series/earthsea`,
      hasPart: [
        {
          "@type": "Book",
          name: "A Wizard of Earthsea",
          position: 1,
          url: `${SITE_URL}/book/wizard`,
        },
        { "@type": "Book", name: "The Tombs of Atuan", position: 2, url: `${SITE_URL}/book/tombs` },
      ],
    });
  });
});
