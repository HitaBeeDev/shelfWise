import type { PageInfo, PageQuery, Paginated } from "@shelfwise/shared";

/*
 * Page numbers rather than cursors, so catalog pages are crawlable and admin tables can
 * jump to a page. pagination.spec.ts checks every contract list follows this.
 */

export function pageWindow({ page, limit }: PageQuery): { skip: number; take: number } {
  return { skip: (page - 1) * limit, take: limit };
}

export function pageInfoFor({ page, limit }: PageQuery, totalItems: number): PageInfo {
  return { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) };
}

/**
 * Counts first and fetches only when the page exists: a page past the end returns no items
 * with the real totals (so the UI can offer the last page), and a huge `?page=` never
 * becomes a huge OFFSET. `fetch` needs an `orderBy` ending in a unique column, or rows can
 * repeat or vanish between pages.
 */
export async function findPage<T>(
  query: PageQuery,
  source: {
    count: () => Promise<number>;
    fetch: (window: { skip: number; take: number }) => Promise<T[]>;
  },
): Promise<Paginated<T>> {
  const totalItems = await source.count();
  const pageInfo = pageInfoFor(query, totalItems);
  const items = query.page <= pageInfo.totalPages ? await source.fetch(pageWindow(query)) : [];
  return { items, pageInfo };
}
