import type { CacheInvalidationService } from "../../../cache/cache-invalidation.service.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import type { PrismaService } from "../../../prisma/prisma.service.js";
import type { LiveBookEnricher } from "../../open-library/live-catalog/live-book-enricher.service.js";
import { BookDetailService } from "./book-detail.service.js";
import { bookDetailRow, detailEdition } from "./book-detail-row.fixture.js";

describe("book detail", () => {
  const findFirst = vi.fn<(args: Prisma.ProductFindFirstArgs) => Promise<unknown>>();
  // Live discovery off: no Open Library enrichment before the lookup.
  const service = new BookDetailService(
    { product: { findFirst } } as unknown as PrismaService,
    { enabled: false } as LiveBookEnricher,
    {} as CacheInvalidationService,
  );
  beforeEach(() => vi.resetAllMocks());

  it("looks up active books only and 404s otherwise", async () => {
    findFirst.mockResolvedValue(null);
    await expect(service.get("hidden")).rejects.toMatchObject({ status: 404 });
    expect(findFirst.mock.calls[0]![0].where).toEqual({ slug: "hidden", isActive: true });
  });

  it("returns the work and other editions without this one", async () => {
    const date = new Date("2026-01-02T03:04:05.000Z");
    findFirst.mockResolvedValue(bookDetailRow(date));
    const book = await service.get("book-a");
    expect(book).toMatchObject({
      id: "a",
      coverUrl: "https://example.com/c.jpg",
      createdAt: "2026-01-02T03:04:05.000Z",
      work: { id: "w", title: "W", openLibraryKey: null, firstPublishedYear: null },
      otherEditions: [detailEdition("b")],
      // Edition details: the three size columns become one object.
      editionFeatures: ["largePrint"],
      dimensions: { heightMm: 210, widthMm: 135, depthMm: 30 },
      weightGrams: 480,
      readingAgeMin: null,
      tableOfContents: [
        { level: 0, label: "I", title: "An Unexpected Party", page: "1" },
        { level: 0, label: "II", title: "Roast Mutton", page: "25" },
      ],
      editorialReviews: [{ quote: "Gripping.", source: "The Guardian", url: null }],
      // The work's awards, on the book; not inside `work`.
      awards: [{ name: "Hugo Award for Best Novel", result: "won", year: 1986 }],
    });
    expect(book.work).not.toHaveProperty("awards");
    expect(book).not.toHaveProperty("heightMm");
    expect(book).not.toHaveProperty("images");
    expect(book.work).not.toHaveProperty("editions");
  });
});
