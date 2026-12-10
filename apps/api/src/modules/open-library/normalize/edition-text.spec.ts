import { normalizeResult } from "../normalize.js";
import { textLanguage } from "./edition-text.js";
import { details, doc, options } from "./sunrise.fixture.js";

describe("normalizeResult: authors", () => {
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
