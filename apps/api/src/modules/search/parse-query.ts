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
  /** "like The Hobbit" / "wie Der Hobbit", as typed; matched by trigram against titles. */
  likeText?: string;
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
/** A year; year phrases may end with the German verb: "nach 2015 erschienen". */
const YEAR = String.raw`(1[5-9]\d\d|20\d\d)`;

const toCents = (n: string) => Math.round(Number(n.replace(",", ".")) * 100);
const euro = (cents: number) => `€${cents % 100 ? (cents / 100).toFixed(2) : cents / 100}`;

/* ── Vocabulary ─────────────────────────────────────────────────────────── */

/**
 * "under €12" / "unter 12 Euro" is strict: a €12.00 book does not qualify. "up to",
 * "bis", "höchstens" include the amount. A strict limit is stored one cent lower, so the
 * filter stays a plain `price_cents <= max` everywhere.
 */
const STRICT_PRICE_MAX =
  /^(?:under|below|less than|cheaper than|unter|weniger als|billiger als)\b/i;
const PRICE_MAX_WORDS = String.raw`under|below|less than|cheaper than|up to|at most|max(?:imum|\.)?|no more than|unter|bis|höchstens|maximal|weniger als|billiger als|nicht mehr als`;
const PRICE_MIN_WORDS = String.raw`over|above|more than|at least|from|starting at|über|ueber|ab|mindestens|mehr als`;
const PAGES_MAX_WORDS = String.raw`under|below|less than|fewer than|at most|max(?:imum|\.)?|up to|no more than|unter|weniger als|höchstens|maximal|bis`;
const PAGES = String.raw`(?:pages?|pp\.?|seiten|s\.)`;

/** Ordered: the first match wins, and "science fiction" must win over "science". */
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

/**
 * Filler trimmed from the edges of the semantic text. At the start, "set in", "in", "auf"
 * and "for" stay: "set in Tokyo", "in Berlin", "for adults" are the meaning. At the end
 * they are only what a removed constraint left behind ("… in", "… for").
 */
const FILLER = String.raw`and|or|but|a|an|the|some|und|oder|aber|ein|eine|einen|etwas|books?|novels?|bücher|buch|romane?|something|please|bitte`;
const LEADING_FILLER = rx(String.raw`^(?:\s|[,.;:!?-]|\b(?:${FILLER})\b)+`);
const TRAILING_FILLER = rx(
  String.raw`(?:\s|[,.;:!?-]|\b(?:${FILLER}|in|auf|set|for|für|with|mit)\b)+$`,
);

/**
 * "books like The Hobbit", "similar to Dune", "wie Der Hobbit": group 1 is the phrase,
 * group 2 the title, up to a connector ("but", "aber", "for", "that"), punctuation or the
 * end. Not after "I'd" / "would" ("I'd like a short book" is not a title).
 */
