"use client";

import type { JournalComposition } from "../journal/composition-of";

export const ACTION = {
  field:
    "border-[#171714]/30 text-[#171714] hover:border-[#171714] focus-visible:outline-[#171714]",
  plain: "border-ink/25 text-ink hover:border-ink focus-visible:outline-ink",
} as const;

export const GRID: Record<JournalComposition, string> = {
  feature: "grid gap-4 md:grid-cols-2 lg:gap-5",
  gallery: "grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6",
  compact: "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6",
};
