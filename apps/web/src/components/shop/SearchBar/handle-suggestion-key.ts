import { isbnFromQuery } from "@shelfwise/shared";
import type { Dispatch, KeyboardEvent, SetStateAction } from "react";

import type { Option } from "./SearchBar.types";

interface SuggestionKeyContext {
  value: string;
  q: string;
  isPlaceholderData: boolean;
  options: Option[];
  expanded: boolean;
  activeOption: Option | undefined;
  close: () => void;
  go: (option: Option) => void;
  setActive: Dispatch<SetStateAction<number>>;
}

export function handleSuggestionKey(
  event: KeyboardEvent<HTMLInputElement>,
  context: SuggestionKeyContext,
) {
  const { value, q, isPlaceholderData, options, expanded, activeOption, close, go } = context;
  if (event.key === "Escape") {
    // Close only: a search field would otherwise also clear itself, and that change
    // would open the suggestions straight back up.
    event.preventDefault();
    close();
    return;
  }
  if (!expanded) return;
  // An ISBN whose book is suggested: Enter opens it, no results page in between.
  // Only when the list is for exactly what's in the box (not a previous, debounced query).
  const isbn = isbnFromQuery(value);
  const current = !isPlaceholderData && isbn !== null && isbn === isbnFromQuery(q);
  const isbnBook = current && options[0]?.kind === "book" ? options[0] : null;
  if (event.key === "Enter" && !activeOption && isbnBook) {
    event.preventDefault();
    go(isbnBook);
    return;
  }
  if (event.key === "ArrowDown") {
    event.preventDefault();
    context.setActive((i) => (i + 1) % options.length);
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    context.setActive((i) => (i <= 0 ? options.length - 1 : i - 1));
  } else if (event.key === "Enter" && activeOption && activeOption.kind !== "search") {
    // A highlighted book, author or genre opens directly; otherwise the form submits normally.
    event.preventDefault();
    go(activeOption);
  }
}
