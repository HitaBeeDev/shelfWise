"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

/**
 * ★ The account's compact switch (Manage list, Your data): the one rounded control among
 * the shop's rectangles, on purpose. 40×22 inside a 44px tap area; a muted track with a
 * light thumb when off, rich ink with the thumb across when on; track and thumb move
 * together (180ms, page easing; none with reduced motion). The position says the state
 * as well as the colour, and `role="switch"` + `aria-checked` say it to assistive tech.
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

export type SaveStatus = "idle" | "saved" | "failed";

/** How long "Saved" stays beside a switch. */
const SAVED_MS = 1600;

/**
 * A switch bound to a saved preference: shows the reader's choice at once and marks it
 * busy while the API answers; confirmed, "Saved" for a moment; refused, it returns to
 * the saved state (`status` "failed" for the caller to explain). It never changes by
 * itself: `saved` comes from the server.
 */
export function useSavedToggle(saved: boolean, save: (next: boolean) => Promise<unknown>) {
  const [pending, setPending] = useState<boolean | null>(null);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const toggle = async () => {
    if (pending !== null) return;
    clearTimeout(timer.current);
    setStatus("idle");
    setPending(!saved);
    try {
      await save(!saved);
      setStatus("saved");
      timer.current = setTimeout(() => setStatus("idle"), SAVED_MS);
    } catch {
      setStatus("failed");
    } finally {
      setPending(null);
    }
  };

  return { on: pending ?? saved, busy: pending !== null, status, toggle };
}
