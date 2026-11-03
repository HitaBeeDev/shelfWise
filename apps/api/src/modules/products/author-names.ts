/** One credit as needed to build `Product.authorNames`. */
export interface Credit {
  name: string;
  position: number;
}

/**
 * Builds the denormalized `Product.authorNames` text from an edition's credits:
 * names in `position` order, joined with ", ", each person once (someone credited
 * as both author and editor appears a single time).
 *
 * Call it with the same credits you write as `ProductAuthor` rows, inside the same
 * transaction, so the search column never disagrees with the join table.
 */
export function authorNamesFrom(credits: readonly Credit[]): string {
  const names = [...credits]
    .sort((a, b) => a.position - b.position)
    .map((c) => c.name.trim())
    .filter((name) => name !== "");
  return [...new Set(names)].join(", ");
}
