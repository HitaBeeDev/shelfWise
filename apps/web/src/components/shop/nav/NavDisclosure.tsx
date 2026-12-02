"use client";

import { type ReactNode, useEffect, useId, useRef, useState } from "react";

import { cn } from "@/lib/utils";

interface NavDisclosureProps {
  /** The button's content. */
  label: ReactNode;
  /** Accessible name when `label` isn't plain text. */
  ariaLabel?: string;
  children: ReactNode;
  align?: "start" | "end";
  panelClassName?: string;
  buttonClassName?: string;
}

/**
 * A header menu that opens on click (never hover alone), as the disclosure pattern: a
 * button with aria-expanded and a panel of ordinary links. Escape closes it and returns
 * focus to the button; a click outside, focus leaving it, or following a link inside closes
 * it too. (No usePathname: that would need a Suspense boundary on dynamic routes.)
 */
export function NavDisclosure({
  label,
  ariaLabel,
  children,
  align = "start",
  panelClassName,
  buttonClassName,
}: NavDisclosureProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={ariaLabel}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex h-11 items-center gap-1 rounded-sm px-2 text-sm font-medium text-ink transition-colors duration-150 hover:bg-surface-sunken",
          "focus-visible:outline-2 focus-visible:outline-ring aria-expanded:bg-surface-sunken",
          buttonClassName,
        )}
      >
        {label}
        <svg
          aria-hidden
          viewBox="0 0 12 12"
          className={cn(
            "size-3 text-ink-muted transition-[rotate,color] duration-200 ease-emphasis motion-reduce:transition-none",
            open && "rotate-180 text-ink",
          )}
        >
          <path
            d="M3 4.5l3 3 3-3"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="square"
          />
        </svg>
      </button>
      <div
        id={panelId}
        hidden={!open}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) setOpen(false);
        }}
        className={cn(
          // The masthead's graphic frame (as the home search): 2px ink, a hard offset shadow.
          "absolute top-full z-40 mt-2 rounded-none border-2 border-ink bg-surface p-2 shadow-[4px_4px_0_var(--color-ink)]",
          // Revealed downwards each time it opens (hidden → shown restarts @starting-style)
          // and folded back up on close (display transitions discretely, after the fade).
          "transition-[opacity,translate,display] transition-discrete duration-[180ms] ease-emphasis motion-reduce:transition-none starting:-translate-y-1.5 starting:opacity-0",
          !open && "-translate-y-1 opacity-0",
          align === "end" ? "right-0" : "left-0",
          panelClassName,
        )}
      >
        {children}
      </div>
    </div>
  );
}
