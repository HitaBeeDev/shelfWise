import type { ReactNode } from "react";

import { Link } from "@/i18n/client";
import { cn } from "@/lib/utils";

import { Arrow } from "./Arrow";

/**
 * The home page's section heading, one vocabulary throughout: a section number, a heavy
 * grotesk first line over an italic serif second line (each revealed through its own mask
 * as it scrolls into view, see ScrollMasks), a short note and an arrow link, on the
 * 12-column grid. `tone` "inverse" is for dark or coloured sections.
 */
export function SectionHead({
  id,
  number,
  line1,
  line2,
  note,
  href,
  linkLabel,
  className,
}: {
  id: string;
  number: string;
  line1: ReactNode;
  line2: ReactNode;
  note?: ReactNode;
  href?: string;
  linkLabel?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-5", className)}>
      <h2
        id={id}
        className="text-[clamp(2.5rem,1rem+4.4vw,5.25rem)] leading-[0.88] tracking-[-0.04em] lg:col-span-8"
      >
        <span aria-hidden className="mb-4 block text-sm font-semibold tracking-normal tabular-nums">
          Nº {number}
        </span>
        <span data-scroll="line" className="block overflow-hidden">
          <span className="block font-black uppercase">{line1}</span>
        </span>
        <span data-scroll="line" className="block overflow-hidden pb-[0.1em]">
          <em className="block font-editorial font-normal tracking-[-0.015em] italic">{line2}</em>
        </span>
      </h2>
      <div className="grid gap-4 lg:col-span-4 lg:pb-2">
        {note && <p className="max-w-sm text-pretty">{note}</p>}
        {href && linkLabel && <ArrowLink href={href}>{linkLabel}</ArrowLink>}
      </div>
    </header>
  );
}

/** A link with a drawn arrow that slides on hover: the page's one call-to-action style. */
export function ArrowLink({
  href,
  children,
  className,
  size = "md",
}: {
  href: string;
  children: ReactNode;
  className?: string;
  /** "sm": the compact one in the gallery heading. */
  size?: "sm" | "md";
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group/arrow inline-flex items-center gap-3 justify-self-start rounded-xs text-sm font-semibold uppercase",
        "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current",
        className,
      )}
    >
      <span className="relative">
        {children}
        <span
          aria-hidden
          className="absolute inset-x-0 -bottom-1 h-0.5 origin-left scale-x-100 bg-current transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/arrow:origin-right group-hover/arrow:scale-x-0"
        />
      </span>
      {/* On hover the arrow runs out of its circle to the right while a second one
          enters from the left; the circle itself nudges forward. */}
      <span
        aria-hidden
        className={cn(
          "relative grid place-items-center overflow-hidden rounded-full border-2 border-current transition-[translate] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/arrow:translate-x-1 motion-reduce:transition-none",
          size === "sm" ? "size-7" : "size-9",
        )}
      >
        <Arrow
          className={cn(
            "transition-[translate] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/arrow:translate-x-[180%] motion-reduce:transition-none",
            size === "sm" ? "size-3.5" : "size-4",
          )}
        />
        <Arrow
          className={cn(
            "absolute -translate-x-[180%] transition-[translate] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/arrow:translate-x-0 motion-reduce:transition-none",
            size === "sm" ? "size-3.5" : "size-4",
          )}
        />
      </span>
    </Link>
  );
}
