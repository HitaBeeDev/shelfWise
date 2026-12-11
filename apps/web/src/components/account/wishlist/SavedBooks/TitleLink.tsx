"use client";

import type { WishlistItem } from "@shelfwise/shared";

import { Link } from "@/i18n/client/Link";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/** The title as the book's one link: its ::after covers the whole piece. */
export function TitleLink({ item, className }: { item: WishlistItem; className?: string }) {
  return (
    <Link
      href={routes.book(item.book.slug)}
      className={cn(
        "underline decoration-transparent decoration-[1.5px] underline-offset-[3px] transition-[text-decoration-color] duration-(--motion-fast) group-hover/saved:decoration-current",
        "after:absolute after:inset-0 focus-visible:outline-none after:focus-visible:outline-2 after:focus-visible:outline-offset-4 after:focus-visible:outline-ink",
        className,
      )}
    >
      {item.book.title}
    </Link>
  );
}
