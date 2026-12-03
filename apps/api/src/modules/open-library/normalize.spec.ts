import { type EditionDetails, normalizeResult, type SearchDoc, textLanguage } from "./normalize.js";

/** "Sunrise on the Reaping" in German, as Open Library returned it on 2026-12-03. */
const doc: SearchDoc = {
  key: "/works/OL40232613W",
  title: "Sunrise on the Reaping",
  author_name: ["Suzanne Collins"],
  author_key: ["OL1394359A"],
  first_publish_year: 2025,
  subject: ["Dystopias", "Fiction", "Survival"],
  readinglog_count: 1203,
  editions: {
    docs: [
      {
        key: "/books/OL57655467M",
        title: "Der Tag bricht an",
        isbn: ["3751207163", "9783751207164"],
        language: ["ger"],
        publisher: ["Oetinger"],
        publish_date: ["2025-03-18"],
        cover_i: 15142170,
      },
    ],
  },
};
const details: EditionDetails = {
  title: "Der Tag bricht an",
  physical_format: "Hardcover",
  number_of_pages: 464,
  publish_date: "2025-03-18",
  publishers: ["Oetinger"],
  languages: [{ key: "/languages/ger" }],
  covers: [15142170],
};
const options = { language: "de" as const, genre: null, thisYear: 2026 };

describe("normalizeResult", () => {
  it("keeps a German edition with its own title, ISBN, cover, pages and dates", () => {
    const result = normalizeResult(doc, details, options);
    expect(result.ok).toBe(true);
    expect(result.ok && result.book).toMatchObject({
      workKey: "OL40232613W",
      editionKey: "OL57655467M",
      isbn: "9783751207164",
      title: "Der Tag bricht an",
      workTitle: "Sunrise on the Reaping",
      authors: [{ name: "Suzanne Collins", key: "OL1394359A" }],
      language: "de",
      format: "HARDCOVER",
      pages: 464,
      firstPublishedYear: 2025,
      publishedYear: 2025,
      publisher: "Oetinger",
      coverId: 15142170,
      genre: "science-fiction",
      readers: 1203,
    });
  });

  const reason = (d: SearchDoc, e: EditionDetails | undefined) => {
    const result = normalizeResult(d, e, options);
    return result.ok ? null : result.reason;
  };
  const withEdition = (
    patch: Partial<NonNullable<NonNullable<SearchDoc["editions"]>["docs"]>[number]>,
  ) => ({
    ...doc,
    editions: { docs: [{ ...doc.editions!.docs![0]!, ...patch }] },
  });

  it("rejects instead of guessing what the edition doesn't state", () => {
    expect(reason(doc, { ...details, physical_format: undefined })).toBe("format not stated");
    expect(reason(doc, { ...details, physical_format: "eBook epub" })).toBe(
      "not a print edition (eBook epub)",
    );
    expect(reason(doc, { ...details, number_of_pages: undefined })).toBe("page count not stated");
    expect(reason(doc, { ...details, publishers: [] })).toBeNull(); // the search index names it
    expect(reason(withEdition({ publisher: [] }), { ...details, publishers: [] })).toBe(
      "no publisher",
    );
    expect(reason(doc, undefined)).toBe("edition record unavailable");
  });

  it("rejects an edition in another language than the shelf's", () => {
    expect(reason(doc, { ...details, languages: [{ key: "/languages/eng" }] })).toBe(
      "edition is in en, not de",
    );
    expect(
      reason(doc, {
        ...details,
        languages: [{ key: "/languages/ger" }, { key: "/languages/ita" }],
      }),
    ).toBe("not an English or German edition");
  });

  it("uses only the edition's own cover", () => {
    expect(reason(withEdition({ cover_i: undefined }), { ...details, covers: [] })).toBe(
      "no edition cover",
    );
  });

  it("passes over a cover taken out after review for another of the edition's own", () => {
    const flagged = normalizeResult(
      withEdition({ cover_i: 15288049 }),
      {
        ...details,
        covers: [15288049, 42],
      },
      options,
    );
    expect(flagged.ok && flagged.book.coverId).toBe(42);
    // No other cover: the record's is kept (never shown, coverImageUrl) and the book stays.
    const only = normalizeResult(
      withEdition({ cover_i: 15288049 }),
      {
        ...details,
        covers: [15288049],
      },
      options,
    );
    expect(only.ok && only.book.coverId).toBe(15288049);
  });

  it("keeps first publication and edition dates apart, and rejects impossible ones", () => {
    const reprint = normalizeResult(
      { ...doc, first_publish_year: 1847 },
      { ...details, publish_date: "2024" },
      options,
    );
    expect(reprint.ok && [reprint.book.firstPublishedYear, reprint.book.publishedYear]).toEqual([
      1847, 2024,
    ]);
    expect(reason({ ...doc, first_publish_year: 2025 }, { ...details, publish_date: "2019" })).toBe(
      "edition dated before the work",
    );
    expect(reason(doc, { ...details, publish_date: "2031" })).toBe("edition dated 2031");
  });

  it("rejects study guides, vocabulary editions and box sets", () => {
    expect(reason(doc, { ...details, title: "Summary of Sunrise on the Reaping" })).toBe(
      "summary only",
    );
    expect(reason(doc, { ...details, publishers: ["ICON Classics"] })).toBe(
      "study-edition imprint",
    );
    expect(reason(doc, { ...details, title: "Die Tribute von Panem 1-4 Box Set" })).toBe("box set");
  });

  it("credits the edition's own authors, not everyone on any edition of the work", () => {
    const result = normalizeResult(
      { ...doc, author_name: ["Leigh Bardugo", "LitJoy"], author_key: ["OL7037642A", "OL1A"] },
      { ...details, authors: [{ key: "/authors/OL7037642A", name: "Leigh Bardugo" }] },
      options,
    );
    expect(result.ok && result.book.authors).toEqual([
      { name: "Leigh Bardugo", key: "OL7037642A" },
    ]);
  });

  it("keeps the work's clean names when the edition record's are wrong", () => {
    const result = normalizeResult(
      { ...doc, author_name: ["Ana Huang"], author_key: ["OL9180803A"] },
      { ...details, authors: [{ key: "/authors/OL4782813A", name: "A. H" }] },
      options,
    );
    expect(result.ok && result.book.authors).toEqual([{ name: "Ana Huang", key: "OL9180803A" }]);
  });

  it("requires a valid ISBN-13 and an author", () => {
    expect(reason(withEdition({ isbn: ["9783751207165"] }), details)).toBe("no ISBN-13");
    expect(reason({ ...doc, author_name: [] }, details)).toBe("no author");
  });
});

describe("textLanguage", () => {
  it("tells an English blurb from a German one", () => {
    expect(
      textLanguage(
        "The first year is when some of us lose our lives. The second year is when the rest of us lose our humanity, and the war is coming for her.",
      ),
    ).toBe("en");
    expect(
      textLanguage(
        "Das erste Jahr ist das, in dem einige von uns ihr Leben verlieren. Das zweite Jahr ist das, in dem der Rest von uns die Menschlichkeit verliert, und der Krieg kommt auch zu ihr.",
      ),
    ).toBe("de");
    expect(textLanguage("Fourth Wing")).toBeNull();
  });
});
