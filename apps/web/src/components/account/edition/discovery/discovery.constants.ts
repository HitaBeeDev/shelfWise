import { cn } from "@/lib/utils";

/**
 * Each ≥7:1 with ink, so every word and control stays AA through a change.
 */
export const FIELDS = ["#909dec", "#e8b04b", "#e58a68", "#a8b96a", "#ec9fb4", "#7cc4be"] as const;

/** Just longer than the 140ms exit. */
export const LEAVE_MS = 180;
/** A swipe this long (px) turns the page; shorter is a tap. */
export const SWIPE = 40;

export const BODY = cn(
  "grid grid-cols-[minmax(0,0.78fr)_minmax(0,1fr)] gap-x-5 gap-y-4",
  "[grid-template-areas:'head_head'_'cover_info']",
  "@2xl:grid-cols-[auto_minmax(0,1fr)] @2xl:grid-rows-[1fr_auto_auto_1fr] @2xl:gap-x-10 @2xl:gap-y-5",
  "@2xl:[grid-template-areas:'cover_.'_'cover_head'_'cover_info'_'cover_.']",
);

/** Capped by the window's height so the panel fits a laptop. */
export const COVER_SIZE =
  "aspect-[2/3] w-full max-w-[calc(min(34dvh,18.5rem)/1.5)] @2xl:w-[calc(min(34dvh,18.5rem)/1.5)]";
