import type { BookListQueryInput, SearchQueryInput } from "@shelfwise/shared";

/**
 * Query-key factory: the only place query keys are built, so invalidation by prefix
 * stays correct (`bookKeys.all` invalidates every list and detail). Filter objects are
 * the contract's query types, exactly what goes into the URL.
 */
export const bookKeys = {
  all: ["books"] as const,
  lists: () => [...bookKeys.all, "list"] as const,
  list: (filters: BookListQueryInput) => [...bookKeys.lists(), filters] as const,
  details: () => [...bookKeys.all, "detail"] as const,
  detail: (slug: string) => [...bookKeys.details(), slug] as const,
  similar: (slug: string) => [...bookKeys.detail(slug), "similar"] as const,
  reviews: (slug: string) => [...bookKeys.detail(slug), "reviews"] as const,
  /** Per user: another account in the same tab has its own answer. */
  notifyMe: (slug: string, userId: string) =>
    [...bookKeys.detail(slug), "notify-me", userId] as const,
};

export const authorKeys = {
  all: ["authors"] as const,
  detail: (slug: string) => [...authorKeys.all, slug] as const,
};

export const genreKeys = {
  all: ["genres"] as const,
};

export const searchKeys = {
  all: ["search"] as const,
  results: (query: SearchQueryInput) => [...searchKeys.all, "results", query] as const,
  suggestions: (q: string) => [...searchKeys.all, "suggestions", q] as const,
  popular: () => [...searchKeys.all, "popular"] as const,
};

export const seriesKeys = {
  /** Which volumes this user owns of this series. */
  owned: (userId: string, slug: string) => ["series-owned", userId, slug] as const,
};
