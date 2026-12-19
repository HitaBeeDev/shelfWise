import type {
  Author,
  Award,
  BookSeries,
  Collection,
  Genre,
  Product,
  Review,
  SeriesDetail,
  Work,
} from "@shelfwise/shared";

/** Books stand in other lists by slug. */
type BySlug<T extends { books: unknown }> = Omit<T, "books"> & { books: string[] };

/** `shop-catalog.json`, written by scripts/export-demo-catalog.ts. */
export interface ShopCatalog {
  genres: Genre[];
  authors: (Author & { series: { slug: string; name: string; workIds: string[] }[] })[];
  works: (Work & { awards: Award[] })[];
  products: (Omit<Product, "isActive"> & { series: BookSeries | null; similar: string[] })[];
  series: (Omit<SeriesDetail, "volumes" | "boxSets" | "companions"> & {
    volumes: BySlug<SeriesDetail["volumes"][number]>[];
    boxSets: BySlug<SeriesDetail["boxSets"][number]>[];
    companions: BySlug<SeriesDetail["companions"][number]>[];
  })[];
  collections: (Omit<Collection, "books"> & { books: { slug: string; note: string | null }[] })[];
  reviews: (Review & { productId: string })[];
}

/** Its own chunk: about 450 KB compressed, fetched once and then cached by the browser. */
export async function loadShopCatalog(): Promise<ShopCatalog> {
  const { default: json } = await import("./shop-catalog.json");
  return json as unknown as ShopCatalog;
}
