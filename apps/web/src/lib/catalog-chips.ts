import { bookListQuerySchema, type CatalogFacets } from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag";
import type { Locale } from "@/i18n/config";
import { getT } from "@/i18n/messages";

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
  lang: Locale = "en",
): FilterChip[] {
  const t = getT(lang);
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

  if (q.inStock === false) add("inStock", t("chip.inclUnavailable"));
  if (q.awardWinner) add("award", t("filter.awardWinners"));
  if (q.author) {
    add("author", facets.authors.find((a) => a.slug === q.author)?.name ?? q.author);
  }
  if (q.format) add("format", t(`format.${q.format}.label`));
  if (q.language) add("language", t(`filter.lang.${q.language}`));

  const { priceMinCents: minP, priceMaxCents: maxP } = q;
  if (minP !== undefined && maxP !== undefined) {
    add(
      "price",
      minP === maxP ? euros(minP) : `${euros(minP)} – ${euros(maxP)}`,
      "priceMin",
      "priceMax",
    );
  } else if (maxP !== undefined) {
    add("price", t("chip.upTo", { price: euros(maxP) }), "priceMin", "priceMax");
  } else if (minP !== undefined) {
    add("price", t("chip.from", { price: euros(minP) }), "priceMin", "priceMax");
  }

  const { pagesMin, pagesMax } = q;
  if (pagesMin !== undefined && pagesMax !== undefined) {
    add("pages", t("chip.pagesRange", { min: pagesMin, max: pagesMax }), "pagesMin", "pagesMax");
  } else if (pagesMax !== undefined) {
    add("pages", t("chip.pagesUnder", { n: pagesMax + 1 }), "pagesMin", "pagesMax");
  } else if (pagesMin !== undefined) {
    add("pages", t("chip.pagesOver", { n: pagesMin - 1 }), "pagesMin", "pagesMax");
  }

  if (q.publishedAfter !== undefined) add("after", t("filter.since", { year: q.publishedAfter }));
  if (q.ratingMin !== undefined) add("rating", t("filter.starsUp", { n: q.ratingMin }));
  if (q.publisher) {
    const known = facets.publishers.find(
      (p) => p.name.toLowerCase() === q.publisher?.toLowerCase(),
    );
    add("publisher", known?.name ?? q.publisher);
  }
  if (q.age) {
    const range = t(`age.${q.age}`);
    add("age", t("chip.age", { range: lang === "en" ? range.replace(/^Up to/, "up to") : range }));
  }
  if (q.edition) add("edition", t(q.edition === "signed" ? "filter.signed" : "filter.special"));
  return chips;
}
