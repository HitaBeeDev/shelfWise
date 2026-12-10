import type { AuthorRef, SearchChip, SearchResponse } from "@shelfwise/shared";

import type { LikeBook } from "./like-book.service.js";
import type { QueryParse } from "./query-parse/parsed-query.js";

type Interpretation = SearchResponse["interpreted"];

/** How the shop read the query: shown as chips and echoed for the filter panel. */
export function interpretation(
  parse: QueryParse,
  author: AuthorRef | null,
  likeBook: LikeBook | null,
): Interpretation {
  return {
    parsed: {
      hard: { ...parse.hard, ...(author ? { author: author.slug } : {}) },
      soft: parse.soft,
      ...(likeBook ? { likeTitle: likeBook.title } : {}),
      semanticText: parse.semanticText,
    },
    chips: chipsFor(parse, author, likeBook),
    likeBook: likeBook
      ? {
          id: likeBook.id,
          slug: likeBook.slug,
          title: likeBook.title,
          authorNames: likeBook.authorNames,
        }
      : null,
    author,
  };
}

function chipsFor(
  parse: QueryParse,
  author: AuthorRef | null,
  likeBook: LikeBook | null,
): SearchChip[] {
  return [
    ...(likeBook ? [{ constraint: "like" as const, label: `Like: ${likeBook.title}` }] : []),
    ...parse.chips,
    ...(author ? [{ constraint: "author" as const, label: `By ${author.name}` }] : []),
  ];
}
