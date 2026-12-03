import { coverImageUrl, isFlaggedCover } from "@shelfwise/shared";

describe("cover review", () => {
  it("shows no image for a flagged cover, so the typographic cover stands in", () => {
    expect(isFlaggedCover(15288049)).toBe(true);
    expect(coverImageUrl({ coverUrl: null, coverId: 15288049 })).toBeNull();
    expect(coverImageUrl({ coverUrl: null, coverId: 42 })).toContain("/b/id/42-");
    expect(isFlaggedCover(null)).toBe(false);
  });
});
