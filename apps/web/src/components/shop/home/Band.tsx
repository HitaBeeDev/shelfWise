import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const tones = {
  /** Warm ivory: the page itself. */
  paper: "bg-paper",
  /** Soft sand: browsing, slightly set apart from the ivory around it. */
  sand: "bg-sand",
  /** Warm charcoal: the cinematic editorial section. Every token flips inside it. */
  night: "bg-paper",
} as const;

/**
 * A full-width band of the home page, so sections alternate (ivory, charcoal, sand)
 * instead of running together on one beige. `night` sets data-theme="dark" on itself, so
 * ordinary components (Shelf, BookCard, tiles) render in the dark palette inside it.
 */
export function Band({
  tone = "paper",
  className,
  children,
}: {
  tone?: keyof typeof tones;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      data-theme={tone === "night" ? "dark" : undefined}
      className={cn("text-ink", tones[tone], tone !== "paper" && "border-y border-line")}
    >
      <div
        className={cn(
          "mx-auto grid w-full max-w-7xl gap-16 px-4 py-14 sm:px-6 lg:py-20",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}
