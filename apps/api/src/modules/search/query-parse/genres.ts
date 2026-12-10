import { type QueryScanner, rx } from "./query-scanner.js";

/** Order matters: "science fiction" must win over "science". */
const GENRES: [RegExp, string, string][] = [
  [
    rx(
      String.raw`\b(?:(?:sci-?fi|science[- ]fiction)(?:-?romane?n?)?|dystopi(?:a|an|en|e|sch\w*)|zukunftsromane?)\b`,
    ),
    "science-fiction",
    "Science fiction",
  ],
  [rx(String.raw`\b(?:psycho)?thrillers?\b|\bsuspense\b`), "thriller", "Thriller"],
  [
    rx(
      String.raw`\b(?:mystery|mysteries|crime(?: novels?| fiction)?|detective(?: stories| novels?)?|whodunn?its?|krimis?|kriminalromane?)\b`,
    ),
    "mystery",
    "Mystery",
  ],
  // German compounds too: "ein Fantasyroman", "Fantasy-Bücher".
  [
    rx(String.raw`\b(?:high |epic )?fantasy(?:-?(?:romane?n?|büchern?|buch))?\b`),
    "fantasy",
    "Fantasy",
  ],
  [
    rx(String.raw`\b(?:romance|romantic|love stor(?:y|ies)|liebesromane?|liebesgeschichten?)\b`),
    "romance",
    "Romance",
  ],
  [
    rx(String.raw`\b(?:historical (?:fiction|novels?)|historische[rn]? romane?)\b`),
    "historical",
    "Historical fiction",
  ],
  [rx(String.raw`\b(?:classics?|klassiker)\b`), "classics", "Classics"],
  [rx(String.raw`\b(?:literary fiction|literarische?)\b`), "literary", "Literary fiction"],
  [
    rx(
      String.raw`\b(?:biograph(?:y|ies)|autobiograph(?:y|ies)|memoirs?|biografien?|autobiografien?|memoiren)\b`,
    ),
    "biography",
    "Biography",
  ],
  [
    rx(
      String.raw`\b(?:popular science|science books?|sachbücher über (?:wissenschaft|naturwissenschaft)|populärwissenschaft\w*)\b`,
    ),
    "science",
    "Science",
  ],
  [
    rx(String.raw`\b(?:history books?|geschichtsbücher|sachbücher über geschichte)\b`),
    "history",
    "History",
  ],
];

export function takeGenre(s: QueryScanner): void {
  for (const [re, slug, label] of GENRES) {
    if (s.take(re)) {
      s.hard.genre = slug;
      s.chip("genre", label);
      break;
    }
  }
}
