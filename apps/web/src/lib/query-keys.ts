/**
 * Query-key factory: the only place query keys are built, so invalidation by prefix
 * stays correct (`bookKeys.all` invalidates every list and detail).
 *
 * Filter objects are the parsed URL/search params. The shared contract types replace
 * `Filters` in Phase 3.
 */
type Filters = Readonly<Record<string, unknown>>;

export const bookKeys = {
  all: ["books"] as const,
  lists: () => [...bookKeys.all, "list"] as const,
  list: (filters: Filters) => [...bookKeys.lists(), filters] as const,
  details: () => [...bookKeys.all, "detail"] as const,
  detail: (slug: string) => [...bookKeys.details(), slug] as const,
  similar: (slug: string) => [...bookKeys.detail(slug), "similar"] as const,
  reviews: (slug: string) => [...bookKeys.detail(slug), "reviews"] as const,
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
  results: (q: string, filters: Filters = {}) =>
    [...searchKeys.all, "results", q, filters] as const,
  suggestions: (q: string) => [...searchKeys.all, "suggestions", q] as const,
};

export const authKeys = {
  me: ["auth", "me"] as const,
};

export const cartKeys = {
  all: ["cart"] as const,
};

export const orderKeys = {
  all: ["orders"] as const,
  list: () => [...orderKeys.all, "list"] as const,
  detail: (number: string) => [...orderKeys.all, "detail", number] as const,
};

export const adminKeys = {
  all: ["admin"] as const,
  kpis: () => [...adminKeys.all, "kpis"] as const,
  orders: (filters: Filters = {}) => [...adminKeys.all, "orders", filters] as const,
  books: (filters: Filters = {}) => [...adminKeys.all, "books", filters] as const,
  inventory: () => [...adminKeys.all, "inventory"] as const,
  customers: (filters: Filters = {}) => [...adminKeys.all, "customers", filters] as const,
  searchInsights: () => [...adminKeys.all, "search-insights"] as const,
};
