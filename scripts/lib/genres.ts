// Genre by rules (CHECKLIST 8.2): a lookup table of subject patterns per genre, applied
// to every Open Library subject a book has. Not by hand, and not just "whichever catalog
// subject found the book first" (that filed The Martian under thriller). Pure.

import type { GenreSlug } from "../catalog-plan.ts";

/**
 * A subject that marks a work of fiction. Not "nonfiction" / "non-fiction" (the first
 * version matched those, so every nonfiction book looked like a novel), and not machine
 * tags like "nyt:paperback-nonfiction=2018-06-03".
 */
const FICTION = /(?<!non[- ]?)fiction|\bnovels?\b|\broman(?:e|s)?\b|stories|erzählung|\bnovela\b/;
/** Subjects about lists and shelves, not the book ("long now manual for civilization"). */
const IGNORED = /long now manual|staff picks|reading level|bestseller|large type|accessible book/;

const isFictionSubject = (subject: string) => !subject.includes(":") && FICTION.test(subject);

interface GenreRule {
  genre: GenreSlug;
  pattern: RegExp;
  /** Nonfiction genres don't compete for a book any subject marks as fiction. */
  nonfiction?: boolean;
}

/**
 * English and German patterns per genre (Open Library subjects are lowercased first).
 * Order breaks ties: the more specific genre first.
 */
export const GENRE_RULES: readonly GenreRule[] = [
  {
    genre: "science-fiction",
    pattern:
      /science.?fiction|sci-fi|dystopi|space (?:opera|travel|flight|ships?|colonies)|time travel|robots?\b|androids?|extraterrestrial|aliens?\b|cyberpunk|zukunftsroman/,
  },
  {
    genre: "fantasy",
    pattern:
      /fantasy|\bmagic\b|\bmagie\b|wizards?|witches|dragons?|elves|fairies|zauber|hexen|drachen|mythical creatures/,
  },
  {
    genre: "mystery",
    pattern:
      /myster(?:y|ies)|detective|\bkrimi|kriminal|\bcrime\b|murder|sleuths?|whodunit|private investigators|police procedural|\bmord\b/,
  },
  {
    genre: "thriller",
    pattern:
      /thriller|suspense|spannung|horror|espionage|spies|\bspy\b|serial murderers|psychopath|gruselgeschichte/,
  },
  {
    genre: "romance",
    pattern:
      /romance|love stories|\blove, fiction|liebesroman|liebesgeschichte|romantic (?:comedy|suspense)|man-woman relationships/,
  },
  {
    genre: "historical",
    pattern:
      /historical fiction|fiction, historical|historische?r? roman|historischer? |world war.*fiction|fiction.*world war|regency/,
  },
  {
    genre: "classics",
    pattern: /\bclassics?\b|classic literature|klassiker|klassische literatur/,
  },
  {
    genre: "literary",
    pattern:
      /literary fiction|fiction[,/] literary|psychological fiction|domestic fiction|short stories|kurzgeschichten|erzählungen|coming of age|bildungsroman|magic realism/,
  },
  {
    genre: "biography",
    pattern: /biograph|autobiograph|memoir|erinnerungen|lebenserinnerungen|tagebücher|diaries/,
    nonfiction: true,
  },
  {
    genre: "history",
    pattern:
      /^history$|^geschichte$|, history\b|history, |world war|weltkrieg|holocaust|military|warfare|zeitgeschichte|civilization/,
    nonfiction: true,
  },
  {
    genre: "science",
    pattern:
      /popular (?:science|works)|\bscience\b(?! fiction)|physics|biology|astronomy|cosmology|evolution|naturwissenschaft|mathemati|neuroscience|\bbrain\b|psychology|genetics|climat/,
    nonfiction: true,
  },
];

/** Head start for the genre of the catalog subject that found the book. */
const PRIOR = 0.5;
/** Fiction whose work first appeared before this year counts as a classic. */
const CLASSIC_BEFORE = 1930;
const CLASSIC_BOOST = 2;

const FICTION_GENRES = new Set<GenreSlug>([
  "mystery",
  "thriller",
  "fantasy",
  "science-fiction",
  "romance",
  "literary",
  "historical",
  "classics",
]);

/**
 * The best-matching genre: one point per subject that matches the genre's pattern, the
 * catalog subject's genre (`prior`) a half-point head start, and old fiction a boost
 * toward classics. With no match at all, the prior wins.
 */
export function assignGenre(
  subjects: readonly string[],
  options: { prior: GenreSlug; firstPublishedYear?: number | null },
): GenreSlug {
  const cleaned = [...new Set(subjects.map((s) => s.toLowerCase().trim()))].filter(
    (subject) => subject !== "" && !IGNORED.test(subject),
  );
  // A novel tagged "Self-actualization (Psychology)" is still a novel (Kafka on the
  // Shore: 7 fiction subjects, 2 psychology ones). When fiction subjects outnumber the
  // ones matching nonfiction genres, nonfiction genres are out.
  const fictionSubjects = cleaned.filter(isFictionSubject).length;
  const nonfictionSubjects = cleaned.filter(
    (subject) =>
      !isFictionSubject(subject) &&
      GENRE_RULES.some((rule) => rule.nonfiction && rule.pattern.test(subject)),
  ).length;
  const isFiction = fictionSubjects > nonfictionSubjects;
  const scores = new Map<GenreSlug, number>([[options.prior, PRIOR]]);
  for (const rule of GENRE_RULES) {
    if (rule.nonfiction && isFiction) continue;
    const hits = cleaned.filter(
      (subject) => rule.pattern.test(subject) && !(rule.nonfiction && isFictionSubject(subject)),
    ).length;
    if (hits > 0) scores.set(rule.genre, (scores.get(rule.genre) ?? 0) + hits);
  }

  const fictionScore = Math.max(
    0,
    ...[...scores].filter(([g]) => FICTION_GENRES.has(g)).map(([, s]) => s),
  );
  const year = options.firstPublishedYear;
  if (year && year < CLASSIC_BEFORE && fictionScore > 0) {
    scores.set("classics", (scores.get("classics") ?? 0) + CLASSIC_BOOST);
  }

  const order = GENRE_RULES.map((rule) => rule.genre);
  return [...scores].sort(
    (a, b) => b[1] - a[1] || order.indexOf(a[0]) - order.indexOf(b[0]),
  )[0]![0];
}
