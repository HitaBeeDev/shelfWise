import { parseQuery } from "../parse-query.js";

describe("parseQuery: author", () => {
  it.each([
    ["by Murakami", "Murakami"],
    ["von Murakami", "Murakami"],
    ["something by Murakmi under €15", "Murakmi"],
    ["novels by Haruki Murakami in English", "Haruki Murakami"],
    ["Krimis von Friedrich Dürrenmatt", "Friedrich Dürrenmatt"],
  ])("%s → %s, as typed", (q, author) => {
    expect(parseQuery(q).authorText).toBe(author);
  });

  it.each(["a novel by the sea", "ein Roman von heute über Liebe"])(
    "doesn't read %s as an author",
    (q) => {
      expect(parseQuery(q).authorText).toBeUndefined();
    },
  );
});

describe("parseQuery: like X", () => {
  it.each([
    ["like The Hobbit", "The Hobbit", ""],
    ["books like The Hobbit but for adults", "The Hobbit", "for adults"],
    ["similar to Dune", "Dune", ""],
    ["wie Der Hobbit", "Der Hobbit", ""],
    ["Bücher wie Der Name der Rose auf Deutsch", "Der Name der Rose", ""],
    ["something like Gone Girl in German under €12", "Gone Girl", ""],
    ["like the hobbit by Tolkien", "the hobbit", ""],
    ["ähnlich wie Momo, aber kürzer", "Momo", ""],
    ["like It", "It", ""], // Stephen King: capitalised, a title
    ["wie Es", "Es", ""],
  ])("%s → like %j, leaving %j", (q, title, rest) => {
    const parse = parseQuery(q);
    expect(parse.likeText).toBe(title);
    expect(parse.semanticText).toBe(rest);
  });

  it("keeps the other constraints around the title", () => {
    expect(parseQuery("something like Gone Girl in German under €12").hard).toEqual({
      priceMaxCents: 1199,
      language: "de",
    });
    expect(parseQuery("like the hobbit by Tolkien").authorText).toBe("Tolkien");
  });

  it.each([
    "I'd like a short book about the sea",
    "wie man Brot backt",
    "books like these",
    "a story I would like to read",
    "something like it but shorter",
    "a book like that one",
  ])("doesn't read %j as a title", (q) => {
    expect(parseQuery(q).likeText).toBeUndefined();
  });
});
