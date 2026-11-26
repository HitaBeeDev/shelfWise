import {
  type AuthorRef,
  isbnFromQuery,
  type ParsedQuery,
  type SearchChip,
  type SearchConstraint,
  type SearchResultItem,
} from "@shelfwise/shared";

import type { MockProduct } from "./data/catalog";
import { db } from "./db";

/**
 * A deliberately naive, bilingual stand-in for Phase 12's `parseQuery()` + hybrid search:
 * regexes for hard constraints, keyword overlap instead of embeddings. It returns the real
 * response shape, so the search UI is complete before pgvector exists.
 */

const GENRE_WORDS: [RegExp, string, string][] = [
  [/\b(mystery|mysteries|crime|detective|krimis?|whodunn?it)\b/i, "mystery", "Mystery"],
  [/\b(thrillers?|spannende?r?)\b/i, "thriller", "Thriller"],
  [/\b(fantasy)\b/i, "fantasy", "Fantasy"],
  [/\b(sci-?fi|science fiction)\b/i, "science-fiction", "Science fiction"],
  [/\b(romance|love story|liebesroman)\b/i, "romance", "Romance"],
  [/\b(classics?|klassiker)\b/i, "classics", "Classics"],
  [/\b(historical|historischer?)\b/i, "historical", "Historical fiction"],
];

const STOPWORDS = new Set(
  "a an the and or but for of in on at to with set some something book books novel read reading about that this ein eine einen der die das und mit fuer für im am zum ich".split(
    " ",
  ),
);

