"use client";

import { useT } from "@/i18n/client/use-t";

import type { ShelfBook } from "../data/shelf-book.types";
import { STATUS_KEY } from "./library.constants";

export function ShelfCaption({ book: b }: { book: ShelfBook }) {
  const t = useT();
  return (
    <div
      aria-hidden={b.book ? true : undefined}
      className="grid min-h-[3.25rem] content-start gap-0.5 text-xs transition-[opacity,translate] duration-[240ms] ease-page [@media(hover:hover)]:translate-y-1 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within/book:translate-y-0 [@media(hover:hover)]:group-focus-within/book:opacity-100 [@media(hover:hover)]:group-hover/book:translate-y-0 [@media(hover:hover)]:group-hover/book:opacity-100"
    >
      <span className="line-clamp-1 font-editorial text-[0.9375rem] leading-tight italic">
        {b.title}
      </span>
      <span className="line-clamp-1 text-[#f3f0e7]/75">{b.authorNames}</span>
      <span className="font-semibold text-lime uppercase">
        {b.status
          ? t(STATUS_KEY[b.status])
          : t(b.source === "wishlist" ? "edition.library.tagSaved" : "edition.library.tagShelf")}
      </span>
    </div>
  );
}
