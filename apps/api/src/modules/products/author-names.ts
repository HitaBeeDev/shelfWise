export interface Credit {
  name: string;
  position: number;
}

/**
 * Call with the same credits written as `ProductAuthor` rows, in the same transaction, so
 * the search column never disagrees with the join table. Each person appears once.
 */
export function authorNamesFrom(credits: readonly Credit[]): string {
  const names = [...credits]
    .sort((a, b) => a.position - b.position)
    .map((c) => c.name.trim())
    .filter((name) => name !== "");
  return [...new Set(names)].join(", ");
}
