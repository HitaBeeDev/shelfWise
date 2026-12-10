/**
 * Includes the German subjects German editions are tagged with, or German shelves stay
 * empty: `subject:"crime fiction"` alone found 5 German books from 2020 on.
 */
export const GENRE_SUBJECTS: Readonly<Record<string, readonly string[]>> = {
  mystery: ["detective and mystery stories", "crime", "mystery", "krimi", "kriminalroman"],
  thriller: ["thrillers", "thriller", "suspense", "psychological fiction"],
  fantasy: ["fantasy", "magic", "fantasy fiction"],
  "science-fiction": ["science fiction", "dystopias", "science-fiction"],
  romance: ["romance", "love stories", "romance fiction", "liebesroman"],
  literary: ["literary fiction", "short stories", "domestic fiction"],
  historical: ["historical fiction", "historischer roman"],
  classics: ["classic literature", "classics", "adventure stories"],
  history: ["history", "world war, 1939-1945"],
  science: ["popular science", "popular works"],
  biography: ["biography", "autobiography", "memoir", "biographie"],
};
export const CHILDREN: Readonly<Record<string, readonly string[]>> = {
  fiction: [
    "mystery",
    "thriller",
    "fantasy",
    "science-fiction",
    "romance",
    "literary",
    "historical",
    "classics",
  ],
  "non-fiction": ["history", "science", "biography"],
};

/**
 * The shop has no psychology or philosophy genre, but non-fiction should hold those books.
 */
export const PARENT_EXTRAS: Readonly<Record<string, readonly string[]>> = {
  "non-fiction": ["psychology", "philosophy", "self-help", "essays"],
};

export function subjectsFor(genre: string): string[] | null {
  const slugs = CHILDREN[genre] ?? [genre];
  const subjects = [
    ...slugs.flatMap((slug) => GENRE_SUBJECTS[slug] ?? []),
    ...(PARENT_EXTRAS[genre] ?? []),
  ];
  return subjects.length > 0 ? [...new Set(subjects)] : null;
}

export function carriesAny(
  subjects: readonly string[] | undefined,
  phrases: readonly string[],
): boolean {
  if (!subjects?.length || phrases.length === 0) return false;
  const text = subjects.map((s) => ` ${s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ")} `);
  return phrases.some((p) => text.some((t) => t.includes(` ${p.toLowerCase()} `)));
}

/**
 * First match in GENRE_SUBJECTS order, else `fallback`, else "fiction" when a subject says
 * it's a novel. Null means not shelved.
 */
export function genreOf(subjects: readonly string[], fallback: string | null): string | null {
  const lower = new Set(subjects.map((s) => s.toLowerCase().trim()));
  for (const [genre, list] of Object.entries(GENRE_SUBJECTS)) {
    if (list.some((s) => lower.has(s))) return genre;
  }
  if (PARENT_EXTRAS["non-fiction"]!.some((s) => lower.has(s))) return "non-fiction";
  if (fallback && (GENRE_SUBJECTS[fallback] || CHILDREN[fallback])) return fallback;
  return [...lower].some((s) => /\b(?:fiction|novel|roman)\b/.test(s)) ? "fiction" : null;
}
