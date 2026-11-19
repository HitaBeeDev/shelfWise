import { personalShelfKindSchema } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { PERSONAL_SHELF_COPY, reasonLabel } from "./personal-labels";

describe("personal shelf labels", () => {
  it("words every reason", () => {
    expect(reasonLabel({ type: "series", series: "Throne of Glass", position: 2 })).toBe(
      "Book 2 of Throne of Glass",
    );
    expect(reasonLabel({ type: "author", author: { slug: "a", name: "Sarah J. Maas" } })).toBe(
      "By Sarah J. Maas",
    );
    expect(reasonLabel({ type: "viewed", title: "Dune" })).toBe("Because you looked at Dune");
    expect(reasonLabel({ type: "liked", title: "Circe" })).toBe("Because you liked Circe");
    expect(reasonLabel({ type: "interest", genre: "Fantasy" })).toBe("Popular in Fantasy");
    expect(reasonLabel({ type: "recent" })).toBeNull();
  });

  it("has a heading for every shelf", () => {
    for (const kind of personalShelfKindSchema.options) {
      expect(PERSONAL_SHELF_COPY[kind].title).not.toBe("");
    }
  });
});
