import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { ArrowLink } from "./ArrowLink";

/**
 */
export function SectionHead({
  id,
  number,
  line1,
  line2,
  mark = ".",
  markClassName = "text-vermilion",
  note,
  href,
  linkLabel,
  className,
}: {
  id: string;
  number: string;
  line1: ReactNode;
  line2: ReactNode;
  mark?: string;
  /** For coloured fields where vermilion would not read. */
  markClassName?: string;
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
          <em className="block font-editorial font-normal tracking-[-0.015em] italic">
            {line2}
            <span className={markClassName}>{mark}</span>
          </em>
        </span>
      </h2>
      <div className="grid gap-4 lg:col-span-4 lg:pb-2">
        {note && <p className="max-w-sm text-pretty">{note}</p>}
        {href && linkLabel && <ArrowLink href={href}>{linkLabel}</ArrowLink>}
      </div>
    </header>
  );
}
