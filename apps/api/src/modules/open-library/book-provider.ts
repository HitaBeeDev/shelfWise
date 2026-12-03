import type { BookFormat, Language } from "@shelfwise/shared";

import type { DiscoveryQuery } from "./queries.js";

/*
 * The book-provider abstraction: what the shop needs from an external catalog, in the
 * shop's own terms. Open Library is the only implementation (docs/DECISIONS.md D11); the
 * catalog, search and homepage talk to this, never to Open Library's URLs.
 */

/** One edition the shop can sell: every field stated by the source, none guessed. */
export interface ProviderBook {
  /** Open Library work key, "OL20893680W": groups editions, stable. */
  workKey: string;
  /** Open Library edition key, "OL50548234M". */
  editionKey: string;
  isbn: string;
  /** The edition's title: a German edition has its German title. */
  title: string;
  subtitle: string | null;
  /** The work's original title ("Sunrise on the Reaping" for "Der Tag bricht an"). */
  workTitle: string;
  authors: { name: string; key: string | null }[];
  language: Language;
  format: BookFormat;
  pages: number;
  /** The work's first publication: what "new" means. */
  firstPublishedYear: number | null;
  /** This edition's publication. */
  publishedYear: number;
  publisher: string;
  /** The edition's own cover (covers.openlibrary.org/b/id/{id}-L.jpg), never the work's. */
  coverId: number;
  /** The edition's or the work's description; null until fetched (the book page). */
  description: string | null;
  /** Cleaned subjects, at most 12 (toTags). */
  tags: string[];
  /** The shop genre slug the subjects map to; null when none does. */
  genre: string | null;
  /** Open Library members who logged it: popularity among readers, not sales. */
  readers: number;
}

/** A page of discovery results. */
export interface ProviderPage {
  /** Works Open Library matched (`numFound`): an upper bound, some fail the quality rules. */
  total: number;
  books: ProviderBook[];
  /** Results dropped by the quality rules on this page, with the reason (for logs/tests). */
  rejected: { workKey: string; title: string; reason: string }[];
}

export interface BookProvider {
  /** Browse or look up: genre, language, years, title, author, ISBN, words; paginated. */
  search(query: DiscoveryQuery): Promise<ProviderPage>;
  /** One edition by ISBN-13, or null. */
  byIsbn(isbn: string): Promise<ProviderBook | null>;
  /** A work's description (the edition's is preferred when it has one), or null. */
  workDescription(workKey: string): Promise<string | null>;
  /**
   * A work's English and German print editions that pass the quality rules. The editions
   * endpoint doesn't name authors or subjects, so the work's are passed in.
   */
  editions(work: WorkRef): Promise<ProviderBook[]>;
}

/** What's known about a work from one of its editions. */
export type WorkRef = Pick<
  ProviderBook,
  "workKey" | "workTitle" | "authors" | "firstPublishedYear" | "tags" | "genre"
>;
