import type { ReactNode } from "react";

import { Link } from "@/i18n/client/Link";
import { cn } from "@/lib/utils";

import { Arrow } from "../Arrow";

export function ArrowLink({
  href,
  children,
  className,
  size = "md",
}: {
  href: string;
  children: ReactNode;
  className?: string;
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
          className="absolute inset-x-0 -bottom-1 h-0.5 origin-left scale-x-100 bg-current transition-transform duration-(--motion-hover) ease-page group-hover/arrow:origin-right group-hover/arrow:scale-x-0 group-focus-visible/arrow:origin-right group-focus-visible/arrow:scale-x-0"
        />
      </span>
      {/* On hover the arrow runs out of its circle to the right while a second one
          enters from the left; the circle itself nudges forward 4px (and, in the compact
          one on paper, fills with ink). */}
      <span
        aria-hidden
        className={cn(
          "relative grid shrink-0 place-items-center overflow-hidden rounded-full border-2 border-current transition-[translate,background-color,color] duration-(--motion-hover) ease-page group-hover/arrow:translate-x-1 group-focus-visible/arrow:translate-x-1",
          size === "sm"
            ? "size-7 group-hover/arrow:bg-ink group-hover/arrow:text-paper group-focus-visible/arrow:bg-ink group-focus-visible/arrow:text-paper"
            : "size-9",
        )}
      >
        <Arrow
          className={cn(
            "transition-[translate] duration-(--motion-hover) ease-page group-hover/arrow:translate-x-[180%]",
            size === "sm" ? "size-3.5" : "size-4",
          )}
        />
        <Arrow
          className={cn(
            "absolute -translate-x-[180%] transition-[translate] duration-(--motion-hover) ease-page group-hover/arrow:translate-x-0",
            size === "sm" ? "size-3.5" : "size-4",
          )}
        />
      </span>
    </Link>
  );
}
