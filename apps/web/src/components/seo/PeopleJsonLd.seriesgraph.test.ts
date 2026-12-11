import type { ProductSummary, SeriesDetail } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { SITE_URL } from "@/lib/env";

import { seriesGraph } from "./SeriesJsonLd/series-graph";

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
