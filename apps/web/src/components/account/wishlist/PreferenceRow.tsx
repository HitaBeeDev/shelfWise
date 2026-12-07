"use client";

import { type ReactNode, useId, useState } from "react";

import { cn } from "@/lib/utils";

/**
 * ★ One setting in a small dialog: its name and a short line under it on the left, a
 * compact switch on the right (the whole row's name is the switch's label).
 *
 * The switch is the one rounded control among the shop's rectangles, on purpose: 40×22,
 * a muted track with a light thumb when off, rich ink with the thumb across when on;
 * thumb and track move together (180ms, page easing; none with reduced motion).
 *
 * It shows the reader's choice at once and marks the row busy while the API answers;
 * if the API refuses, it goes back to the saved state (the hook's toast says why). It
 * never changes by itself: the saved value comes from the server.
 */
export function PreferenceRow({
  title,
  description,
  checked,
  onChange,
  disabled,
  children,
}: {
  title: ReactNode;
  description: ReactNode;
  /** The saved state. */
  checked: boolean;
  onChange: (next: boolean) => Promise<unknown>;
  disabled?: boolean;
  /** Shown under the row (the share link, while shared). */
  children?: ReactNode;
}) {
  const titleId = useId();
  const descriptionId = useId();
  const [pending, setPending] = useState<boolean | null>(null);
  const on = pending ?? checked;

  const toggle = async () => {
    if (pending !== null) return;
    setPending(!checked);
    try {
      await onChange(!checked);
    } catch {
      // Refused: the switch returns to the saved state; the toast explains.
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="grid gap-2.5 py-3">
      <div className="flex items-start justify-between gap-6">
        <div className="grid gap-0.5">
          <p id={titleId} className="text-sm font-medium text-ink">
            {title}
          </p>
          <p id={descriptionId} className="text-[0.8125rem] leading-snug text-ink-muted">
            {description}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby={titleId}
          aria-describedby={descriptionId}
          aria-busy={pending !== null || undefined}
          disabled={disabled}
          onClick={() => void toggle()}
          className={cn(
            // A 44px tap area around the 40×22 track.
            "group/sw relative mt-0.5 -mr-0.5 grid h-7 w-11 shrink-0 place-items-center rounded-full",
            "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink disabled:opacity-50",
            pending !== null && "cursor-progress",
          )}
        >
          <span
            aria-hidden
            className={cn(
              "relative h-[1.375rem] w-10 rounded-full transition-[background-color] duration-[180ms] ease-page motion-reduce:transition-none",
              on ? "bg-ink" : "bg-ink/18 group-hover/sw:bg-ink/26",
            )}
          >
            <span
              className={cn(
                "absolute top-[3px] left-[3px] size-4 rounded-full bg-paper shadow-[0_1px_2px_rgb(0_0_0/0.2)]",
                "transition-[translate] duration-[180ms] ease-page motion-reduce:transition-none",
                on && "translate-x-[18px]",
              )}
            />
          </span>
        </button>
      </div>
      {children}
    </div>
  );
}
