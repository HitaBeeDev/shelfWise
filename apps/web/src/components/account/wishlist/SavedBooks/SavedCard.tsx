"use client";

import type { WishlistItem, WishlistList } from "@shelfwise/shared";
import { type CSSProperties } from "react";

import { toneForBook } from "@/components/shop/home/gallery-tones/tone-for-book";
import { cn } from "@/lib/utils";

import { BookActions } from "./BookActions";
import { CardPurchase } from "./CardPurchase";
import { Cover } from "./Cover";
import { TitleLink } from "./TitleLink";

export function SavedCard({
  item,
  list,
  roomy,
  onRemove,
  onOptions,
}: {
  item: WishlistItem;
  list: WishlistList;
  roomy: boolean;
  onRemove: () => void;
  onOptions: () => void;
}) {
  const { book } = item;
  const tone = toneForBook(book.id);

  return (
    <article
      style={{ "--soft": tone.soft, "--deep": tone.deep } as CSSProperties}
      className="group/saved relative flex h-full flex-col"
    >
      <div
        className={cn(
          "relative bg-(--soft) transition-[background-color] duration-(--motion-hover) ease-page group-focus-within/saved:bg-[color-mix(in_srgb,var(--soft),var(--deep)_10%)] group-hover/saved:bg-[color-mix(in_srgb,var(--soft),var(--deep)_10%)]",
          // Capped by the window's height, so on a laptop the first row's words come into
          // view with it; on short windows the covers keep a generous minimum instead.
          roomy
            ? "aspect-[6/7] max-h-[clamp(18rem,calc(100dvh-26rem),26rem)] w-full"
            : "aspect-[5/6] max-h-[clamp(15rem,calc(100dvh-28rem),21rem)] w-full",
        )}
      >
        {/* The cover starts under the corner actions, so they never sit on the artwork. */}
        <div
          className={cn(
            "absolute bottom-[6%]",
            roomy ? "inset-x-[16%] top-11" : "inset-x-[12%] top-11",
          )}
        >
          <Cover
            item={item}
            sizes={
              roomy
                ? "(min-width: 1024px) 22vw, (min-width: 768px) 26vw, 40vw"
                : "(min-width: 1280px) 220px, (min-width: 1024px) 20vw, (min-width: 640px) 28vw, 42vw"
            }
          />
        </div>
        <div className="absolute top-1.5 right-1.5">
          <BookActions item={item} list={list} onRemove={onRemove} onOptions={onOptions} />
        </div>
      </div>

      <div className="flex flex-1 flex-col pt-3">
        <div className="grid content-start gap-1">
          <h3
            className={cn(
              "line-clamp-2 leading-[1.25] font-semibold tracking-[-0.005em] text-ink",
              roomy ? "text-base" : "text-[0.9375rem]",
            )}
            title={book.title}
          >
            <TitleLink item={item} />
          </h3>
          <p className="line-clamp-1 text-[0.8125rem] text-ink-muted" title={book.authorNames}>
            {book.authorNames}
          </p>
          {item.note && (
            <p className="line-clamp-2 font-editorial text-[0.9375rem] leading-snug italic">
              “{item.note}”
            </p>
          )}
        </div>

        <CardPurchase item={item} />
      </div>
    </article>
  );
}
