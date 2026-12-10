import { takeAuthorText } from "./query-parse/author-text.js";
import { takeGenre } from "./query-parse/genres.js";
import { takeLikeText } from "./query-parse/like-text.js";
import type { QueryParse } from "./query-parse/parsed-query.js";
import { takePrice } from "./query-parse/price.js";
import { takePublishedYears } from "./query-parse/published-years.js";
import { QueryScanner } from "./query-parse/query-scanner.js";
import {
  takeFormat,
  takeLanguage,
  takePagesMax,
  takePreferHardcover,
  takePreferShort,
} from "./query-parse/reading-facets.js";
import { semanticTextOf, withoutLeadIn } from "./query-parse/semantic-text.js";

/**
 * Deterministic query understanding before any vector math, in English and German:
 * "a cozy Krimi unter 12 Euro auf Deutsch" → price ≤ €12, language de, genre mystery, with
 * "a cozy" left for the semantic half. Matched phrases are removed from `semanticText`, so
 * "under €15" is never embedded. The order of the rules matters: each sees only what the
 * earlier ones left.
 */
export function parseQuery(query: string): QueryParse {
  const s = new QueryScanner(query);
  takePublishedYears(s);
  takePagesMax(s);
  takePrice(s);
  const preferShort = takePreferShort(s);
  takeLanguage(s);
  takeFormat(s);
  takeGenre(s);
  const preferHardcover = takePreferHardcover(s);
  const authorText = takeAuthorText(s);
  s.rest = withoutLeadIn(s.rest);
  const likeText = takeLikeText(s);

  return {
    hard: s.hard,
    soft: { preferShort, preferHardcover },
    ...(authorText ? { authorText } : {}),
    ...(likeText ? { likeText } : {}),
    semanticText: semanticTextOf(s.rest),
    chips: s.chips,
  };
}
