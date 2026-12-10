import { rx } from "./query-scanner.js";

/**
 * Trimmed from the edges of the semantic text. Leading "in" or "for" are kept ("in Berlin"
 * is the meaning); trailing ones are what a removed constraint left behind.
 */
const FILLER = String.raw`and|or|but|a|an|the|some|und|oder|aber|ein|eine|einen|etwas|books?|novels?|bücher|buch|romane?|something|please|bitte`;
const LEADING_FILLER = rx(String.raw`^(?:\s|[,.;:!?-]|\b(?:${FILLER})\b)+`);
const TRAILING_FILLER = rx(
  String.raw`(?:\s|[,.;:!?-]|\b(?:${FILLER}|in|auf|set|for|für|with|mit)\b)+$`,
);

const LEAD_IN = rx(
  String.raw`^\s*(?:i(?:'m| am) looking for|looking for|i want|i'd like|find me|show me|recommend(?: me)?|ich suche|suche|gibt es|zeig mir|empfiehl mir)\b`,
);

/** Drops "I'm looking for …" before the like-X rule reads the text. */
export const withoutLeadIn = (rest: string) => rest.replace(LEAD_IN, " ");

/** What's left once every rule took its phrase: the text the semantic half embeds. */
export function semanticTextOf(rest: string): string {
  return rest.replace(/\s+/g, " ").replace(LEADING_FILLER, "").replace(TRAILING_FILLER, "").trim();
}
