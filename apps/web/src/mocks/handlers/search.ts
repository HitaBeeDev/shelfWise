import {
  isbnFromQuery,
  POPULAR_SEARCHES_MAX,
  RELATED_GENRES_MAX,
  suggestGenres,
} from "@shelfwise/shared";

import { db, nextId } from "../db";
import { handle, notFound, paginate } from "../define";
import { didYouMean, runSearch, toResultItem } from "../search";
import { activeProducts, toSummary } from "./catalog";

/** Genre counts as on the genre tree: own books plus the children's. */
function genresWithCounts() {
  const counts = new Map<string, number>();
  for (const p of activeProducts()) {
    counts.set(p.genre.id, (counts.get(p.genre.id) ?? 0) + 1);
    const parentId = db.genres.find((g) => g.id === p.genre.id)?.parentId;
    if (parentId) counts.set(parentId, (counts.get(parentId) ?? 0) + 1);
  }
  return db.genres.map((g) => ({ ...g, bookCount: counts.get(g.id) ?? 0 }));
}

/** Like the API: asked-for genre, named genres, then genres of 2+ corrected results. */
function relatedGenres(text: string, asked: (string | undefined)[], resultGenreIds: string[]) {
  const all = genresWithCounts().filter((g) => g.bookCount > 0);
  const tally = new Map<string, number>();
  for (const id of resultGenreIds) tally.set(id, (tally.get(id) ?? 0) + 1);
  const ids = [
    ...all.filter((g) => asked.includes(g.slug)).map((g) => g.id),
    ...suggestGenres(text, all).map((g) => g.id),
    ...[...tally]
      .filter(([, n]) => n >= 2)
      .sort(([, a], [, b]) => b - a)
      .map(([id]) => id),
  ];
  return [...new Set(ids)]
    .flatMap((id) => all.filter((g) => g.id === id))
    .map((g) => ({ id: g.id, slug: g.slug, name: g.name }))
    .slice(0, RELATED_GENRES_MAX);
}

export const searchHandlers = [
  handle("search.query", ({ query }) => {
    const started = performance.now();
    const { interpretation, items, isbn } = runSearch(query.q, query.ignore);
    const results = items.map(({ p, reasons }) => toResultItem(p, reasons, toSummary));
    const { items: pageItems, pageInfo } = paginate(results, query.page, query.limit);

    const searchId = nextId("srch");
    db.searchLog.push({
      id: searchId,
      query: query.q,
      resultSlugs: pageItems.map((i) => i.slug),
      clickedSlug: null,
      latencyMs: Math.round(performance.now() - started),
      at: Date.now(),
    });

    // Zero results: suggest popular in-budget books in the right language. Never relax
    // price, pages, language or author.
    const hard = interpretation.parsed.hard;
    const corrected = pageInfo.totalItems === 0 && !isbn ? didYouMean(query.q, query.ignore) : null;
    const fallback =
      pageInfo.totalItems === 0 && !isbn
        ? {
            relaxedSoftPreferences: true,
            suggestions: db.settings.empty
              ? []
              : activeProducts()
                  .filter(
                    (p) =>
                      p.stock > 0 &&
                      (hard.priceMaxCents === undefined || p.priceCents <= hard.priceMaxCents) &&
                      (!hard.language || p.language === hard.language),
                  )
                  .sort((a, b) => b.ratingCount - a.ratingCount)
                  .slice(0, 6)
                  .map(toSummary),
            didYouMean: corrected?.query ?? null,
            relatedGenres: relatedGenres(
              corrected?.query ?? query.q,
              [hard.genre, corrected?.interpretation.parsed.hard.genre],
              corrected?.items.slice(0, 10).map((i) => i.p.genre.id) ?? [],
            ),
          }
        : null;

    return {
      searchId,
      query: query.q,
      interpreted: {
        parsed: interpretation.parsed,
        chips: interpretation.chips,
        likeBook: interpretation.likeBook
          ? {
              id: interpretation.likeBook.id,
              slug: interpretation.likeBook.slug,
              title: interpretation.likeBook.title,
              authorNames: interpretation.likeBook.authorNames,
            }
          : null,
        author: interpretation.author,
      },
      items: pageItems,
      pageInfo,
      fallback,
    };
  }),

  handle("search.suggest", ({ query }) => {
    const isbn = isbnFromQuery(query.q);
    if (isbn) {
      const p = activeProducts().find((product) => product.isbn === isbn);
      const book = p && {
        id: p.id,
        slug: p.slug,
        title: p.title,
        authorNames: p.authorNames,
        coverId: p.coverId,
        coverUrl: p.coverUrl,
        genre: p.genre,
        priceCents: p.priceCents,
      };
      return { books: book ? [book] : [], authors: [], genres: [] };
    }
    const q = query.q.toLowerCase();
    const seenWorks = new Set<string>();
    const books = activeProducts()
      .filter((p) => p.title.toLowerCase().includes(q) || p.authorNames.toLowerCase().includes(q))
      .filter((p) => !seenWorks.has(p.workId) && seenWorks.add(p.workId))
      .slice(0, 5)
      .map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        authorNames: p.authorNames,
        coverId: p.coverId,
        coverUrl: p.coverUrl,
        genre: p.genre,
        priceCents: p.priceCents,
      }));
    const authors = db.authors
      .filter((a) => a.name.toLowerCase().includes(q))
      .slice(0, 3)
      .map((a) => ({ id: a.id, slug: a.slug, name: a.name }));
    const genres = suggestGenres(query.q, genresWithCounts()).map((g) => ({
      id: g.id,
      slug: g.slug,
      name: g.name,
    }));
    return db.settings.empty ? { books: [], authors: [], genres: [] } : { books, authors, genres };
  }),

  // Like the API: last 30 days, normalised, found books, typed at least 3 times, no ISBNs.
  handle("search.popular", () => {
    const since = Date.now() - 30 * 86_400_000;
    const counts = new Map<string, number>();
    for (const entry of db.searchLog) {
      if (entry.at < since || entry.resultSlugs.length === 0) continue;
      const q = entry.query.trim().replace(/\s+/g, " ").toLowerCase();
      if (q.length < 2 || q.length > 60 || isbnFromQuery(q)) continue;
      counts.set(q, (counts.get(q) ?? 0) + 1);
    }
    const queries = [...counts]
      .filter(([, count]) => count >= 3)
      .sort(([a, x], [b, y]) => y - x || a.localeCompare(b))
      .slice(0, POPULAR_SEARCHES_MAX)
      .map(([q]) => q);
    return { queries: db.settings.empty ? [] : queries };
  }),

  handle("search.click", ({ body }) => {
    const entry = db.searchLog.find((s) => s.id === body.searchId);
    if (!entry) throw notFound("Search");
    entry.clickedSlug = body.productSlug;
  }),
];
