"use client";

import type { ShelfEntry } from "@shelfwise/shared";

import { Link } from "@/i18n/client/Link";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

export function Title({ entry, className }: { entry: ShelfEntry; className?: string }) {
  return entry.book && entry.inShop ? (
    <Link
      href={routes.book(entry.book.slug)}
      className={cn(
        "underline decoration-transparent decoration-[1.5px] underline-offset-[3px] transition-[text-decoration-color] duration-(--motion-fast) group-hover/book:decoration-current",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current",
        className,
      )}
    >
      {entry.title}
    </Link>
  ) : (
    <span className={className}>{entry.title}</span>
  );
}
