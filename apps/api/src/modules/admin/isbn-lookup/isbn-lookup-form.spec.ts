import { isbnLookupResponseSchema } from "@shelfwise/shared";

import { descriptionOf } from "../../open-library/normalize/edition-text.js";
import { toIsbn13, toLookup } from "./isbn-lookup-form.js";

describe("ISBN lookup mapping", () => {
  it("reads ISBN-13 and ISBN-10, with dashes or spaces; rejects a wrong check digit", () => {
    expect(toIsbn13("978-0-14-018585-0")).toBe("9780140185850");
    expect(toIsbn13("3 423 71758 0")).toBe("9783423717588");
    expect(toIsbn13("9780140185851")).toBeNull();
    expect(toIsbn13("hello")).toBeNull();
  });

  it("maps Open Library's details onto the form's fields", () => {
    const result = toLookup(
      {
        title: "We",
        subtitle: "A novel",
        number_of_pages: 226,
        publish_date: "March 1993",
        publishers: ["Penguin Books", "Other"],
        covers: [-1, 8231856],
      },
      "A dystopian novel.",
      ["Yevgeny Zamyatin"],
    );
    expect(isbnLookupResponseSchema.parse(result)).toEqual({
      title: "We",
      subtitle: "A novel",
      pages: 226,
      publishedYear: 1993,
      publisher: "Penguin Books",
      coverId: 8231856,
      authorNames: ["Yevgeny Zamyatin"],
      description: "A dystopian novel.",
    });
  });

  it("leaves out what the form would reject instead of failing the lookup", () => {
    const result = toLookup(
      { title: "", number_of_pages: 99_999, publish_date: "n.d.", publishers: [42], covers: "x" },
      undefined,
      [],
    );
    expect(result).toEqual({ authorNames: [] });
    expect(isbnLookupResponseSchema.safeParse(result).success).toBe(true);
  });

  it("cleans Open Library's description markup", () => {
    expect(
      descriptionOf({
        type: "/type/text",
        value:
          "Winston Smith rebels. ([source][1])\r\n\r\n----------\nSee also: [1984 film][2]\n\n[1]: https://x\n[2]: https://y",
      }),
    ).toBe("Winston Smith rebels.");
    expect(descriptionOf("Plain text.\n\n[1]: https://example.org")).toBe("Plain text.");
    expect(descriptionOf(null)).toBeUndefined();
    expect(descriptionOf({ value: "   " })).toBeUndefined();
  });
});
