import type { Language } from "@shelfwise/shared";

export type ReviewGroup =
  "page-turner" | "speculative" | "romance" | "literary" | "nonfiction" | "any";

export interface ReviewTemplate {
  group: ReviewGroup;
  language: Language;
  rating: 1 | 2 | 3 | 4 | 5;
  body: string;
}
