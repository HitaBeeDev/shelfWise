import type { Author } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { SITE_URL } from "@/lib/env";

import { authorGraph } from "./AuthorJsonLd/author-graph";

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
