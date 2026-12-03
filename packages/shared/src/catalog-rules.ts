// Small, pure rules the normalizer applies to Open Library data: physical format,
// language, publication year, tags, price and stock. Each is deterministic (same input,
// same output) so the seed is reproducible.

import type { BookFormat, Language } from "./schemas/common";

/* ── Format ─────────────────────────────────────────────────────────────── */

/**
 * Open Library's free-text `physical_format` → our two formats. Anything else (ebook,
 * audio CD, board book, missing) is null and the edition is rejected.
 */
const FORMATS: Record<string, BookFormat> = {
  paperback: "PAPERBACK",
  "mass market paperback": "PAPERBACK",
  "trade paperback": "PAPERBACK",
  "perfect paperback": "PAPERBACK",
  "paper back": "PAPERBACK",
  papperback: "PAPERBACK", // a real typo in Open Library
  "pocket book": "PAPERBACK",
  softcover: "PAPERBACK",
  "soft cover": "PAPERBACK",
  taschenbuch: "PAPERBACK",
  broschiert: "PAPERBACK",
  kartoniert: "PAPERBACK",
  // German records spell the binding out ("kartonierte Ausgabe", checked 2026-12-03).
  "kartonierte ausgabe": "PAPERBACK",
  "broschierte ausgabe": "PAPERBACK",
  taschenbuchausgabe: "PAPERBACK",
  klappenbroschur: "PAPERBACK",
  broschur: "PAPERBACK",
  hardcover: "HARDCOVER",
  "hard cover": "HARDCOVER",
  hardback: "HARDCOVER",
  "library binding": "HARDCOVER",
  // A paperback rebound in hard covers for libraries; sold as a hardcover.
  turtleback: "HARDCOVER",
  "gebundene ausgabe": "HARDCOVER",
  gebunden: "HARDCOVER",
};

