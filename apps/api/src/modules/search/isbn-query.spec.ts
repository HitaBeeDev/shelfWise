import { isbnFromQuery } from "@shelfwise/shared";

describe("isbnFromQuery (packages/shared)", () => {
  it("reads an ISBN-13 with or without hyphens and spaces", () => {
    expect(isbnFromQuery("9780261102217")).toBe("9780261102217");
    expect(isbnFromQuery(" 978-0-261-10221-7 ")).toBe("9780261102217");
    expect(isbnFromQuery("978 0 261 10221 7")).toBe("9780261102217");
  });

  it("turns an ISBN-10 into the ISBN-13 the shop stores, X check digit too", () => {
    expect(isbnFromQuery("3-257-22953-4")).toBe("9783257229530");
    expect(isbnFromQuery("080442957x")).toBe("9780804429573");
  });

  it("accepts an ISBN label in front", () => {
    expect(isbnFromQuery("ISBN 3-257-22953-4")).toBe("9783257229530");
    expect(isbnFromQuery("isbn-13: 978-0-261-10221-7")).toBe("9780261102217");
  });

  it("leaves everything else to ordinary search", () => {
    expect(isbnFromQuery("9780261102218")).toBeNull(); // wrong check digit
    expect(isbnFromQuery("1984")).toBeNull();
    expect(isbnFromQuery("krimi unter 15 euro")).toBeNull();
    expect(isbnFromQuery("the hobbit 9780261102217")).toBeNull();
    expect(isbnFromQuery("X257229534")).toBeNull();
  });
});
