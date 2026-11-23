import { townsFrom } from "./places.source.js";

/** Shapes as OpenPLZ answered on 2026-11-23. */
describe("townsFrom (OpenPLZ localities → town names)", () => {
  it("Germany: the locality names, unique, in order", () => {
    expect(
      townsFrom(
        [
          { name: "Frauendorf", municipality: { name: "Frauendorf" } },
          { name: "Grünewald", municipality: { name: "Grünewald" } },
          { name: "Frauendorf", municipality: { name: "Frauendorf" } },
        ],
        "DE",
      ),
    ).toEqual(["Frauendorf", "Grünewald"]);
  });

  it("Austria: without the district after the comma, plus the municipality", () => {
    expect(
      townsFrom(
        [
          { name: "Wien, Innere Stadt", municipality: { name: "Wien" } },
          { name: "Wien, Innere Stadt", municipality: { name: "Wien" } },
        ],
        "AT",
      ),
    ).toEqual(["Wien"]);
    expect(townsFrom([{ name: "Gnigl", municipality: { name: "Salzburg" } }], "AT")).toEqual([
      "Gnigl",
      "Salzburg",
    ]);
  });

  it("ignores odd entries and keeps at most 10", () => {
    expect(townsFrom([{ name: 42 }, {}, { name: "" }], "CH")).toEqual([]);
    const many = Array.from({ length: 15 }, (_, i) => ({ name: `Ort ${i}` }));
    expect(townsFrom(many, "DE")).toHaveLength(10);
  });
});
