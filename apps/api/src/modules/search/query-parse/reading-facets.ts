import { PAGES, type QueryScanner, rx } from "./query-scanner.js";

export const SHORT_PAGES = 250;

const PAGES_MAX_WORDS = String.raw`under|below|less than|fewer than|at most|max(?:imum|\.)?|up to|no more than|unter|weniger als|höchstens|maximal|bis`;

/** Pages before price, so "unter 200 Seiten" is never read as €200. */
export function takePagesMax(s: QueryScanner): void {
  const pages = s.take(rx(String.raw`\b(?:${PAGES_MAX_WORDS})\s*(\d{1,4})\s*${PAGES}(?![\p{L}])`));
  if (pages?.[1]) {
    s.hard.pagesMax = Number(pages[1]);
    s.chip("pages", `Under ${s.hard.pagesMax} pages`);
  }
}

/** Every match goes: "a short book for a train ride" leaves nothing of either behind. */
export function takePreferShort(s: QueryScanner): boolean {
  const SHORT = rx(
    String.raw`\b(?:for (?:a|the|my) )?(?:train|plane|bus) (?:ride|journey|trip)\b|\b(?:für (?:die|eine) )?(?:zugfahrt|bahnfahrt|flugreise)\b|\b(?:short(?! stor(?:y|ies))|shorter|quick reads?|easy reads?|novellas?|kurze?[nrs]?|kürzere?[nrs]?|schnell gelesen|für zwischendurch)\b`,
  );
  let preferShort = false;
  while (s.take(SHORT)) preferShort = true;
  if (preferShort) s.chip("short", `Short reads first (under ${SHORT_PAGES} pages)`);
  return preferShort;
}

export function takeLanguage(s: QueryScanner): void {
  if (
    s.take(
      rx(
        String.raw`\b(?:in german|auf deutsch|in deutsch|german[- ]language|german (?:books?|novels?)|deutsche?[nrs]? (?:bücher|buch|romane?)|deutschsprachige?[nrs]?)\b`,
      ),
    )
  ) {
    s.hard.language = "de";
    s.chip("language", "In German");
  } else if (
    s.take(
      rx(
        String.raw`\b(?:in english|auf englisch|in englisch|english[- ]language|english (?:books?|novels?)|englische?[nrs]? (?:bücher|buch|romane?)|englischsprachige?[nrs]?)\b`,
      ),
    )
  ) {
    s.hard.language = "en";
    s.chip("language", "In English");
  }
}

export function takeFormat(s: QueryScanner): void {
  if (
    s.take(
      rx(
        String.raw`\b(?:paperbacks?|softcover|taschenbüchern?|taschenbuch(?:ausgabe)?|broschiert)\b`,
      ),
    )
  ) {
    s.hard.format = "PAPERBACK";
    s.chip("format", "Paperback");
  } else if (
    s.take(
      rx(
        String.raw`\b(?:hardcovers?|hardbacks?|hard cover|gebundene ausgabe|gebunden(?:e[nrs]?)?)\b`,
      ),
    )
  ) {
    s.hard.format = "HARDCOVER";
    s.chip("format", "Hardcover");
  }
}

export function takePreferHardcover(s: QueryScanner): boolean {
  const preferHardcover = Boolean(
    s.take(
      rx(
        // Not a bare "gift": "Gift from the Sea" is a title.
        String.raw`\b(?:as a gift|as a present|for a gift|a gift|a present|gifts? for|presents? for|gift ideas?|zum verschenken|als geschenk|geschenkideen?|geschenke?)\b`,
      ),
    ),
  );
  // Already only hardcovers ("fantasy hardcover as a gift"): the preference says nothing.
  if (preferHardcover && s.hard.format !== "HARDCOVER") s.chip("gift", "Gift: hardcovers first");
  return preferHardcover;
}
