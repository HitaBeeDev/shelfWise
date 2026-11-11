import type { BookFormat, Language, SearchChip, SearchConstraint } from "@shelfwise/shared";

/*
 * ★ Query understanding, deterministic first (CHECKLIST 12.2). A pure function that pulls
 * the hard constraints out of a free-text query, in English and German, before any vector
 * math: "a cozy Krimi unter 12 Euro auf Deutsch" → price ≤ €12, language de, genre mystery,
 * and "a cozy" left for the semantic half. Hard constraints become SQL filters that are
 * never relaxed; soft preferences only boost the ranking.
 *
 * Every matched phrase is removed from `semanticText`, so "under €15" is never embedded.
 * Author names are returned as typed ("murakmi"); the search service resolves them with
 * pg_trgm. In-stock is not parsed: search always filters on it.
 */

export interface HardConstraints {
  priceMinCents?: number;
  priceMaxCents?: number;
  pagesMax?: number;
  language?: Language;
  publishedYearMin?: number;
  publishedYearMax?: number;
  format?: BookFormat;
  /** Genre slug from the shop's genre tree, e.g. "mystery". */
  genre?: string;
}

export interface QueryParse {
  hard: HardConstraints;
  soft: {
    /** "short", "quick read", "for a train ride", "kurz": boost books under SHORT_PAGES. */
    preferShort: boolean;
    /** "gift", "Geschenk": boost hardcovers. */
    preferHardcover: boolean;
  };
  /** "by Murakmi" / "von Dürrenmatt", as typed; resolved against Author.name later. */
  authorText?: string;
  /** What's left for the embedding, in the user's own casing. */
  semanticText: string;
  /** One chip per extracted constraint except the author (labelled once resolved). */
  chips: SearchChip[];
}

/** "cheap" / "günstig" without a number. */
export const CHEAP_MAX_CENTS = 1200;
/** The soft "short book" boost applies below this many pages. */
export const SHORT_PAGES = 250;
/** A bare number ("under 15") counts as euros only up to this; beyond it, it's not a price. */
const BARE_PRICE_MAX = 500;

/* ── Regex helpers ──────────────────────────────────────────────────────────
 * JavaScript's \b only knows ASCII letters, so "\büber" never matches. `\b` in these
 * sources is rewritten to a Unicode word boundary. */

const UNICODE_B = String.raw`(?:(?<![\p{L}\p{N}])(?=[\p{L}\p{N}])|(?<=[\p{L}\p{N}])(?![\p{L}\p{N}]))`;
const rx = (source: string) => new RegExp(source.replaceAll(String.raw`\b`, UNICODE_B), "iu");

const NUM = String.raw`(\d{1,4}(?:[.,]\d{1,2})?)`;
const CUR = String.raw`(?:€|eur(?:o|os)?\b)`;
const YEAR = String.raw`(1[5-9]\d\d|20\d\d)`;

const toCents = (n: string) => Math.round(Number(n.replace(",", ".")) * 100);
const euro = (cents: number) => `€${cents % 100 ? (cents / 100).toFixed(2) : cents / 100}`;

/* ── Vocabulary ─────────────────────────────────────────────────────────── */

const PRICE_MAX_WORDS = String.raw`under|below|less than|cheaper than|up to|at most|max(?:imum)?|no more than|unter|bis|höchstens|maximal|weniger als|billiger als|nicht mehr als`;
const PRICE_MIN_WORDS = String.raw`over|above|more than|at least|from|starting at|über|ueber|ab|mindestens|mehr als`;
const PAGES_MAX_WORDS = String.raw`under|below|less than|fewer than|at most|max(?:imum)?|up to|no more than|unter|weniger als|höchstens|maximal|bis`;
const PAGES = String.raw`(?:pages?|pp\.?|seiten|s\.)`;

