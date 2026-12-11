import { describe, expect, it } from "vitest";

import { type FacetOption } from "./FacetPicker.types";
import { visibleFacetOptions } from "./visible-facet-options";

const authors: FacetOption[] = [
  { value: "a", label: "Margaret Atwood", count: 3 },
  { value: "b", label: "Michael Ende", count: 9 },
  { value: "c", label: "Ursula K. Le Guin", count: 5 },
  { value: "d", label: "Jürgen Möller", count: 1 },
];

describe("visibleFacetOptions", () => {
  it("shows the ones with the most books before anything is typed", () => {
    expect(visibleFacetOptions(authors, "", 2).map((o) => o.value)).toEqual(["b", "c"]);
  });

  it("matches the start of any word, ignoring case and accents, A–Z as given", () => {
    expect(visibleFacetOptions(authors, "m").map((o) => o.value)).toEqual(["a", "b", "d"]);
    expect(visibleFacetOptions(authors, "guin").map((o) => o.value)).toEqual(["c"]);
    expect(visibleFacetOptions(authors, "le guin").map((o) => o.value)).toEqual(["c"]);
    expect(visibleFacetOptions(authors, "jurgen").map((o) => o.value)).toEqual(["d"]);
    expect(visibleFacetOptions(authors, "twood")).toEqual([]);
  });
});
