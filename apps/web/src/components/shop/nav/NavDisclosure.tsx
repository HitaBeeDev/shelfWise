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
  /**
   * "frame" (the default): the masthead's graphic frame, 2px ink and a hard offset shadow.
   * "paper": the account menu, a calm sheet of warm paper with a 1px ink rule, a soft
   * shadow, a fade with a 6px drop, and a vermilion underline on the open trigger.
   */
  tone?: "frame" | "paper";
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
  tone = "frame",
}: NavDisclosureProps) {
  const paper = tone === "paper";
  const [open, setOpen] = useState(false);
  // Paper tone: whether the trigger was last pressed with a pointer. Browsers may still
  // match :focus-visible after a click (a focus that began on the keyboard, a restored
  // focus), so the ink frame is held back then and comes back with the next key press.
  const [byPointer, setByPointer] = useState(false);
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
        onPointerDown={paper ? () => setByPointer(true) : undefined}
        onKeyDown={paper ? () => setByPointer(false) : undefined}
        // Leaving the trigger resets it: tabbing back, or Escape returning focus, shows the frame.
        onBlur={paper ? () => setByPointer(false) : undefined}
        data-pointer={paper && byPointer ? "" : undefined}
        className={cn(
          "group/menu flex h-11 items-center gap-1 px-2 text-sm font-medium text-ink",
          paper
            ? [
                // Square, no fill: a thin vermilion rule draws in under it while open (and
                // on hover), as the masthead marks its items. Focus is the ink frame.
                "relative rounded-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink data-pointer:outline-none",
                "after:absolute after:inset-x-2 after:bottom-1.5 after:h-0.5 after:origin-left after:scale-x-0 after:bg-vermilion",
                "after:transition-transform after:duration-200 after:ease-page motion-reduce:after:transition-none",
                "hover:after:scale-x-100 aria-expanded:after:scale-x-100",
              ]
            : [
                "rounded-sm transition-colors duration-150 hover:bg-surface-sunken",
                "focus-visible:outline-2 focus-visible:outline-ring aria-expanded:bg-surface-sunken",
              ],
          buttonClassName,
        )}
      >
        {label}
        <svg
          aria-hidden
          viewBox="0 0 12 12"
          className={cn(
            "size-3 text-ink-muted transition-[rotate,color] ease-page group-hover/menu:text-ink",
            paper ? "duration-(--motion-fast)" : "duration-(--motion-hover)",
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
          "absolute top-full z-40 mt-2 rounded-none",
          align === "end" ? "right-0" : "left-0",
          paper
            ? [
                // A sheet of the page's own paper: one ink hairline, a shadow just deep
                // enough to lift it off what lies beneath. Fades in with a 6px drop over
                // 240ms, out with a 4px rise over 150ms; a reversed toggle mid-way turns the
                // running transition around rather than queuing another.
                "border border-ink bg-paper shadow-[0_12px_32px_-16px_rgb(var(--shadow-color)/0.35)]",
                "transition-[opacity,translate,display] transition-discrete ease-page motion-reduce:transition-none",
                "starting:-translate-y-1.5 starting:opacity-0",
                open ? "duration-[240ms]" : "-translate-y-1 opacity-0 duration-150",
              ]
            : frameReveal(drop, open),
          panelClassName,
        )}
      >
        {children}
      </div>
    </div>
  );
}

/** The frame tone's panel: 2px ink, a hard offset shadow, revealed through a mask. */
function frameReveal(drop: "deep" | "short", open: boolean) {
  return [
    // The masthead's graphic frame (as the home search): 2px ink, a hard offset shadow.
    "border-2 border-ink bg-surface p-2 shadow-[4px_4px_0_var(--color-ink)]",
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
  ];
}
