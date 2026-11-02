import { db, nextId } from "../db";
import { handle, notFound, paginate } from "../define";
import { runSearch, toResultItem } from "../search";
import { activeProducts, toSummary } from "./catalog";

export const searchHandlers = [
  handle("search.query", ({ query }) => {
    const started = performance.now();
    const { interpretation, items } = runSearch(query.q, query.ignore);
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
    const fallback =
      pageInfo.totalItems === 0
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
      }));
    const authors = db.authors
      .filter((a) => a.name.toLowerCase().includes(q))
      .slice(0, 3)
      .map((a) => ({ id: a.id, slug: a.slug, name: a.name }));
    return db.settings.empty ? { books: [], authors: [] } : { books, authors };
  }),

  handle("search.click", ({ body }) => {
    const entry = db.searchLog.find((s) => s.id === body.searchId);
    if (!entry) throw notFound("Search");
    entry.clickedSlug = body.productSlug;
  }),
];
