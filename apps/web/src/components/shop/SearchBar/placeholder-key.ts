import type { SearchBarProps } from "./SearchBar.types";

export function placeholderKey(variant: NonNullable<SearchBarProps["variant"]>) {
  if (variant === "catalog") return "search.placeholder.catalog";
  if (variant !== "compact") return "search.placeholder.hero";
  return "search.placeholder.compact";
}
