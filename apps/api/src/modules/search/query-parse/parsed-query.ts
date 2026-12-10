import type { BookFormat, Language, SearchChip } from "@shelfwise/shared";

export interface HardConstraints {
  priceMinCents?: number;
  priceMaxCents?: number;
  pagesMax?: number;
  language?: Language;
  publishedYearMin?: number;
  publishedYearMax?: number;
  format?: BookFormat;
  genre?: string;
}

export interface QueryParse {
  hard: HardConstraints;
  soft: {
    preferShort: boolean;
    preferHardcover: boolean;
  };
  /** As typed; resolved by AuthorResolver. */
  authorText?: string;
  /** As typed; matched by trigram against titles. */
  likeText?: string;
  semanticText: string;
  /** The author gets its chip once resolved. */
  chips: SearchChip[];
}
