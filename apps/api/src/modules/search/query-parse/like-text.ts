import { type QueryScanner, rx } from "./query-scanner.js";

/**
 * Group 2 is the title, up to a connector, punctuation or the end. Not after "I'd" or
 * "would": "I'd like a short book" isn't a title.
 */
const LIKE = rx(
  String.raw`(?<!\b(?:i|i'd|we|you|they|would|'d|würde|möchte)\s+)\b(?:(?:books?|novels?|something|anything|bücher|romane?|etwas)\s+)?(similar to|in the style of|in the vein of|like|ähnlich wie|so wie|wie|im stile? von)\s+(.+?)(?=\s+(?:but|aber|for|für|that|which|with|mit|only|nur)\b|[,;!?]|\s*$)`,
);
/**
 * Not titles when lowercase. Capitalised they are: "like It" (Stephen King).
 */
const NOT_TITLES = new Set([
  "this",
  "that",
  "these",
  "those",
  "it",
  "them",
  "me",
  "you",
  "him",
  "her",
  "this one",
  "that one",
  "das",
  "dies",
  "diese",
  "es",
]);

/**
 * "like X" last: every other constraint is out of the text by now, so X runs to a
 * connector or the end ("wie Der Name der Rose auf Deutsch" → "Der Name der Rose").
 */
export function takeLikeText(s: QueryScanner): string | undefined {
  const like = LIKE.exec(s.rest);
  if (!like?.[2]) return undefined;
  const title = like[2].trim().replace(/[\s,.;:!?-]+$/u, "");
  const german = /^(?:ähnlich wie|so wie|wie|im stile? von)$/iu.test(like[1]!);
  // German "wie" is an everyday word: only before a capitalised title.
  const pronoun = NOT_TITLES.has(title.toLowerCase()) && !/^\p{Lu}/u.test(title);
  if (!title || pronoun || (german && !/^[\p{Lu}\d]/u.test(title))) return undefined;
  s.cut(like.index, like[0].length);
  return title;
}
