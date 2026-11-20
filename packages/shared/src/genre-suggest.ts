/**
 * Genres for the search dropdown (`GET /search/suggest`), shared by the API and the mock
 * API so both suggest the same genres. Pure.
 *
 * The genre names are English; readers also type German and everyday words ("Krimi",
 * "sci-fi", "Sachbuch"), so each shop genre has a few other names. A genre the list
 * doesn't know (added in admin) is matched by its name only.
 */
export const GENRE_ALIASES: Readonly<Record<string, readonly string[]>> = {
  fiction: ["Romane", "Belletristik", "Novels"],
  "non-fiction": ["Nonfiction", "Sachbuch", "Sachbücher"],
  mystery: ["Krimi", "Kriminalroman", "Crime", "Detective", "Whodunit", "Mystery"],
  thriller: ["Psychothriller", "Suspense", "Spannung"],
  fantasy: ["Fantasyroman", "High fantasy", "Epic fantasy"],
  "science-fiction": ["Sci-fi", "Scifi", "Dystopia", "Dystopie", "Zukunftsroman"],
  romance: ["Liebesroman", "Liebesgeschichte", "Love story"],
  literary: ["Literatur", "Gegenwartsliteratur"],
  historical: ["Historischer Roman", "Historische Romane"],
  classics: ["Klassiker", "Classic"],
  history: ["Geschichte"],
  science: ["Wissenschaft", "Naturwissenschaft", "Science"],
  biography: ["Biografie", "Biographie", "Autobiografie", "Memoir", "Memoiren"],
};

export const SUGGEST_GENRES = 3;
/** A whole genre word inside a longer query ("dark fantasy") counts from this length. */
const MIN_WORD_IN_QUERY = 4;

const fold = (text: string) =>
  text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "").replace(/\s+/g, " ").trim();
/** Hyphens join: "fict" is a later word of "Science Fiction", not of "Non-fiction". */
const wordsOf = (text: string) => text.split(/[\s&,/]+/).filter(Boolean);

/**
 * How well a genre matches what was typed, lower is better: 0 its name starts with it,
 * 1 one of its other names does, 2 a later word of a name does ("fict" → "Science
 * Fiction"), 3 the query contains a whole name word ("dark fantasy" → Fantasy). Null
 * when it doesn't match. Accents and case don't count.
 */
export function genreTier(query: string, genre: { slug: string; name: string }): number | null {
  const q = fold(query);
  if (q.length === 0) return null;
  const name = fold(genre.name);
  const others = (GENRE_ALIASES[genre.slug] ?? []).map(fold);
  if (name.startsWith(q)) return 0;
  if (others.some((term) => term.startsWith(q))) return 1;
  const laterWord = (term: string) => {
    const words = wordsOf(term);
    return words.some((_, i) => i > 0 && words.slice(i).join(" ").startsWith(q));
  };
  if ([name, ...others].some(laterWord)) return 2;
  const queryWords = new Set(wordsOf(q));
  const inQuery = [name, ...others]
    .flatMap(wordsOf)
    .some((word) => word.length >= MIN_WORD_IN_QUERY && queryWords.has(word));
  return inQuery ? 3 : null;
}

/**
 * The genres to suggest: those with books, best match first, then more books, then
 * name; at most SUGGEST_GENRES.
 */
export function suggestGenres<G extends { slug: string; name: string; bookCount: number }>(
  query: string,
  genres: readonly G[],
): G[] {
  return genres
    .filter((g) => g.bookCount > 0)
    .map((genre) => ({ genre, tier: genreTier(query, genre) }))
    .filter((m): m is { genre: G; tier: number } => m.tier !== null)
    .sort(
      (a, b) =>
        a.tier - b.tier ||
        b.genre.bookCount - a.genre.bookCount ||
        a.genre.name.localeCompare(b.genre.name, "en"),
    )
    .slice(0, SUGGEST_GENRES)
    .map((m) => m.genre);
}