export function toFormat(physicalFormat: string | null | undefined): BookFormat | null {
  const key = (physicalFormat ?? "")
    .toLowerCase()
    .replace(/[^a-zäöü ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return FORMATS[key] ?? null;
}

/* ── Language ───────────────────────────────────────────────────────────── */

/**
 * Open Library languages ("/languages/ger" or "ger") → en / de. Every listed language
 * must be English or German: a record that also lists Estonian, Hebrew or Latin is a
 * translation, a bilingual edition we can't shelve, or a data error (the Estonian
 * Three-Body Problem lists "est, eng"). An English–German edition takes the first one.
 */
export function toLanguage(keys: readonly string[]): Language | null {
  const codes = keys.map((key) => key.split("/").pop());
  if (codes.length === 0 || codes.some((code) => code !== "eng" && code !== "ger")) return null;
  return codes[0] === "eng" ? "en" : "de";
}

/* ── Pages ──────────────────────────────────────────────────────────────── */

/**
 * The page count: `number_of_pages`, else the largest number in the free-text
 * `pagination` ("290 pages", "xvii, 312 p.", "171p" → 290, 312, 171; front-matter
 * roman numerals are ignored). Null for "p. cm." or "1 v. (unpaged)".
 */
export function toPages(
  numberOfPages: number | null | undefined,
  pagination?: string | null,
): number | null {
  if (numberOfPages && numberOfPages > 0) return numberOfPages;
  const numbers =
    (pagination ?? "")
      .match(/\d+/g)
      ?.map(Number)
      .filter((n) => n > 0) ?? [];
  return numbers.length > 0 ? Math.max(...numbers) : null;
}

/* ── Year ───────────────────────────────────────────────────────────────── */

/** "December 8, 2017" / "2003" / "März 2015" → 2017 / 2003 / 2015; "199x" → null. */
export function toYear(publishDate: string | null | undefined): number | null {
  const match = (publishDate ?? "").match(/\b(1[5-9]\d\d|20\d\d)\b/);
  return match ? Number(match[1]) : null;
}

/* ── Tags ───────────────────────────────────────────────────────────────── */

/** Subjects too generic, or about the copy rather than the book. */
const GENERIC = new Set([
  "fiction",
  "general",
  "nonfiction",
  "non-fiction",
  "roman",
  "romans",
  "literature",
  "fictional works",
  "english literature",
  "american literature",
  "german literature",
  "english fiction",
  "american fiction",
  "british and irish fiction",
  "juvenile fiction",
  "juvenile literature",
  "juvenile works",
  "young adult fiction",
  "children's fiction",
  "popular works",
  "readers",
  "large type books",
  "large print books",
  "new york times bestseller",
  "new york times reviewed",
  "open library staff picks",
  "long now manual for civilization",
  "accessible book",
  "protected daisy",
  "in library",
  "english language",
  "amerikanisches englisch",
  "englisch",
  "spanish language materials",
  "criticism and interpretation",
  "translations into chinese",
  "chang pian xiao shuo",
  "adaptations",
  "audiobooks",
  "romance-language fiction",
  "drama",
]);

/** Noise by shape: reading levels, machine tags, award and list markers. */
const NOISE = [
  /^reading level/,
  /[[\]:=_]/,
  /^nyt\b/,
  /^award\b/,
  /\bbestseller\b/,
  /language materials$/, // "arabic language materials": a library shelving label
  // Library labels for graded readers: say who it's for, not what it's about.
  /^readers\b|\breaders for\b|\bfor foreign speakers\b|\bhigh interest-low vocabulary\b/,
  /\bmorceaux choisis\b/, // "lectures et morceaux choisis": French, no accents to catch it
  // Spanish and French without accents: "totalitarismo", "censura", "guerre mondiale".
  /ismo\b|\b(?:juegos|cuentos|vida|censura|amistad|hombres|campamentos|entre)\b/,
  /\b(?:pouvoir|guerres?|vie|correspondants|policier|societes?|secretes?|batailles)\b|^roman (?:a|adolescent|policier)\b/,
  // A Spanish or French function word inside the tag ("violencia en la familia", "cours et
  // courtisans", "amor no correspondido"). Only inside: "las vegas" and "los angeles" stay.
  /\s(?:y|et|en|la|le|les|des|de|du|del|el|no|au|aux)\s/,
  /\b(?:amor|guerras?|violencia|imaginari[ao]s?|imaginaires?|fantastique)\b/,
  // A bracket opened and never closed: "contrãole (psychologie" (cut off at the source).
  /\([^)]*$/,
  // French and Spanish subjects without accents: "romans, nouvelles", "novela juvenil".
  /\bnouvelles\b|\bpour la jeunesse\b|\bnovela\b|\bhistoire\b|\bliteratura\b/,
];

/**
 * Accents German never uses: marks Spanish, French, Portuguese… subjects ("ficción",
 * "romans, nouvelles", "biografía"). Tags are for English and German readers, so those
 * go. German umlauts and ß are kept.
 */
const FOREIGN = /[áéíóúñçèàêâîôûœ]/;

/**
 * Letters outside plain Latin, German umlauts and ß: other languages ("ameriška
 * književnost", "oświȩcim") and broken encodings ("ravensbruc̈k", "franc-macʹonnerie").
 * Checked after NFC, so a correctly encoded "ü" passes. Typographic apostrophes are fine.
 */
const OUTSIDE_SHOP_LETTERS = /[^\p{ASCII}äöüß’]/u;

/** BISAC-style "Fiction, thrillers, suspense" / "Fiction / Literary" → its parts. */
const BISAC = /^(?:juvenile |young adult )?(?:fiction|nonfiction)\s*[,/]\s*/;

/**
 * Open Library subjects → our tags: lowercase, trimmed, deduplicated, at most `max`.
 * - "Fiction, thrillers, suspense" → "thrillers", "suspense" (BISAC parts, minus "general")
 * - "Emotions, fiction" → "emotions"; "(fictional works by one author)" asides removed
 * - "Totalitarianism -- Fiction." → "totalitarianism" (library subdivisions and full stops)
 * - generic labels, reading levels, machine tags and non-English/German subjects dropped
 */
export function toTags(subjects: readonly string[], max = 12): string[] {
  const tags: string[] = [];
  const add = (raw: string) => {
    const tag = raw
      .normalize("NFC")
      .toLowerCase()
      .replace(/\([^)]*\)/g, "")
      // Library subdivisions: "totalitarianism -- fiction." / "love—fiction" → the topic.
      .replace(/\s*(?:--|—|–).*$/, "")
      .replace(/\.+$/, "")
      .replace(/,\s*(?:fiction|juvenile fiction|juvenile literature|roman)$/, "")
      .replace(/\s+/g, " ")
      .trim();
    if (
      tag.length < 2 ||
      tag.length > 50 ||
      GENERIC.has(tag) ||
      NOISE.some((pattern) => pattern.test(tag)) ||
      FOREIGN.test(tag) ||
      OUTSIDE_SHOP_LETTERS.test(tag) ||
      tags.includes(tag)
    ) {
      return;
    }
    tags.push(tag);
  };
  for (const subject of subjects) {
    const lower = subject.toLowerCase().trim();
    if (BISAC.test(lower))
      lower
        .replace(BISAC, "")
        .split(/\s*[,/]\s*/)
        .forEach(add);
    else add(lower);
    if (tags.length >= max) break;
  }
  return tags.slice(0, max);
}

/* ── Edition kind ───────────────────────────────────────────────────────── */

/**
 * Phrases that mark an edition as a study aid, a summary or a language-learning edition
 * rather than the book itself ("Webster's German Thesaurus Edition for ESL, EFL, TOEFL",
 * "Summary of Atomic Habits", "Lektüreschlüssel zu Faust", an abridged retelling). Matched
 * as phrases, in context: "workbook for", not "workbook", so "The Anxiety and Phobia
 * Workbook" stays; "unabridged" and "Der Thesaurus" don't match.
 */
const NOT_THE_BOOK: readonly [RegExp, string][] = [
  [/\bthesaurus edition\b/, "thesaurus edition"],
  [/\b(?:toefl|toeic|ielts|esl|efl)\b/, "language-learning edition"],
  [/\bstudy guide\b|\bstudy notes\b|\breader'?s guide to\b/, "study guide"],
  [/\b(?:sparknotes|cliffs ?notes|york notes|bookrags|shmoop|litcharts)\b/, "study guide"],
  [
    /(?:^|\s)(?:lektüreschlüssel|königs? erläuterungen|lernhilfe|interpretationshilfe|textanalyse und interpretation)(?:\s|$)/,
    "study guide",
  ],
  [
    /^(?:a )?summary (?:of|and analysis of|&)\s|\bsummary and analysis\b|\bsummary & analysis\b/,
    "summary only",
  ],
  [/\bworkbook (?:for|to|on)\b|(?:arbeitsheft|übungsheft) zu\b/, "workbook for another book"],
  [
    /\bexam prep(?:aration)?\b|\btest prep(?:aration)?\b|\babiturvorbereitung\b/,
    "exam preparation",
  ],
  [
    /(?<!un)abridged\b|\bgekürzte? (?:ausgabe|fassung)\b|\bgraded reader\b/,
    "abridged or graded edition",
  ],
  [/\b(?:comprehension|reading) (?:questions|exercises)\b/, "reading exercises"],
];

/**
 * A bundle of several books sold as one ("Sally Rooney 3 Books Collection Set", "Box Set",
 * "Bücherset", "Sammelband 1–3"). Live search results list these among an author's works;
 * the shop sells the books themselves. The hand-checked series data models real box sets
 * separately (Work.seriesCovers), so the seed's curated ones are not affected.
 */
export function isBoxSet(title: string | null | undefined): boolean {
  return /\b(?:\d+|three|four|five|six|seven)[- ]books?\b.*\b(?:set|collection)\b|\bbox(?:ed)? ?set\b|\bcollection set\b|\bbücher-?set\b|\bsammelband\b|\bschuber\b/i.test(
    title ?? "",
  );
}

/** Imprints that only reprint public-domain texts as study or vocabulary editions. */
const STUDY_IMPRINTS = /\bicon (?:classics|group international)\b|\bwebster'?s\b/;

/**
 * Why an edition is not the book itself (a study guide, summary, thesaurus or abridged
 * edition), or null when it is. Reads the title, subtitle, full title, edition name and
 * publisher, lowercased.
 */
export function notTheBookReason(texts: {
  title?: string | null;
  subtitle?: string | null;
  fullTitle?: string | null;
  editionName?: string | null;
  publisher?: string | null;
}): string | null {
  const text = [texts.title, texts.subtitle, texts.fullTitle, texts.editionName]
    .filter(Boolean)
    .join(" · ")
    .toLowerCase();
  for (const [pattern, reason] of NOT_THE_BOOK) if (pattern.test(text)) return reason;
  if (STUDY_IMPRINTS.test((texts.publisher ?? "").toLowerCase())) return "study-edition imprint";
  return null;
}

/* ── Price and stock ────────────────────────────────────────────────────── */

/** Stable 32-bit hash (FNV-1a) so a given ISBN always gets the same price and stock. */
function hash(text: string, salt: string): number {
  let h = 0x811c9dc5;
  for (const char of `${salt}:${text}`) {
    h ^= char.codePointAt(0)!;
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Every allowed price in cents: whole euros or .99, inside the range (inclusive). */
function priceSteps(minEuros: number, maxEuros: number): number[] {
  const steps: number[] = [];
  for (let euros = minEuros; euros <= maxEuros; euros++) {
    steps.push(euros * 100);
    if (euros < maxEuros) steps.push(euros * 100 + 99);
  }
  return steps;
}

const PRICES: Record<BookFormat, number[]> = {
  PAPERBACK: priceSteps(8, 15), // €8.00 … €15.00
  HARDCOVER: priceSteps(18, 30), // €18.00 … €30.00
};

/**
 * One fixed price per edition (Buchpreisbindung: no sales, no compare-at price), picked
 * deterministically from the ISBN: paperback €8–15, hardcover €18–30, ending in .00 or
 * .99. No free source has real prices.
 */
export function priceFor(isbn: string, format: BookFormat): number {
  const steps = PRICES[format];
  return steps[hash(isbn, "price") % steps.length]!;
}

/** Demo stock 0–40 from the ISBN; about 1 in 12 editions is out of stock. */
export function stockFor(isbn: string): number {
  const h = hash(isbn, "stock");
  return h % 12 === 0 ? 0 : 1 + (h % 40);
}
