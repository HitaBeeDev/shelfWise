import { getBooks } from "@/lib/server-api/get-books";

/**
 * Open Library's count (D11), rounded down because it varies between requests.
 */
export async function loadCatalogLine(): Promise<
  { kind: "live"; atLeast: number } | { kind: "stock"; count: number }
> {
  const live = await getBooks({ shelf: "popular", limit: 1 });
  if (live.catalog.source === "open-library" && live.catalog.matchingWorks) {
    const n = live.catalog.matchingWorks;
    const step = n >= 10_000 ? 1_000 : 100;
    return { kind: "live", atLeast: Math.floor(n / step) * step };
  }
  const { pageInfo } = await getBooks({ inStock: true, limit: 1 });
  return { kind: "stock", count: pageInfo.totalItems };
}
