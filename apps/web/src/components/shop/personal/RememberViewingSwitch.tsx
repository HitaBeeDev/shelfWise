"use client";

import { cn } from "@/lib/utils";

import { useViewHistory } from "./use-view-history";

/**
 * "Remember books I look at" (CHECKLIST 25.2): opt-in, for the account when signed in
 * (all devices), else this browser. Off deletes what was remembered. A switch
 * (`role="switch"`), so screen readers say on / off.
 */
export function RememberViewingSwitch({ className }: { className?: string }) {
  const history = useViewHistory();
  if (!history) return null;
  return (
    <label
      className={cn("inline-flex cursor-pointer items-center gap-3 text-sm text-ink", className)}
    >
      <button
        type="button"
        role="switch"
        aria-checked={history.remembering}
        disabled={history.pending}
        onClick={() => history.setRemembering(!history.remembering)}
        className={cn(
          "relative h-5 w-9 shrink-0 rounded-full border border-line-strong bg-surface transition-colors",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          "disabled:opacity-60",
          "aria-checked:border-ink aria-checked:bg-ink",
          "after:absolute after:top-0.5 after:left-0.5 after:size-3.5 after:rounded-full after:bg-ink-muted after:transition-transform",
          "aria-checked:after:translate-x-4 aria-checked:after:bg-paper motion-reduce:after:transition-none",
        )}
      />
      Remember books I look at
    </label>
  );
}

/** Forgets the remembered books (the switch stays on). */
export function ClearViewedButton({ className }: { className?: string }) {
  const history = useViewHistory();
  if (!history) return null;
  return (
    <button
      type="button"
      onClick={history.clear}
      disabled={history.pending}
      className={cn(
        "text-sm font-medium text-accent underline-offset-4 hover:underline disabled:opacity-60",
        "focus-visible:outline-2 focus-visible:outline-ring",
        className,
      )}
    >
      Clear history
    </button>
  );
}