const LIKE = rx(
  String.raw`(?<!\b(?:i|i'd|we|you|they|would|'d|würde|möchte)\s+)\b(?:(?:books?|novels?|something|anything|bücher|romane?|etwas)\s+)?(similar to|in the style of|in the vein of|like|ähnlich wie|so wie|wie|im stile? von)\s+(.+?)(?=\s+(?:but|aber|for|für|that|which|with|mit|only|nur)\b|[,;!?]|\s*$)`,
);
/**
 * "books like these", "something like that": not a title to look up, when typed in
 * lowercase. Capitalised, it is one: "like It" (Stephen King), "wie Es".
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
      String.raw`\b(?:published |erschienen )?(?:between|zwischen|von|from)\s+${YEAR}\s*(?:and|und|bis|to|-|–)\s*${YEAR}\b(?:\s+(?:erschienen|veröffentlicht|published))?`,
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
          String.raw`\b(?:published after|after|newer than|erschienen nach|nach|neuer als)\s+${YEAR}\b(?:\s+(?:erschienen|veröffentlicht|published))?`,
        ),
      );
      const since =
        !after &&
        take(
          rx(
            String.raw`\b(?:published since|since|from|seit|ab)\s+${YEAR}\b(?:\s+(?:erschienen|veröffentlicht|published))?`,
          ),
        );
      const before = take(
        rx(
          String.raw`\b(?:published before|before|older than|erschienen vor|vor|älter als)\s+${YEAR}\b(?:\s+(?:erschienen|veröffentlicht|published))?`,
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
    if (max && maxValue) {
      const cents = toCents(maxValue);
      const strict = STRICT_PRICE_MAX.test(max[0].trim());
      hard.priceMaxCents = strict ? cents - 1 : cents;
      chip("price", `${strict ? "Under" : "Up to"} ${euro(cents)}`);
    }
    const min = take(rx(String.raw`\b(?:${PRICE_MIN_WORDS})\s*(?:€\s*${NUM}|${NUM}\s*${CUR})`));
    const minValue = min?.[1] ?? min?.[2];
    if (minValue) {
      hard.priceMinCents = toCents(minValue);
      chip("price", `Over ${euro(hard.priceMinCents)}`);
    }
    // A price with no direction ("Krimi 15 Euro", "fantasy for 15€") is a budget: a maximum.
    if (hard.priceMaxCents === undefined && hard.priceMinCents === undefined) {
      const budget = take(
        rx(
          String.raw`(?:\b(?:for|für|around|about|um|etwa|ca\.?)\s*)?(?:€\s*${NUM}|${NUM}\s*${CUR})`,
        ),
      );
      const budgetValue = budget?.[1] ?? budget?.[2];
      if (budgetValue) {
        // A budget includes its amount: "a Krimi for 15 €" may cost exactly €15.
        hard.priceMaxCents = toCents(budgetValue);
        chip("price", `Up to ${euro(hard.priceMaxCents)}`);
      }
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

  // Every match goes: "a short book for a train ride" leaves nothing of either behind.
  const SHORT = rx(
    String.raw`\b(?:for (?:a|the|my) )?(?:train|plane|bus) (?:ride|journey|trip)\b|\b(?:für (?:die|eine) )?(?:zugfahrt|bahnfahrt|flugreise)\b|\b(?:short(?! stor(?:y|ies))|shorter|quick reads?|easy reads?|novellas?|kurze?[nrs]?|kürzere?[nrs]?|schnell gelesen|für zwischendurch)\b`,
  );
  let preferShort = false;
  while (take(SHORT)) preferShort = true;
  if (preferShort) chip("short", `Short reads first (under ${SHORT_PAGES} pages)`);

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
  // Already only hardcovers ("fantasy hardcover as a gift"): the preference says nothing.
  if (preferHardcover && hard.format !== "HARDCOVER") chip("gift", "Gift: hardcovers first");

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

  rest = rest.replace(LEAD_IN, " ");

  // "like X" last: every other constraint is out of `rest` by now, so X runs to a
  // connector or the end ("wie Der Name der Rose auf Deutsch" → "Der Name der Rose").
  let likeText: string | undefined;
  const like = LIKE.exec(rest);
  if (like?.[2]) {
    const title = like[2].trim().replace(/[\s,.;:!?-]+$/u, "");
    const german = /^(?:ähnlich wie|so wie|wie|im stile? von)$/iu.test(like[1]!);
    // German "wie" is an everyday word: only before a capitalised title.
    const pronoun = NOT_TITLES.has(title.toLowerCase()) && !/^\p{Lu}/u.test(title);
    if (title && !pronoun && (!german || /^[\p{Lu}\d]/u.test(title))) {
      likeText = title;
      rest = `${rest.slice(0, like.index)} ${rest.slice(like.index + like[0].length)}`;
    }
  }

  const semanticText = rest
    .replace(/\s+/g, " ")
    .replace(LEADING_FILLER, "")
    .replace(TRAILING_FILLER, "")
    .trim();

  return {
    hard,
    soft: { preferShort, preferHardcover },
    ...(authorText ? { authorText } : {}),
    ...(likeText ? { likeText } : {}),
    semanticText,
    chips,
  };
}

/** Which hard-constraint fields belong to each chip, for "remove this chip". */
const FIELDS: Record<
  Exclude<SearchConstraint, "like" | "author" | "short" | "gift">,
  (keyof HardConstraints)[]
> = {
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
    if (constraint === "short" || constraint === "gift") continue;
    for (const field of FIELDS[constraint]) delete hard[field];
  }
  const { authorText, likeText, ...rest } = parse;
  return {
    ...rest,
    hard,
    soft: {
      preferShort: parse.soft.preferShort && !ignore.includes("short"),
      preferHardcover: parse.soft.preferHardcover && !ignore.includes("gift"),
    },
    ...(authorText && !ignore.includes("author") ? { authorText } : {}),
    ...(likeText && !ignore.includes("like") ? { likeText } : {}),
    chips: parse.chips.filter((c) => !ignore.includes(c.constraint)),
  };
}
