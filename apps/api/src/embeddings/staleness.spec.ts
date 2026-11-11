import { buildBookDocument, contentHash } from "./book-document.js";
import { booksToEmbed } from "./staleness.js";

const KEY = "model@128";
const book = {
  id: "a",
  title: "Dune",
  subtitle: null,
  authorNames: "Frank Herbert",
  tags: ["desert planet"],
  description: "A boy and a desert planet.",
};
const hash = contentHash(buildBookDocument(book));

describe("booksToEmbed", () => {
  it("skips a book whose text and model are unchanged", () => {
    expect(booksToEmbed([book], new Map([["a", { contentHash: hash, model: KEY }]]), KEY)).toEqual(
      [],
    );
  });

  it.each([
    ["has no vector yet", new Map()],
    ["changed its text", new Map([["a", { contentHash: "0".repeat(64), model: KEY }]])],
    ["was embedded by another model", new Map([["a", { contentHash: hash, model: "old" }]])],
  ])("re-embeds a book that %s", (_why, stored) => {
    expect(booksToEmbed([book], stored, KEY)).toEqual([
      { id: "a", document: buildBookDocument(book), hash },
    ]);
  });

  it("re-embeds the whole catalog when the model key changes", () => {
    const books = ["a", "b", "c"].map((id) => ({ ...book, id }));
    const stored = new Map(books.map((b) => [b.id, { contentHash: hash, model: KEY }]));
    expect(booksToEmbed(books, stored, KEY)).toEqual([]);
    expect(booksToEmbed(books, stored, "new-model@128").map((t) => t.id)).toEqual(["a", "b", "c"]);
  });

  it("ignores changes outside the embedded text", () => {
    const stored = new Map([["a", { contentHash: hash, model: KEY }]]);
    // Price, stock, cover: not part of the document, so not a reason to re-embed.
    const repriced = { ...book, priceCents: 999, stock: 0, coverId: 1 };
    expect(booksToEmbed([repriced], stored, KEY)).toEqual([]);
  });
});
