"use client";

import { cn } from "@/lib/utils";

/**
 * The one rounded control among the shop's rectangles, on purpose. The position says the
 * state as well as the colour.
 */
export function SettingSwitch({
  on,
  busy = false,
  disabled,
  onClick,
  labelledBy,
  describedBy,
}: {
  on: boolean;
  busy?: boolean;
  disabled?: boolean;
  onClick: () => void;
  labelledBy: string;
  describedBy?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-busy={busy || undefined}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "group/sw relative -mr-0.5 grid h-7 w-11 shrink-0 place-items-center rounded-full",
        "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink disabled:opacity-50",
        busy && "cursor-progress",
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
  );
}
