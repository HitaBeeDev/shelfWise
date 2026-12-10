import { isbnLookupResponseSchema } from "@shelfwise/shared";

import { OpenLibraryUnavailableError } from "../src/modules/open-library/open-library-errors.js";
import { setup } from "./admin-tools.fixture.js";
import { testIsbn } from "./setup/isbn.js";

describe("admin tools (database) · isbn", () => {
  const { isbnKeys, api, openLibrary, requested } = setup();

  describe("GET /admin/isbn/:isbn", () => {
    /** A fresh valid ISBN per test, so the real Redis cache never answers from another run. */
    const fresh = () => {
      const isbn = testIsbn();
      isbnKeys.push(`isbn-lookup:v1:${isbn}`);
      return isbn;
    };
    const books = (isbn: string) => `/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=details`;
    const lookup = (isbn: string) => api().get(`/api/v1/admin/isbn/${isbn}`);

    it("★ fills the form from the edition, then answers from the cache", async () => {
      const isbn = fresh();
      openLibrary.set(books(isbn), {
        [`ISBN:${isbn}`]: {
          details: {
            title: "Kafka am Strand",
            number_of_pages: 640,
            publish_date: "2006",
            publishers: ["DuMont"],
            covers: [123],
            authors: [{ name: "Haruki Murakami" }],
            description: "Ein Roman.",
          },
        },
      });
      const first = isbnLookupResponseSchema.parse((await lookup(isbn).expect(200)).body);
      expect(first).toEqual({
        title: "Kafka am Strand",
        pages: 640,
        publishedYear: 2006,
        publisher: "DuMont",
        coverId: 123,
        authorNames: ["Haruki Murakami"],
        description: "Ein Roman.",
      });
      expect(requested).toEqual([books(isbn)]); // one request: nothing missing
      expect((await lookup(isbn).expect(200)).body).toEqual(first);
      expect(requested).toHaveLength(1); // cached
    });

    it("takes the description from the work and the authors from the search index when missing", async () => {
      const isbn = fresh();
      openLibrary.set(books(isbn), {
        [`ISBN:${isbn}`]: { details: { title: "1984", works: [{ key: "/works/OL1168083W" }] } },
      });
      openLibrary.set("/works/OL1168083W.json", { description: { value: "Big Brother." } });
      openLibrary.set(`/search.json?isbn=${isbn}&fields=author_name&limit=1`, {
        docs: [{ author_name: ["George Orwell"] }],
      });
      expect((await lookup(isbn).expect(200)).body).toEqual({
        title: "1984",
        authorNames: ["George Orwell"],
        description: "Big Brother.",
      });
      expect(requested).toHaveLength(3);
    });

    it("accepts an ISBN-10 with dashes", async () => {
      openLibrary.set(books("9783423717588"), {
        "ISBN:9783423717588": { details: { title: "Ein Buch", authors: [{ name: "A" }] } },
      });
      isbnKeys.push("isbn-lookup:v1:9783423717588");
      expect((await lookup("3-423-71758-0").expect(200)).body).toMatchObject({ title: "Ein Buch" });
    });

    it("★ 404 when Open Library has no such edition (and remembers it), 400 for a non-ISBN", async () => {
      const isbn = fresh();
      await lookup(isbn).expect(404); // the fake answers {} / null: unknown
      await lookup(isbn).expect(404);
      expect(requested).toEqual([books(isbn)]);
      await lookup("12345").expect(400);
      await lookup(`${isbn.slice(0, 12)}${(Number(isbn[12]) + 1) % 10}`).expect(400);
    });

    it("★ 502 when Open Library is down, and nothing cached, so a retry asks again", async () => {
      const isbn = fresh();
      openLibrary.set(books(isbn), new OpenLibraryUnavailableError("Open Library answered 503"));
      await lookup(isbn).expect(502);
      openLibrary.set(books(isbn), { [`ISBN:${isbn}`]: { details: { title: "Back" } } });
      expect((await lookup(isbn).expect(200)).body).toMatchObject({ title: "Back" });
    });
  });
});
