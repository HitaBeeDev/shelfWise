import { genreOf } from "./subjects.js";

describe("genreOf", () => {
  it("takes the first shop genre the subjects name", () => {
    expect(genreOf(["Fiction", "Fantasy", "Romance"], null)).toBe("fantasy");
    expect(genreOf(["Kriminalroman"], null)).toBe("mystery");
  });
  it("falls back to the genre browsed, then to fiction for a novel, else none", () => {
    expect(genreOf(["Friendship"], "fiction")).toBe("fiction");
    expect(genreOf(["Friendship", "Young adult fiction"], null)).toBe("fiction");
    expect(genreOf(["Cooking"], null)).toBeNull();
  });
});
