import type { DiscoveryQuery } from "../open-library/queries.js";
import type { QueryParse } from "./query-parse/parsed-query.js";

/** One page, and one Books API batch. */
export const CANDIDATES_PER_QUERY = 24;
const LIKE_LOOKUP = 3;

/** Words that carry no meaning for Open Library's keyword index. */
const STOP = new Set(
  "a an the of in on for with and or to by about set some something book books novel roman ein eine einen der die das und oder mit von für über im in buch bücher etwas".split(
    " ",
  ),
);

/** At most two, so at most four requests. */
export function discoveryQueries(parse: QueryParse): DiscoveryQuery[] {
  const { hard } = parse;
  const shared = {
    ...(hard.language && { language: hard.language }),
    ...(hard.publishedYearMin !== undefined && { firstPublishedFrom: hard.publishedYearMin }),
    ...(hard.publishedYearMax !== undefined && { firstPublishedTo: hard.publishedYearMax }),
    sort: "popular" as const,
    page: 1,
  };
  const queries: DiscoveryQuery[] = [];
  if (parse.likeText) {
    queries.push({ ...shared, title: parse.likeText, limit: LIKE_LOOKUP });
  }
  if (parse.authorText) {
    queries.push({ ...shared, author: parse.authorText, limit: CANDIDATES_PER_QUERY });
  } else {
    const words = parse.semanticText
      .toLowerCase()
      .split(/[^\p{L}\p{N}'-]+/u)
      .filter((w) => w.length > 1 && !STOP.has(w));
    if (words.length > 0) {
      queries.push({ ...shared, text: words.join(" "), limit: CANDIDATES_PER_QUERY });
    }
  }
  // So the ranking has candidates even when the words match no title or subject.
  if (hard.genre && queries.length < 2) {
    queries.push({ ...shared, genre: hard.genre, limit: CANDIDATES_PER_QUERY });
  }
  return queries.slice(0, 2);
}
