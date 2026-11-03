import { buildBookDocument, contentHash } from "./book-document.js";

const book = {
  title: "Norwegian Wood",
  subtitle: null,
  authorNames: "Haruki Murakami, Jay Rubin",
  tags: ["japan", "coming of age", "love", "grief"],
  description: "A Tokyo student looks back on love and loss in the late 1960s.",
};

describe("buildBookDocument", () => {
  it("puts title, authors, subjects and description on their own lines", () => {
    expect(buildBookDocument(book)).toBe(
      [
        "Norwegian Wood",
        "by Haruki Murakami, Jay Rubin",
        "japan, coming of age, love, grief",
        "A Tokyo student looks back on love and loss in the late 1960s.",
      ].join("\n"),
    );
  });

  it("adds the subtitle and caps the subjects", () => {
    const doc = buildBookDocument({
      ...book,
      subtitle: "A Novel",
      tags: Array.from({ length: 12 }, (_, i) => `tag${i}`),
    });
    expect(doc.split("\n")[0]).toBe("Norwegian Wood: A Novel");
    expect(doc.split("\n")[2]?.split(", ")).toHaveLength(8);
  });

  it("cuts a long description at a sentence", () => {
    const sentence = "This sentence is exactly fifty characters long ok. ";
    const doc = buildBookDocument({ ...book, description: sentence.repeat(20) });
    const description = doc.split("\n")[3]!;
    expect(description.length).toBeLessThanOrEqual(600);
    expect(description.endsWith(".")).toBe(true);
  });

  it("skips empty parts", () => {
    expect(buildBookDocument({ ...book, authorNames: "", tags: [] }).split("\n")).toHaveLength(2);
  });
});

describe("contentHash", () => {
  it("changes when the document changes and only then", () => {
    const doc = buildBookDocument(book);
    expect(contentHash(doc)).toBe(contentHash(buildBookDocument({ ...book })));
    expect(contentHash(doc)).not.toBe(contentHash(buildBookDocument({ ...book, title: "Wood" })));
    expect(contentHash(doc)).toMatch(/^[0-9a-f]{64}$/);
  });
});
