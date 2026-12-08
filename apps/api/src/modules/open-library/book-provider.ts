import type { BookFormat, Language } from "@shelfwise/shared";

import type { DiscoveryQuery } from "./queries.js";

/*
 * Open Library is the only implementation (D11), but the catalog, search and homepage
 * talk to this, never to its URLs.
 */

/** Every field is stated by the source; none are guessed. */
export interface ProviderBook {
  workKey: string;
  editionKey: string;
  isbn: string;
  title: string;
  subtitle: string | null;
  workTitle: string;
  authors: { name: string; key: string | null }[];
  language: Language;
  format: BookFormat;
  pages: number;
  /** What "new" means. */
  firstPublishedYear: number | null;
  publishedYear: number;
  publisher: string;
  /** The edition's own cover, never the work's. */
  coverId: number;
  /** Null until the book page fetches it. */
  description: string | null;
  tags: string[];
  genre: string | null;
  /** Open Library members who logged it: readers, not sales. */
  readers: number;
}

export interface ProviderPage {
  /** An upper bound: some fail the quality rules. */
  total: number;
  books: ProviderBook[];
  rejected: { workKey: string; title: string; reason: string }[];
}

export interface BookProvider {
  search(query: DiscoveryQuery): Promise<ProviderPage>;
  byIsbn(isbn: string): Promise<ProviderBook | null>;
  workDescription(workKey: string): Promise<string | null>;
  /** The editions endpoint doesn't name authors or subjects, so the work's are passed in. */
  editions(work: WorkRef): Promise<ProviderBook[]>;
}

export type WorkRef = Pick<
  ProviderBook,
  "workKey" | "workTitle" | "authors" | "firstPublishedYear" | "tags" | "genre"
>;
