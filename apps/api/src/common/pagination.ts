import type { PageInfo, PageQuery, Paginated } from "@shelfwise/shared";

/*
 * Pagination (CHECKLIST 9): one convention for every list, page numbers. The request has
 * `page` (from 1) and `limit` (default 24, max 100), from `pageQuerySchema` in
 * @shelfwise/shared, which the global pipe has already validated. The response is
 * `{ items, pageInfo: { page, limit, totalItems, totalPages } }`. Page numbers rather than
 * cursors: catalog pages are crawlable (`?page=3`) and admin tables jump to a page.
 * pagination.spec.ts checks that every list in the contract follows it.
 */

/** Prisma's `skip` / `take` for a page. */
export function pageWindow({ page, limit }: PageQuery): { skip: number; take: number } {
  return { skip: (page - 1) * limit, take: limit };
}

export function pageInfoFor({ page, limit }: PageQuery, totalItems: number): PageInfo {
  return { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) };
}

/**
 * One page of a list, the way every service builds it:
 *
 * ```ts
 * return findPage(query, {
 *   count: () => this.prisma.order.count({ where }),
 *   fetch: (window) => this.prisma.order.findMany({ where, orderBy, ...window }),
 * });
 * ```
 *
 * Counts first and fetches only when the page exists: a page past the end answers with
 * no items and the real totals (not a 404, so the UI can offer the last page), and a
 * huge `?page=` never becomes a huge database OFFSET. `fetch` needs a stable `orderBy`
 * (ending in a unique column), or rows can repeat or vanish between pages.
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
