import type { SearchChip, SearchConstraint } from "@shelfwise/shared";

export interface SearchChipsProps {
  q: string;
  chips: SearchChip[];
  ignored: SearchConstraint[];
}
