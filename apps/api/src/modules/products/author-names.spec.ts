import { authorNamesFrom } from "./author-names.js";

describe("authorNamesFrom", () => {
  it("joins names in position order", () => {
    expect(
      authorNamesFrom([
        { name: "Jay Rubin", position: 1 },
        { name: "Haruki Murakami", position: 0 },
      ]),
    ).toBe("Haruki Murakami, Jay Rubin");
  });

  it("lists a person with two roles once", () => {
    expect(
      authorNamesFrom([
        { name: "Ann Editor", position: 0 },
        { name: "Ann Editor", position: 1 },
        { name: "Bo Writer", position: 2 },
      ]),
    ).toBe("Ann Editor, Bo Writer");
  });

  it("trims names and skips blank ones", () => {
    expect(
      authorNamesFrom([
        { name: "  Ursula K. Le Guin ", position: 0 },
        { name: " ", position: 1 },
      ]),
    ).toBe("Ursula K. Le Guin");
  });

  it("returns an empty string without credits", () => {
    expect(authorNamesFrom([])).toBe("");
  });
});
