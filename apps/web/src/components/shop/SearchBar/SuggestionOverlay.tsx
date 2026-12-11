import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Floats over the page so the gallery never moves; hidden, it's out of the tab order. */
export function SuggestionOverlay({ shown, children }: { shown: boolean; children: ReactNode }) {
  return (
    <div
      hidden={!shown}
      className={cn(
        "absolute inset-x-0 top-full z-40 mt-2 border-2 border-ink bg-surface text-left shadow-[6px_6px_0_var(--color-ink)]",
        "transition-[clip-path,opacity,translate,display] transition-discrete ease-page",
        "[clip-path:inset(0_-8px_-8px_0)] starting:-translate-y-2 starting:opacity-0 starting:[clip-path:inset(0_0_100%_0)]",
        shown
          ? "duration-(--motion-overlay)"
          : "-translate-y-2 opacity-0 duration-(--motion-overlay-out) [clip-path:inset(0_0_100%_0)]",
      )}
    >
      {children}
    </div>
  );
}
