"use client";

import type { WishlistItem, WishlistList } from "@shelfwise/shared";

import { toneForBook } from "@/components/shop/home/gallery-tones/tone-for-book";
import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { QuickAddButton } from "@/components/shop/QuickAddButton";
import { T } from "@/i18n/client/T";
import { useFormat } from "@/i18n/client/use-format";
import { cn } from "@/lib/utils";

import { Availability } from "./Availability";
import { BookActions } from "./BookActions";
import { Cover } from "./Cover";
import { FormatLine } from "./FormatLine";
import { ADD } from "./SavedBooks.constants";
import { TitleLink } from "./TitleLink";

export function SavedRow({
  item,
  list,
  onRemove,
  onOptions,
}: {
  item: WishlistItem;
  list: WishlistList;
  onRemove: () => void;
  onOptions: () => void;
}) {
  const { book } = item;
  const format = useFormat();
  const tone = toneForBook(book.id);

  return (
    <article className="group/saved relative grid grid-cols-[4rem_minmax(0,1fr)] gap-x-4 gap-y-3 py-4 sm:grid-cols-[4.5rem_minmax(0,1fr)_auto] sm:items-center sm:gap-x-6">
      <div
        style={{ backgroundColor: tone.soft }}
        className="relative row-span-2 aspect-[2/3] self-start sm:row-span-1"
      >
        <span className="absolute inset-1.5 block">
          <Cover item={item} sizes="72px" />
        </span>
      </div>

      <div className="grid min-w-0 content-center gap-0.5">
        <h3 className="truncate text-[0.9375rem] font-semibold text-ink" title={book.title}>
          <TitleLink item={item} />
        </h3>
        <p className="truncate text-[0.8125rem] text-ink-muted">{book.authorNames}</p>
        {item.note && (
          <p className="truncate font-editorial text-[0.9375rem] italic">“{item.note}”</p>
        )}
        <p className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-ink-muted">
          <span>
            <FormatLine item={item} />
          </span>
          <span aria-hidden>·</span>
          <T k="wishPage.saved" vars={{ date: format.shortDate(item.addedAt) }} />
          {book.stock <= 3 && (
            <>
              <span aria-hidden>·</span>
              <span className={cn("font-medium", book.stock > 0 && "text-warning")}>
                <Availability stock={book.stock} />
              </span>
            </>
          )}
        </p>
      </div>

      <div className="col-start-2 flex flex-wrap items-center gap-3 sm:col-start-auto sm:flex-nowrap sm:justify-end">
        <span className="text-base font-medium tabular-nums">{formatCents(book.priceCents)}</span>
        {book.stock > 0 && (
          <div className="w-40">
            <QuickAddButton book={book} withArrow spread className={ADD} />
          </div>
        )}
        <BookActions
          item={item}
          list={list}
          onRemove={onRemove}
          onOptions={onOptions}
          tone="plain"
        />
      </div>
    </article>
  );
}
