import { toPrefixTsQuery } from "./keyword-text.js";

describe("toPrefixTsQuery", () => {
  it.each([
    ["cozy set in winter", "cozy:* | winter:*"],
    ["gemütlicher Krimi im Winter", "gemütlicher:* | krimi:* | winter:*"],
    ["Murakami Murakami", "murakami:*"],
    ["Der Name der Rose", "name:* | rose:*"],
    // Both languages drop their filler words, so EN and DE versions stay comparable.
    ["über den Krieg und seine Folgen", "krieg:* | folgen:*"],
    ["about friendship and how they grow up", "friendship:* | grow:*"],
    ["lustiges Buch für den Strand", "lustiges:* | strand:*"],
    ["a funny book for the beach", "funny:* | beach:*"],
  ])("%s → %s", (text, query) => {
    expect(toPrefixTsQuery(text)).toBe(query);
  });

  it("keeps only letters and digits, so nothing can break to_tsquery()", () => {
    expect(toPrefixTsQuery("winter') | !& :* <-> 'x")).toBe("winter:*");
  });

  it.each(["", "in the", "a", "!!!"])("is null when nothing is left: %j", (text) => {
    expect(toPrefixTsQuery(text)).toBeNull();
  });
});
