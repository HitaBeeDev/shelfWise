import { AGE_RANGES, bookListQuerySchema, type CatalogFacets } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag";

import { type CatalogSearchParams, toBookListQuery } from "./catalog-params";

export interface FilterChip {
  /** Stable React key. */
  key: string;
  label: string;
  /** The URL params that removing this chip clears. */
  remove: Record<string, undefined>;
}

/** Whole euros without ",00": "15 €", "12,50 €". */
const euros = (cents: number) => formatCents(cents).replace(/,00(?=\s?€)/, "");

/**
 * ★ The catalog's active filters as chips (CHECKLIST 25.4), in the sidebar's order.
 * Built from the parsed query, so a value the catalog ignores (`format=ebook`) shows no
 * chip either. A range is one chip and removing it clears both ends. Pure, for tests.
 */
export function catalogFilterChips(
  params: CatalogSearchParams,
  facets: CatalogFacets,
): FilterChip[] {
  // Parsed for typed numbers; the URL helper already dropped anything invalid.
  const parsed = bookListQuerySchema.safeParse(toBookListQuery(params));
  if (!parsed.success) return [];
  const q = parsed.data;
  const chips: FilterChip[] = [];
  const add = (key: string, label: string, ...keys: string[]) =>
    chips.push({
      key,
      label,
      remove: Object.fromEntries((keys.length ? keys : [key]).map((k) => [k, undefined])),
    });

  if (q.inStock === false) add("inStock", "Incl. unavailable");
  if (q.awardWinner) add("award", "Award winners");
  if (q.author) {
    add("author", facets.authors.find((a) => a.slug === q.author)?.name ?? q.author);
  }
  if (q.format) add("format", q.format === "PAPERBACK" ? "Paperback" : "Hardcover");
  if (q.language) add("language", q.language === "de" ? "Deutsch" : "English");

  const { priceMinCents: minP, priceMaxCents: maxP } = q;
  if (minP !== undefined && maxP !== undefined) {
    add(
      "price",
      minP === maxP ? euros(minP) : `${euros(minP)} – ${euros(maxP)}`,
      "priceMin",
      "priceMax",
    );
  } else if (maxP !== undefined) add("price", `Up to ${euros(maxP)}`, "priceMin", "priceMax");
  else if (minP !== undefined) add("price", `From ${euros(minP)}`, "priceMin", "priceMax");

  const { pagesMin, pagesMax } = q;
  if (pagesMin !== undefined && pagesMax !== undefined) {
    add("pages", `${pagesMin}–${pagesMax} pages`, "pagesMin", "pagesMax");
  } else if (pagesMax !== undefined)
    add("pages", `Under ${pagesMax + 1} pages`, "pagesMin", "pagesMax");
  else if (pagesMin !== undefined)
    add("pages", `Over ${pagesMin - 1} pages`, "pagesMin", "pagesMax");

  if (q.publishedAfter !== undefined) add("after", `Since ${q.publishedAfter}`);
  if (q.ratingMin !== undefined) add("rating", `${q.ratingMin}★ and up`);
  if (q.publisher) {
    const known = facets.publishers.find(
      (p) => p.name.toLowerCase() === q.publisher?.toLowerCase(),
    );
    add("publisher", known?.name ?? q.publisher);
  }
  if (q.age) add("age", `Age ${AGE_RANGES[q.age].label.replace(/^Up to/, "up to")}`);
  if (q.edition) add("edition", q.edition === "signed" ? "Signed copies" : "Special editions");
  return chips;
}
