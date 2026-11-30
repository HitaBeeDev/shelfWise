/**
 * The square buttons beside "Add to cart" (wishlist, bookshelf): an icon, and a label from
 * `sm` where there's room. Hidden again from `md` to `lg`, where the page has two columns
 * and the buy box is too narrow for both labels and the button; the words stay in the
 * accessible name throughout.
 */
export const buyBoxAction =
  "relative inline-flex h-12 min-w-12 shrink-0 items-center justify-center gap-2 rounded-sm border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors duration-150 hover:border-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

export const buyBoxActionLabel = "sr-only sm:not-sr-only md:sr-only lg:not-sr-only";
