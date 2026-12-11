import { cn } from "@/lib/utils";

import type { ShelfBook } from "../data/shelf-book.types";
import { coverWidth } from "./coverWidth";
import { ShelfCaption } from "./ShelfCaption";
import { ShelfCover } from "./ShelfCover";
import { ShelfUnsaveButton } from "./ShelfUnsaveButton";

export function ShelfItem({
  book: b,
  count,
  isNew,
}: {
  book: ShelfBook;
  count: number;
  isNew: boolean;
}) {
  return (
    <li
      data-ed-new={isNew ? "" : undefined}
      className={cn(
        "group/book relative grid shrink-0 snap-start content-end gap-2",
        coverWidth(count),
      )}
    >
      <div className="relative border-b-2 border-[#f3f0e7] pb-0">
        <ShelfCover book={b} />
        {b.source === "wishlist" && b.book && <ShelfUnsaveButton book={b.book} title={b.title} />}
      </div>
      <ShelfCaption book={b} />
    </li>
  );
}
