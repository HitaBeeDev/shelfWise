"use client";

import { setRememberingViews } from "@/lib/recently-viewed";
import { cn } from "@/lib/utils";

import { useRecentlyViewed } from "./use-recently-viewed";

/**
 * "Remember books I look at" (CHECKLIST 25.2): opt-in, this browser only. Off deletes
 * what was remembered. A switch (`role="switch"`), so screen readers say on / off.
 */
export function RememberViewingSwitch({ className }: { className?: string }) {
  const state = useRecentlyViewed();
  if (!state) return null;
  return (
    <label
      className={cn("inline-flex cursor-pointer items-center gap-3 text-sm text-ink", className)}
    >
      <button
        type="button"
        role="switch"
        aria-checked={state.remembering}
        onClick={() => setRememberingViews(!state.remembering)}
        className={cn(
          "relative h-5 w-9 shrink-0 rounded-full border border-line-strong bg-surface transition-colors",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          "aria-checked:border-ink aria-checked:bg-ink",
          "after:absolute after:top-0.5 after:left-0.5 after:size-3.5 after:rounded-full after:bg-ink-muted after:transition-transform",
          "aria-checked:after:translate-x-4 aria-checked:after:bg-paper motion-reduce:after:transition-none",
        )}
      />
      Remember books I look at
    </label>
  );
}
