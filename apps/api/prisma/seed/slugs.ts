/**
 * URL slugs for the seed. Deterministic: the same input list always produces the same
 * slugs, so rerunning the seed doesn't move any URL.
 */

/** One slugify for the seed, the API and the mock (packages/shared). */
export { slugify } from "@shelfwise/shared";

/**
 * One unique slug per item: the base slug, or base + a stable suffix when two items
 * share a base. Items are processed in the given order, so callers sort first.
 */
export function uniqueSlugs<T>(
  items: readonly T[],
  base: (item: T) => string,
  suffix: (item: T, attempt: number) => string,
): Map<T, string> {
  const used = new Set<string>();
  const slugs = new Map<T, string>();
  for (const item of items) {
    let slug = base(item) || "untitled";
    for (let attempt = 1; used.has(slug); attempt++) {
      slug = `${base(item) || "untitled"}-${suffix(item, attempt)}`;
    }
    used.add(slug);
    slugs.set(item, slug);
  }
  return slugs;
}
