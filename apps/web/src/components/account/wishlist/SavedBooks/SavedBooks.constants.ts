import type { Composition } from "../collection/composition-for";

export const ADD =
  "relative z-10 min-h-10 w-full rounded-none border border-ink bg-transparent px-3 py-1 text-center text-xs leading-tight font-medium tracking-[0.04em] whitespace-normal text-ink uppercase hover:bg-transparent hover:text-[#171714] focus-visible:outline-offset-2 focus-visible:outline-ink data-[stage=added]:text-[#171714]";

export const GRID: Record<Composition, string> = {
  // Side by side from tablets; a single book keeps one column's width, never the page's.
  feature: "grid gap-4 md:grid-cols-2 lg:gap-5",
  gallery: "grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-3 lg:gap-x-6",
  compact: "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5",
};
