import { publicName } from "./review-view.js";

describe("publicName", () => {
  it.each([
    ["Anna Klein", "Anna K."],
    ["Anna Katharina klein", "Anna K."],
    ["  Cher  ", "Cher"],
  ])("%s → %s", (name, expected) => expect(publicName(name)).toBe(expected));
});
