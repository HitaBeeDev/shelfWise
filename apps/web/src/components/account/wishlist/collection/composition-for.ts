/**
 * One or two books are featured, three or four a gallery, five or more a compact grid.
 * Never overrides the reader's own list view.
 */
export type Composition = "feature" | "gallery" | "compact";

export const compositionFor = (count: number): Composition =>
  count <= 2 ? "feature" : count <= 4 ? "gallery" : "compact";
