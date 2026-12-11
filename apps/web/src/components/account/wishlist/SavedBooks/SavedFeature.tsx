"use client";

import type { WishlistItem, WishlistList } from "@shelfwise/shared";
import { type CSSProperties } from "react";

import { toneForBook } from "@/components/shop/home/gallery-tones/tone-for-book";
import { pad2 } from "@/lib/pad2";

import { BookActions } from "./BookActions";
import { Cover } from "./Cover";
import { FeaturePurchase } from "./FeaturePurchase";
import { FormatLine } from "./FormatLine";
import { TitleLink } from "./TitleLink";

export function SavedFeature({
  item,
  list,
  n,
  onRemove,
  onOptions,
}: {
  item: WishlistItem;
  list: WishlistList;
  n: number;
  onRemove: () => void;
  onOptions: () => void;
}) {
  const { book } = item;
  const tone = toneForBook(book.id);

  return (
    <article
      style={{ "--soft": tone.soft, "--deep": tone.deep } as CSSProperties}
      className="group/saved relative grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] gap-5 bg-(--soft) p-4 text-[#171714] transition-[background-color] duration-(--motion-hover) ease-page group-focus-within/saved:bg-[color-mix(in_srgb,var(--soft),var(--deep)_8%)] hover:bg-[color-mix(in_srgb,var(--soft),var(--deep)_8%)] sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)] sm:gap-7 sm:p-6"
    >
      <div className="relative aspect-[2/3] self-start">
        <Cover item={item} sizes="(min-width: 640px) 192px, 144px" />
      </div>

      <div className="flex min-w-0 flex-col">
        <div className="flex items-start justify-between gap-3">
          <p className="pt-2 text-[0.6875rem] font-semibold tracking-[0.08em] uppercase opacity-75">
            {pad2(n)} <span aria-hidden>/</span> <FormatLine item={item} />
          </p>
          <div className="-mt-1 -mr-1">
            <BookActions
              item={item}
              list={list}
              onRemove={onRemove}
              onOptions={onOptions}
              tone="field"
            />
          </div>
        </div>

        <h3
          className="mt-2 line-clamp-3 font-editorial text-[clamp(1.625rem,1.2rem+1.2vw,2.25rem)] leading-[1.02] [overflow-wrap:anywhere] italic"
          title={book.title}
        >
          <TitleLink item={item} className="after:focus-visible:outline-[#171714]" />
        </h3>
        <p className="mt-1.5 line-clamp-2 text-sm opacity-80" title={book.authorNames}>
          {book.authorNames}
        </p>
        {item.note && (
          <p className="mt-2 line-clamp-2 font-editorial text-base leading-snug italic">
            “{item.note}”
          </p>
        )}

        <FeaturePurchase book={book} />
      </div>
    </article>
  );
}
