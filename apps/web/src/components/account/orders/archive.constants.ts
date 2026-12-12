import { orderStatusSchema } from "@shelfwise/shared";

export const PAGE_SIZE = 10;
export const STATUSES = orderStatusSchema.options;

export const ORDER_ACTION =
  "inline-flex h-9 items-center gap-2 border border-ink px-3 text-xs font-semibold tracking-[0.06em] uppercase transition-colors duration-(--motion-fast) hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export const DATE_FIELD =
  "h-9 w-full border border-ink/30 bg-transparent px-2 text-sm pointer-coarse:text-base text-ink hover:border-ink focus-visible:border-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink";