const euro = (cents: number) => `€${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;

function levenshtein(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = i - 1;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = row[j] ?? 0;
      row[j] = Math.min(
        (row[j] ?? 0) + 1,
        (row[j - 1] ?? 0) + 1,
        prev + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      prev = temp;
    }
  }
  return row[b.length] ?? 0;
}

/** Typo-tolerant author lookup ("Murakmi" → Haruki Murakami), like pg_trgm will do. */
export function findAuthor(text: string): AuthorRef | null {
  const needle = text.toLowerCase().trim();
  let best: { ref: AuthorRef; distance: number } | null = null;
  for (const author of db.authors) {
    const name = author.name.toLowerCase();
    const parts = [name, ...name.split(" ")];
    const distance = Math.min(...parts.map((p) => levenshtein(needle, p)));
    if (distance <= 2 && (!best || distance < best.distance)) {
      best = { ref: { id: author.id, slug: author.slug, name: author.name }, distance };
    }
  }
  return best?.ref ?? null;
}

/** "like The Hobbit" → the closest active title ("Hobit" still works). */
function findTitle(text: string): MockProduct | null {
  const needle = text
    .toLowerCase()
    .replace(/^(the|der|die|das)\s+/, "")
    .trim();
  let best: { p: MockProduct; distance: number } | null = null;
  for (const p of db.products) {
    const title = p.title.toLowerCase().replace(/^(the|der|die|das)\s+/, "");
    const distance = title.startsWith(needle) ? 0 : levenshtein(needle, title);
    if (distance <= 3 && (!best || distance < best.distance)) best = { p, distance };
  }
  return best?.p ?? null;
}

interface Interpretation {
  parsed: ParsedQuery;
  chips: SearchChip[];
  likeBook: MockProduct | null;
  author: AuthorRef | null;
  keywords: string[];
}

export function interpret(query: string, ignore: SearchConstraint[]): Interpretation {
  let rest = ` ${query.toLowerCase()} `;
  const ignored = new Set(ignore);
  const hard: ParsedQuery["hard"] = {};
  const chips: SearchChip[] = [];
  const take = (re: RegExp) => {
    const match = re.exec(rest);
    if (match) rest = rest.replace(match[0], " ");
    return match;
  };
  const add = (constraint: SearchConstraint, label: string, apply: () => void) => {
    if (ignored.has(constraint)) return;
    apply();
    chips.push({ constraint, label });
  };

  // "like The Hobbit" / "similar to Dune" / "wie Der Hobbit" — up to "but" / "aber" / end.
  let likeBook: MockProduct | null = null;
  const like = take(
    /\b(?:like|similar to|wie)\s+(.+?)(?=\s+(?:but|aber|for|für|under|unter)\b|$)/i,
  );
  if (like?.[1]) {
    likeBook = findTitle(like[1]);
    const found = likeBook;
    if (found) add("like", `Like: ${found.title}`, () => undefined);
    if (ignored.has("like")) likeBook = null;
  }

  // Pages first, so "unter 200 Seiten" is never read as a price. "short" is soft.
  const pages = take(/\b(?:under|less than|unter|max)\s*(\d+)\s*(?:pages|seiten)\b/i);
  if (pages?.[1]) {
    const max = Number(pages[1]);
    add("pages", `Under ${max} pages`, () => (hard.pagesMax = max));
  }
  // Price: under €15, unter 12 Euro, bis 12€, below 15 euros, less than 15
  const price = take(
    /\b(?:under|below|less than|unter|bis|max(?:imal)?)\s*€?\s*(\d+(?:[.,]\d{1,2})?)(?!\s*(?:pages|seiten))\s*(?:€|eur(?:o|os)?)?/i,
  );
  if (price?.[1]) {
    const cents = Math.round(Number(price[1].replace(",", ".")) * 100);
    // "under"/"unter" is strict (a €12.00 book is not under €12); "bis"/"max" include it.
    const strict = !/^(?:bis|max)/i.test(price[0]);
    add(
      "price",
      `${strict ? "Under" : "Up to"} ${euro(cents)}`,
      () => (hard.priceMaxCents = strict ? cents - 1 : cents),
    );
  }
  if (take(/\b(cheap|günstig|guenstig|budget)\b/i) && hard.priceMaxCents === undefined) {
    add("price", "Under €12", () => (hard.priceMaxCents = 1200));
  }

  let preferShort = false;
  if (take(/\b(short|quick read|train ride|kurz(?:e[rs]?)?|novella)\b/i)) {
    add("short", "Short reads first (under 250 pages)", () => (preferShort = true));
  }

  // Language
  if (take(/\b(in german|auf deutsch|german books?|deutsche?s? bücher|deutsch)\b/i)) {
    add("language", "In German", () => (hard.language = "de"));
  } else if (take(/\b(in english|auf englisch|english books?|englisch)\b/i)) {
    add("language", "In English", () => (hard.language = "en"));
  }

  // Format
  if (take(/\b(paperback|taschenbuch)\b/i)) {
    add("format", "Paperback", () => (hard.format = "PAPERBACK"));
  } else if (take(/\b(hardcover|hardback|gebunden(?:e|es)?)\b/i)) {
    add("format", "Hardcover", () => (hard.format = "HARDCOVER"));
  }

  // Year
  const year = take(/\b(?:published after|after|since|nach|seit)\s+(\d{4})\b/i);
  if (year?.[1]) {
    const min = Number(year[1]);
    add("year", `Published after ${min}`, () => (hard.publishedYearMin = min));
  }

  // Author: "by Murakami" / "von Dürrenmatt" (one or two words)
  let author: AuthorRef | null = null;
  const by = take(/\b(?:by|von)\s+([a-zäöüß.]+(?:\s+[a-zäöüß.]+)?)/i);
  if (by?.[1]) {
    author = findAuthor(by[1]) ?? findAuthor(by[1].split(" ").at(-1) ?? "");
    const found = author;
    if (found) add("author", `By ${found.name}`, () => (hard.author = found.slug));
    if (ignored.has("author")) author = null;
  }

  // Genre words
  for (const [re, slug, label] of GENRE_WORDS) {
    if (take(re)) {
      if (!hard.genre) add("genre", label, () => (hard.genre = slug));
      break;
    }
  }

  let preferHardcover = false;
  if (take(/\b(gift|present|geschenk)\b/i)) {
    add("gift", "Gift: hardcovers first", () => (preferHardcover = true));
  }

  const semanticText = rest
    .replace(/\b(but|aber|for adults|für erwachsene)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  const keywords = semanticText
    .split(/[^a-zäöüß0-9-]+/i)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));

  return {
    parsed: {
      hard,
      soft: { preferShort, preferHardcover },
      ...(likeBook ? { likeTitle: likeBook.title } : {}),
      semanticText,
    },
    chips,
    likeBook,
    author,
    keywords,
  };
}

/** Hard constraints are never relaxed: these are plain filters. Out-of-stock is always out. */
function passesHard(p: MockProduct, hard: ParsedQuery["hard"]): boolean {
  const genre = hard.genre;
  const inGenre =
    !genre ||
    p.genre.slug === genre ||
    // "mystery" also matches crime-tagged books in other genres (Der Name der Rose).
    (genre === "mystery" && p.tags.some((t) => t === "krimi" || t.includes("mystery")));
  return (
    p.isActive &&
    p.stock > 0 &&
    inGenre &&
    (hard.priceMaxCents === undefined || p.priceCents <= hard.priceMaxCents) &&
    (hard.priceMinCents === undefined || p.priceCents >= hard.priceMinCents) &&
    (hard.pagesMax === undefined || p.pages <= hard.pagesMax) &&
    (!hard.language || p.language === hard.language) &&
    (!hard.format || p.format === hard.format) &&
    (hard.publishedYearMin === undefined || p.publishedYear >= hard.publishedYearMin) &&
    (!hard.author || p.authors.some((a) => a.author.slug === hard.author))
  );
}

export function runSearch(query: string, ignore: SearchConstraint[]) {
  // An ISBN: exactly that edition or nothing, like the API.
  const isbn = isbnFromQuery(query);
  if (isbn) {
    const p = db.products.find((product) => product.isbn === isbn && product.isActive);
    return {
      interpretation: interpret("", []),
      items: p ? [{ p, reasons: [`ISBN ${isbn}`] }] : [],
      isbn,
    };
  }
  const interpretation = interpret(query, ignore);
  const { parsed, likeBook, keywords } = interpretation;

  const hasHardConstraints = Object.values(parsed.hard).some((v) => v !== undefined);
  const scored = db.products
    .filter((p) => passesHard(p, parsed.hard))
    .filter((p) => !likeBook || p.workId !== likeBook.workId)
    .map((p) => {
      const haystack =
        `${p.title} ${p.authorNames} ${p.description} ${p.tags.join(" ")}`.toLowerCase();
      const reasons: string[] = keywords.filter((k) => haystack.includes(k));
      let score = reasons.length * 2;
      if (likeBook) {
        const shared = p.tags.filter((t) => likeBook.tags.includes(t));
        score += (p.genre.id === likeBook.genre.id ? 3 : 0) + shared.length;
        reasons.push(...shared.slice(0, 2));
      }
      if (parsed.soft.preferShort && p.pages < 250) score += 1.5;
      if (parsed.soft.preferHardcover && p.format === "HARDCOVER") score += 1;
      score += p.ratingAvg / 10;
      for (const chip of interpretation.chips) {
        if (chip.constraint !== "like") reasons.push(chip.label.toLowerCase());
      }
      return { p, score, reasons };
    })
    // Hard filters already narrow the list, so everything that passes them is ranked (like
    // the real vector search, which always returns the nearest books). Only pure free-text
    // queries need a keyword or "like X" match to count as a result.
    .filter(({ score }) => hasHardConstraints || (keywords.length === 0 && !likeBook) || score >= 1)
    .sort((a, b) => b.score - a.score);

  // One edition per work: hits are sorted best first, so the first one per work wins and
  // the work's other editions show up as "also in hardcover".
  const byWork = new Map<string, { p: MockProduct; reasons: string[] }>();
  for (const hit of scored) {
    if (!byWork.has(hit.p.workId)) byWork.set(hit.p.workId, hit);
  }

  const items = [...byWork.values()].map(({ p, reasons }) => ({
    p,
    reasons: [...new Set(reasons)],
  }));
  return { interpretation, items, isbn: null };
}

export function toResultItem(
  p: MockProduct,
  reasons: string[],
  toSummary: (p: MockProduct) => Omit<SearchResultItem, "matchReasons" | "alsoAvailableIn">,
): SearchResultItem {
  return {
    ...toSummary(p),
    matchReasons: reasons.slice(0, 4),
    alsoAvailableIn: db.products
      .filter((o) => o.workId === p.workId && o.id !== p.id && o.isActive && o.stock > 0)
      .map((o) => ({ slug: o.slug, format: o.format, priceCents: o.priceCents })),
  };
}

/**
 * "Did you mean …?" like the API, simplified: a misspelt word (5+ letters, 1 edit, 2 from
 * 8 letters) swapped for the nearest word of the catalog's titles, authors and
 * descriptions, kept only when the corrected search finds books.
 */
export function didYouMean(query: string, ignore: SearchConstraint[]) {
  const vocabulary = new Map<string, number>();
  for (const p of db.products.filter((product) => product.isActive)) {
    for (const word of `${p.title} ${p.authorNames} ${p.description}`
      .toLowerCase()
      .match(/\p{L}+/gu) ?? []) {
      vocabulary.set(word, (vocabulary.get(word) ?? 0) + 1);
    }
  }
  let changed = false;
  const corrected = query.replace(/\p{L}+/gu, (word) => {
    const w = word.toLowerCase();
    if (w.length < 5 || vocabulary.has(w)) return word;
    const max = w.length >= 8 ? 2 : 1;
    let best: [string, number, number] | null = null;
    for (const [candidate, freq] of vocabulary) {
      if (Math.abs(candidate.length - w.length) > max) continue;
      const d = levenshtein(w, candidate);
      if (d <= max && (!best || d < best[1] || (d === best[1] && freq > best[2]))) {
        best = [candidate, d, freq];
      }
    }
    if (!best) return word;
    changed = true;
    return best[0];
  });
  if (!changed) return null;
  const { items, interpretation } = runSearch(corrected, ignore);
  return items.length > 0 ? { query: corrected, items, interpretation } : null;
}