/** Ordered: the first match wins, and "science fiction" must win over "science". */
const GENRES: [RegExp, string, string][] = [
  [
    rx(String.raw`\b(?:sci-?fi|science[- ]fiction|dystopi(?:a|an|en|e|sch\w*)|zukunftsromane?)\b`),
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
  [rx(String.raw`\b(?:high |epic )?fantasy\b`), "fantasy", "Fantasy"],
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

/** Connectors and filler trimmed from the edges of the semantic text. */
const EDGE_FILLER = rx(
  String.raw`^(?:\s|[,.;:!?-]|\b(?:and|or|but|for|with|a|an|the|some|und|oder|aber|für|mit|ein|eine|einen|etwas|in|auf|set|books?|novels?|bücher|buch|romane?|something|please|bitte)\b)+|(?:\s|[,.;:!?-]|\b(?:and|or|but|for|with|a|an|the|some|und|oder|aber|für|mit|ein|eine|einen|etwas|in|auf|set|books?|novels?|bücher|buch|romane?|something|please|bitte)\b)+$`,
);
const LEAD_IN = rx(
  String.raw`^\s*(?:i(?:'m| am) looking for|looking for|i want|i'd like|find me|show me|recommend(?: me)?|ich suche|suche|gibt es|zeig mir|empfiehl mir)\b`,
);

/* ── Parser ─────────────────────────────────────────────────────────────── */

export function parseQuery(query: string): QueryParse {
  let rest = ` ${query.replace(/\s+/g, " ").trim()} `;
  const hard: HardConstraints = {};
  const chips: SearchChip[] = [];
  /** Removes the first match from `rest` and returns it. */
  const take = (re: RegExp) => {
    const match = re.exec(rest);
    if (match) rest = `${rest.slice(0, match.index)} ${rest.slice(match.index + match[0].length)}`;
    return match;
  };
  const chip = (constraint: SearchConstraint, label: string) => chips.push({ constraint, label });

  // Year ranges and decades first: "zwischen 2000 und 2010" must not become a price.
  const yearRange = take(
    rx(
      String.raw`\b(?:published |erschienen )?(?:between|zwischen|von|from)\s+${YEAR}\s*(?:and|und|bis|to|-|–)\s*${YEAR}\b`,
    ),
  );
  if (yearRange) {
    const [a, b] = [Number(yearRange[1]), Number(yearRange[2])].sort((x, y) => x - y);
    hard.publishedYearMin = a;
    hard.publishedYearMax = b;
    chip("year", `Published ${a}–${b}`);
  } else {
    const decade = take(
      rx(
        String.raw`\b(?:(?:from|in) the |the |aus den |in den |der )?((?:19|20)?\d)0(?:'?s|er(?:n|jahren?)?)\b`,
      ),
    );
    if (decade?.[1]) {
      const digits = decade[1];
      const start =
        digits.length === 3
          ? Number(digits) * 10
          : (Number(digits) <= 1 ? 2000 : 1900) + Number(digits) * 10;
      hard.publishedYearMin = start;
      hard.publishedYearMax = start + 9;
      chip("year", `${start}s`);
    } else {
      const after = take(
        rx(
          String.raw`\b(?:published after|after|newer than|erschienen nach|nach|neuer als)\s+${YEAR}\b`,
        ),
      );
      const since =
        !after && take(rx(String.raw`\b(?:published since|since|from|seit|ab)\s+${YEAR}\b`));
      const before = take(
        rx(
          String.raw`\b(?:published before|before|older than|erschienen vor|vor|älter als)\s+${YEAR}\b`,
        ),
      );
      const inYear =
        !after &&
        !since &&
        !before &&
        take(rx(String.raw`\b(?:published in|erschienen)\s+${YEAR}\b`));
      if (after) hard.publishedYearMin = Number(after[1]) + 1;
      if (since) hard.publishedYearMin = Number(since[1]);
      if (before) hard.publishedYearMax = Number(before[1]) - 1;
      if (inYear) hard.publishedYearMin = hard.publishedYearMax = Number(inYear[1]);
      const { publishedYearMin: min, publishedYearMax: max } = hard;
      if (min !== undefined && max !== undefined) {
        chip("year", min === max ? `Published in ${min}` : `Published ${min}–${max}`);
      } else if (min !== undefined) {
        chip("year", `Published ${since ? "since" : "after"} ${since ? min : min - 1}`);
      } else if (max !== undefined) {
        chip("year", `Published before ${max + 1}`);
      }
    }
  }

  // Pages before price, so "unter 200 Seiten" is never read as €200.
  const pages = take(rx(String.raw`\b(?:${PAGES_MAX_WORDS})\s*(\d{1,4})\s*${PAGES}(?![\p{L}])`));
  if (pages?.[1]) {
    hard.pagesMax = Number(pages[1]);
    chip("pages", `Under ${hard.pagesMax} pages`);
  }

  // Price: a range, then a maximum, then a minimum. A bare number counts as euros only
  // after a price word and up to BARE_PRICE_MAX ("less than 15"); with € or Euro, always.
  const notPagesOrYear = String.raw`(?!\s*(?:${PAGES}|\d))`;
  const range =
    take(
      rx(
        String.raw`\b(?:between|zwischen|von|from)?\s*€?\s*${NUM}\s*${CUR}?\s*(?:and|und|bis|to|-|–)\s*€?\s*${NUM}\s*${CUR}`,
      ),
    ) ??
    // "€10–20", "€10 to €20": the euro sign comes first.
    take(rx(String.raw`€\s*${NUM}\s*(?:and|und|bis|to|-|–)\s*€?\s*${NUM}\b`)) ??
    take(
      rx(
        String.raw`\b(?:between|zwischen)\s*€?\s*${NUM}\s*(?:and|und|-|–)\s*€?\s*${NUM}\b${notPagesOrYear}`,
      ),
    );
  if (range?.[1] && range[2]) {
    const [min, max] = [toCents(range[1]), toCents(range[2])].sort((a, b) => a - b);
    hard.priceMinCents = min;
    hard.priceMaxCents = max;
    chip("price", `${euro(min!)}–${euro(max!)}`);
  } else {
    // A bare number: not after "kids"/"Kinder" or before "years" (an age), and small
    // enough to be euros. Checked before anything is removed from `rest`.
    const bare = rx(
      String.raw`(?<!(?:kids|children|kinder|teens|ages?|alter|leser)\s+)\b(?:${PRICE_MAX_WORDS})\s*${NUM}\b${notPagesOrYear}(?!\s*(?:years?|jahren?|year[- ]olds?|jährige))`,
    );
    const bareMatch = bare.exec(rest);
    const max =
      take(rx(String.raw`\b(?:${PRICE_MAX_WORDS})\s*(?:€\s*${NUM}|${NUM}\s*${CUR})`)) ??
      (bareMatch && Number(bareMatch[1]!.replace(",", ".")) <= BARE_PRICE_MAX ? take(bare) : null);
    const maxValue = max?.[1] ?? max?.[2];
    if (maxValue) {
      hard.priceMaxCents = toCents(maxValue);
      chip("price", `Under ${euro(hard.priceMaxCents)}`);
    }
    const min = take(rx(String.raw`\b(?:${PRICE_MIN_WORDS})\s*(?:€\s*${NUM}|${NUM}\s*${CUR})`));
    const minValue = min?.[1] ?? min?.[2];
    if (minValue) {
      hard.priceMinCents = toCents(minValue);
      chip("price", `Over ${euro(hard.priceMinCents)}`);
    }
  }
  if (
    take(
      rx(
        String.raw`\b(?:cheap|inexpensive|affordable|budget|günstige?[nrs]?|billige?[nrs]?|preiswerte?[nrs]?)\b`,
      ),
    )
  ) {
    if (hard.priceMaxCents === undefined) {
      hard.priceMaxCents = CHEAP_MAX_CENTS;
      chip("price", `Under ${euro(CHEAP_MAX_CENTS)}`);
    }
  }

  const preferShort = Boolean(
    take(
      rx(
        String.raw`\b(?:for (?:a|the|my) )?(?:train|plane|bus) (?:ride|journey|trip)\b|\b(?:für (?:die|eine) )?(?:zugfahrt|bahnfahrt|flugreise)\b|\b(?:short(?! stor(?:y|ies))|shorter|quick reads?|easy reads?|novellas?|kurze?[nrs]?|kürzere?[nrs]?|schnell gelesen|für zwischendurch)\b`,
      ),
    ),
  );

  if (
    take(
      rx(
        String.raw`\b(?:in german|auf deutsch|in deutsch|german[- ]language|german (?:books?|novels?)|deutsche?[nrs]? (?:bücher|buch|romane?)|deutschsprachige?[nrs]?)\b`,
      ),
    )
  ) {
    hard.language = "de";
    chip("language", "In German");
  } else if (
    take(
      rx(
        String.raw`\b(?:in english|auf englisch|in englisch|english[- ]language|english (?:books?|novels?)|englische?[nrs]? (?:bücher|buch|romane?)|englischsprachige?[nrs]?)\b`,
      ),
    )
  ) {
    hard.language = "en";
    chip("language", "In English");
  }

  if (
    take(
      rx(
        String.raw`\b(?:paperbacks?|softcover|taschenbüchern?|taschenbuch(?:ausgabe)?|broschiert)\b`,
      ),
    )
  ) {
    hard.format = "PAPERBACK";
    chip("format", "Paperback");
  } else if (
    take(
      rx(
        String.raw`\b(?:hardcovers?|hardbacks?|hard cover|gebundene ausgabe|gebunden(?:e[nrs]?)?)\b`,
      ),
    )
  ) {
    hard.format = "HARDCOVER";
    chip("format", "Hardcover");
  }

  for (const [re, slug, label] of GENRES) {
    if (take(re)) {
      hard.genre = slug;
      chip("genre", label);
      break;
    }
  }

  const preferHardcover = Boolean(
    take(
      rx(
        // Not a bare "gift": "Gift from the Sea" is a title.
        String.raw`\b(?:as a gift|as a present|for a gift|a gift|a present|gifts? for|presents? for|gift ideas?|zum verschenken|als geschenk|geschenkideen?|geschenke?)\b`,
      ),
    ),
  );

  // Author last, once the other constraints are out of the way: "by Murakami unter 12 €".
  let authorText: string | undefined;
  const by = rx(
    String.raw`\b(?:by|von|written by|geschrieben von)\s+([\p{L}][\p{L}.'’-]*(?:\s+[\p{L}][\p{L}.'’-]*){0,2})`,
  ).exec(rest);
  if (by?.[1]) {
    const words = by[1].split(" ");
    const end = words.findIndex((w) => AUTHOR_STOP.has(w.toLowerCase()));
    const name = (end === -1 ? words : words.slice(0, end)).join(" ");
    const first = words[0]!.toLowerCase();
    if (name && !ARTICLES.has(first) && !NOT_NAMES.has(first)) {
      authorText = name;
      const start = by.index;
      const stop = by[0].indexOf(by[1]) + name.length;
      rest = `${rest.slice(0, start)} ${rest.slice(start + stop)}`;
    }
  }

  const semanticText = rest
    .replace(LEAD_IN, " ")
    .replace(/\s+/g, " ")
    .replace(EDGE_FILLER, "")
    .replace(EDGE_FILLER, "")
    .trim();

  return {
    hard,
    soft: { preferShort, preferHardcover },
    ...(authorText ? { authorText } : {}),
    semanticText,
    chips,
  };
}

/** Which hard-constraint fields belong to each chip, for "remove this chip". */
const FIELDS: Record<Exclude<SearchConstraint, "like" | "author">, (keyof HardConstraints)[]> = {
  price: ["priceMinCents", "priceMaxCents"],
  pages: ["pagesMax"],
  language: ["language"],
  genre: ["genre"],
  format: ["format"],
  year: ["publishedYearMin", "publishedYearMax"],
};

/**
 * Drops the constraints the user removed (a chip's ×, `?ignore=price,language`). The
 * phrases stay out of `semanticText`: "under €15" with price ignored is not embedded.
 */
export function withoutIgnored(parse: QueryParse, ignore: readonly SearchConstraint[]): QueryParse {
  if (ignore.length === 0) return parse;
  const hard = { ...parse.hard };
  for (const constraint of ignore) {
    if (constraint === "like" || constraint === "author") continue;
    for (const field of FIELDS[constraint]) delete hard[field];
  }
  const { authorText, ...rest } = parse;
  return {
    ...rest,
    hard,
    ...(authorText && !ignore.includes("author") ? { authorText } : {}),
    chips: parse.chips.filter((c) => !ignore.includes(c.constraint)),
  };
}
