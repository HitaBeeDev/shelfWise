import { normalizeResult } from "../normalize.js";
import { details, doc, options, reason, withEdition } from "./sunrise.fixture.js";

describe("normalizeResult: what is kept", () => {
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

  it("uses only the edition's own cover", () => {
    expect(reason(withEdition({ cover_i: undefined }), { ...details, covers: [] })).toBe(
      "no edition cover",
    );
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
});
