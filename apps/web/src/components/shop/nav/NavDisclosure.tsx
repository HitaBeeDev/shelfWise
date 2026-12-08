"use client";

import { type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

interface NavDisclosureProps {
  label: ReactNode;
  /** Accessible name when `label` isn't plain text. */
  ariaLabel?: string;
  children: ReactNode;
  align?: "start" | "end";
  panelClassName?: string;
  buttonClassName?: string;
  /**
   */
  drop?: "deep" | "short";
  /** Shift a start-aligned panel left when it would run past the window's right edge. */
  keepInView?: boolean;
  /**
   */
  tone?: "frame" | "paper";
}

/**
 * Opens on click, never hover alone. No usePathname: that would need a Suspense boundary
 * on dynamic routes.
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
                // A reversed toggle mid-way turns the transition around rather than queuing.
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

function frameReveal(drop: "deep" | "short", open: boolean) {
  return [
    "border-2 border-ink bg-surface p-2 shadow-[4px_4px_0_var(--color-ink)]",
    // Hidden → shown restarts @starting-style, so it reveals on every open. The mask leaves
    // room for the offset shadow.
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
