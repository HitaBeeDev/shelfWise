import { authorTypoDistance, editDistance, isNameLike } from "./author-typo.js";

describe("editDistance", () => {
  it.each([
    ["tolkien", "tolkien", 0],
    ["tolkein", "tolkien", 1], // swapped neighbours cost 1
    ["murakmi", "murakami", 1],
    ["kafak", "kafka", 1],
    ["", "abc", 3],
    ["christie", "christi", 1],
    ["king", "kong", 1],
  ])("%s → %s = %i", (a, b, distance) => {
    expect(editDistance(a, b)).toBe(distance);
    expect(editDistance(b, a)).toBe(distance);
  });
});

describe("authorTypoDistance", () => {
  it.each([
    ["Tolkein", "J.R.R. Tolkien", 1],
    ["Murakmi", "Haruki Murakami", 1],
    ["haruki murakmi", "Haruki Murakami", 1],
    ["Christie", "Agatha Christie", 0],
    ["Agata Christi", "Agatha Christie", 2],
    ["Sanderzon", "Brandon Sanderson", 1],
    ["Dürrenmat", "Friedrich Dürrenmatt", 1],
    ["Duerrenmatt", "Friedrich Dürrenmatt", 1], // ü is compared as u
    ["King", "Stephen King", 0],
  ])("%s names %s (%i edits)", (query, author, distance) => {
    expect(authorTypoDistance(query, author)).toBe(distance);
  });

  it.each([
    ["Tolkein", "Leo Tolstoy"], // two edits on a 7-letter word: too far
    ["Kong", "Stephen King"], // 4 letters: exact only
    ["Kafka on the Shore", "Franz Kafka"], // more than a name: words that aren't in it
    ["a cozy mystery set in winter", "Laura Ingalls Wilder"],
    ["Krimi", "Wolfgang Krege"],
    ["Hobit", "Khaled Hosseini"],
    ["J R R", "J.R.R. Tolkien"], // only initials: nothing to match on
    ["", "Agatha Christie"],
  ])("%s does not name %s", (query, author) => {
    expect(authorTypoDistance(query, author)).toBeNull();
  });
});

describe("isNameLike", () => {
  it.each([
    ["Tolkein", true],
    ["Haruki Murakami", true],
    ["J R R Tolkien", false], // four words
    ["a cozy mystery set in winter", false],
    ["J K", false],
    ["  ", false],
  ])("%s → %s", (query, expected) => {
    expect(isNameLike(query)).toBe(expected);
  });
});
