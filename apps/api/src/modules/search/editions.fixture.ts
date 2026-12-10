import type { Edition } from "./group-by-work.js";

export const ed = (
  id: string,
  workId: string,
  format: Edition["format"],
  priceCents: number,
  stock = 1,
): Edition => ({
  id,
  workId,
  slug: `${id}-slug`,
  format,
  priceCents,
  stock,
  pages: 300,
  ratingAvg: 4,
  ratingCount: 10,
});

export const hobbitPb = ed("hobbit-pb", "hobbit", "PAPERBACK", 1200);
export const hobbitHc = ed("hobbit-hc", "hobbit", "HARDCOVER", 2400);
export const hobbitDe = ed("hobbit-de", "hobbit", "PAPERBACK", 1100, 0); // sold out
export const dune = ed("dune-pb", "dune", "PAPERBACK", 1300);

export const editionsByWork = new Map([
  ["hobbit", [hobbitPb, hobbitHc, hobbitDe]],
  ["dune", [dune]],
]);
