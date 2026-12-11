import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { WishlistButton } from "@/components/shop/wishlist/WishlistButton";
import { cn } from "@/lib/utils";

import type { Entry } from "./BookGallery.types";

/**
 * At rest (wide screens): the caption right under the cover, title and author as one
 * group, author wrapping onto a second line when it needs to (full name on hover). Fades
 * out at once when the panel opens, back once it has narrowed.
 */
export function PanelCaption({
  book,
  ranked,
  on,
}: {
  book: Entry["book"];
  ranked: boolean;
  on: boolean;
}) {
  return (
    <div
      className={cn(
        "col-start-1 row-start-1 hidden content-start gap-1 self-start px-3 pt-[calc(var(--top)_+_var(--cover-h)_+_0.75rem)] text-center lg:grid",
        // The Index's caption fills exactly its reserved room, so every closed
        // panel's price row sits on the same line, however long the title.
        ranked &&
          "h-[calc(var(--top)_+_var(--cover-h)_+_0.75rem_+_var(--cap))] grid-rows-[auto_auto_1fr]",
        "transition-[opacity,visibility] ease-page",
        on
          ? "invisible opacity-0 duration-(--motion-exit)"
          : "delay-(--motion-tone) duration-(--motion-standard)",
      )}
    >
      <p
        aria-hidden
        className={cn(
          "line-clamp-2 text-[0.8125rem] leading-[1.25] font-bold text-balance",
          "underline decoration-transparent decoration-[1.5px] underline-offset-[3px]",
          "transition-[text-decoration-color] duration-(--motion-standard) ease-page",
          "group-focus-within/panel:decoration-current group-hover/panel:decoration-current",
        )}
      >
        {book.title}
      </p>
      <p aria-hidden title={book.authorNames} className="line-clamp-2 text-xs leading-4 opacity-75">
        {book.authorNames}
      </p>
      {ranked && (
        // The Index's closed panels keep price and wishlist in reach (a click on the
        // heart never opens the panel).
        <div
          onClick={(e) => e.stopPropagation()}
          className="mt-2 flex items-center justify-between gap-2 self-end border-t border-current pt-2 text-left"
        >
          <span className="text-[0.9375rem] leading-none font-black tracking-[-0.02em] tabular-nums">
            {formatCents(book.priceCents)}
          </span>
          <WishlistButton
            book={book}
            className="size-8 shrink-0 rounded-none border-2 border-current bg-transparent text-current shadow-none backdrop-blur-none hover:scale-100 hover:bg-ink/5 hover:text-current focus-visible:outline-current [&_svg]:size-4"
          />
        </div>
      )}
    </div>
  );
}
