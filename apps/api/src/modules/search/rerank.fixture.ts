import type { Edition, WorkResult } from "./group-by-work.js";

/** One rank step at the top of one list. */
export const STEP = 1 / 61 - 1 / 62;

export function result(id: string, score: number, edition: Partial<Edition> = {}): WorkResult {
  return {
    edition: {
      id,
      workId: `w-${id}`,
      slug: id,
      format: "PAPERBACK",
      priceCents: 1000,
      stock: 10,
      pages: 300,
      ratingAvg: 0,
      ratingCount: 0,
      ...edition,
    },
    score,
    ranks: {},
    alsoAvailableIn: [],
  };
}
export const none = { preferShort: false, preferHardcover: false };
export const ids = (r: { edition: { id: string } }[]) => r.map((x) => x.edition.id);
