"use client";

import type { WishlistItem, WishlistList } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

/**
 */
export function BookActions({
  item,
  list,
  onRemove,
  onOptions,
  tone = "overlay",
}: {
  item: WishlistItem;
  list: WishlistList;
  onRemove: () => void;
  onOptions: () => void;
  tone?: "overlay" | "field" | "plain";
}) {
  const t = useT();
  const button = cn(
    "grid size-9 place-items-center transition-[background-color,opacity] duration-(--motion-fast) ease-page",
    "focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:opacity-50",
    tone === "plain"
      ? "text-ink hover:bg-ink/8 focus-visible:outline-ink"
      : "text-[#171714] focus-visible:outline-[#171714]",
    tone === "overlay" && "bg-[#f3f0e7]/55 hover:bg-[#f3f0e7]/95",
    tone === "field" && "hover:bg-[#171714]/8",
  );
  return (
    <div className="relative z-10 flex gap-px">
      <button
        type="button"
        onClick={onOptions}
        aria-haspopup="dialog"
        aria-label={t("wishPage.options", { title: item.book.title })}
        title={t("wishPage.optionsShort")}
        className={cn(
          button,
          // Quieter until the book is hovered or focused, where there's a pointer.
          "[@media(hover:hover)]:opacity-60 [@media(hover:hover)]:group-focus-within/saved:opacity-100 [@media(hover:hover)]:group-hover/saved:opacity-100",
        )}
      >
        <svg aria-hidden viewBox="0 0 16 16" className="size-4">
          <circle cx="3.5" cy="8" r="1.1" fill="currentColor" />
          <circle cx="8" cy="8" r="1.1" fill="currentColor" />
          <circle cx="12.5" cy="8" r="1.1" fill="currentColor" />
        </svg>
      </button>
      <button
        type="button"
        onClick={onRemove}
        disabled={list.id === "pending"}
        aria-label={t("wishItem.remove", { title: item.book.title, list: list.name })}
        title={t("common.remove")}
        className={button}
      >
        <svg aria-hidden viewBox="0 0 24 24" className="size-[1.125rem] text-[#dc412c]">
          <path
            d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );
}
