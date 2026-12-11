import { type CatalogShelf } from "@shelfwise/shared";

export const keyOf = (shelf: CatalogShelf | null) => shelf ?? "discover";
