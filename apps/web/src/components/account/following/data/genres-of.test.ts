import type { ProductSummary } from "@shelfwise/shared";
import { expect, it } from "vitest";

import { genresOf } from "./genres-of";

const book = (genre: string) =>
  ({ genre: { slug: genre.toLowerCase(), name: genre } }) as ProductSummary;

it("lists the most frequent genres first, ties by name, two at most", () => {
  const books = [book("Thriller"), book("Crime"), book("Thriller"), book("Art")];
  expect(genresOf(books).map((g) => g.name)).toEqual(["Thriller", "Art"]);
});
