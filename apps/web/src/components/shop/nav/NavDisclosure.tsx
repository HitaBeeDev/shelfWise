"use client";

import { type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from "react";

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
  /**
   * The panel's reveal: "deep" (the default) drops 10px over 320ms; "short" drops 6px
   * over 300ms and folds back in 190ms, for a compact menu (Discover).
   */
  drop?: "deep" | "short";
  /** Shift a start-aligned panel left when it would run past the window's right edge. */
  keepInView?: boolean;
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
  drop = "deep",
  keepInView = false,
}: NavDisclosureProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Measured as it opens, before paint: the panel moves left by what would overflow (16px
  // margin kept), set on the element so the reveal is not re-rendered.
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!open || !keepInView || !panel) return;
    panel.style.marginLeft = "0px";
    const over = panel.getBoundingClientRect().right - (document.documentElement.clientWidth - 16);
    panel.style.marginLeft = over > 0 ? `${-Math.ceil(over)}px` : "0px";
  }, [open, keepInView]);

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
          "group/menu flex h-11 items-center gap-1 rounded-sm px-2 text-sm font-medium text-ink transition-colors duration-150 hover:bg-surface-sunken",
          "focus-visible:outline-2 focus-visible:outline-ring aria-expanded:bg-surface-sunken",
          buttonClassName,
        )}
      >
        {label}
        <svg
          aria-hidden
          viewBox="0 0 12 12"
          className={cn(
            "size-3 text-ink-muted transition-[rotate,color] duration-(--motion-hover) ease-page group-hover/menu:text-ink",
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
        ref={panelRef}
        id={panelId}
        hidden={!open}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) setOpen(false);
        }}
        className={cn(
          // The masthead's graphic frame (as the home search): 2px ink, a hard offset shadow.
          "absolute top-full z-40 mt-2 rounded-none border-2 border-ink bg-surface p-2 shadow-[4px_4px_0_var(--color-ink)]",
          // Revealed downwards through a mask each time it opens (hidden → shown restarts
          // @starting-style) and folded back up on close (display switches after the mask).
          // The mask leaves room for the offset shadow. Over the page: nothing below moves.
          // Opens over 350ms with a 10px drop; folds away faster (220ms).
          "transition-[clip-path,opacity,translate,display] transition-discrete ease-page [clip-path:inset(0_-8px_-8px_-8px)] starting:opacity-0 starting:[clip-path:inset(0_0_100%_0)]",
          drop === "deep"
            ? [
                "starting:-translate-y-2.5",
                open
                  ? "duration-(--motion-overlay)"
                  : "-translate-y-2.5 opacity-0 duration-(--motion-overlay-out) [clip-path:inset(0_0_100%_0)]",
              ]
            : [
                "motion-reduce:transition-none starting:-translate-y-1.5",
                open
                  ? "duration-300"
                  : "-translate-y-1.5 opacity-0 duration-[190ms] [clip-path:inset(0_0_100%_0)]",
              ],
          align === "end" ? "right-0" : "left-0",
          panelClassName,
        )}
      >
        {children}
      </div>
    </div>
  );
}
