import { type QueryScanner, rx } from "./query-scanner.js";

/** Words an author name never contains: the next constraint or a connector starts there. */
const AUTHOR_STOP = new Set(
  "under below over above less more at in on auf aus for für with mit and und or oder but aber published since after before nach seit vor books book novel novels bücher buch roman romane paperback hardcover taschenbuch gebunden about über ueber that which who".split(
    " ",
  ),
);
const ARTICLES = new Set("the a an der die das den dem des ein eine einen einem".split(" "));
/** "ein Roman von heute", "von mir": common words after "by"/"von" that aren't names. */
const NOT_NAMES = new Set(
  "heute gestern morgen damals früher jetzt hier dort mir dir ihm ihr uns euch ihnen allen vielen anfang ende hand far me you him her us them".split(
    " ",
  ),
);

const BY = rx(
  String.raw`\b(?:by|von|written by|geschrieben von)\s+([\p{L}][\p{L}.'’-]*(?:\s+[\p{L}][\p{L}.'’-]*){0,2})`,
);

/**
 * "by X" / "von X", taken last of the constraints so X stops at the next one: "by
 * Murakami unter 12 €". Resolved to an author later, by trigram.
 */
export function takeAuthorText(s: QueryScanner): string | undefined {
  const by = BY.exec(s.rest);
  if (!by?.[1]) return undefined;
  const words = by[1].split(" ");
  const end = words.findIndex((w) => AUTHOR_STOP.has(w.toLowerCase()));
  const name = (end === -1 ? words : words.slice(0, end)).join(" ");
  const first = words[0]!.toLowerCase();
  if (!name || ARTICLES.has(first) || NOT_NAMES.has(first)) return undefined;
  s.cut(by.index, by[0].indexOf(by[1]) + name.length);
  return name;
}
