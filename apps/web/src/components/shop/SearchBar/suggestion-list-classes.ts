import { cn } from "@/lib/utils";

import type { SearchBarProps } from "./SearchBar.types";

export function suggestionListClasses(
  variant: NonNullable<SearchBarProps["variant"]>,
  expanded: boolean,
) {
  if (variant === "editorial") return "max-h-[min(24rem,52dvh)] overflow-y-auto py-1";
  if (variant === "catalog") {
    return cn(
      "absolute inset-x-0 top-full z-40 mt-2 max-h-96 overflow-y-auto border border-ink bg-paper py-1 text-left",
      "transition-[clip-path,opacity,translate,display] transition-discrete ease-page [clip-path:inset(0)]",
      "starting:-translate-y-1.5 starting:opacity-0 starting:[clip-path:inset(0_0_100%_0)]",
      expanded
        ? "duration-[280ms]"
        : "-translate-y-1.5 opacity-0 duration-(--motion-fast) [clip-path:inset(0_0_100%_0)]",
    );
  }
  return cn(
    "absolute inset-x-0 top-full z-40 mt-1.5 max-h-96 overflow-y-auto rounded-md border border-line bg-surface py-1.5 text-left shadow-lg",
    // Hidden → shown restarts @starting-style, so it drops in on every open.
    "origin-top transition-[opacity,translate] duration-(--motion-menu) ease-emphasis starting:-translate-y-1 starting:opacity-0",
  );
}
