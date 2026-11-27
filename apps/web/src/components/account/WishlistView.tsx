"use client";

import { WISHLIST_NAME_MAX, WISHLISTS_MAX } from "@shelfwise/shared";
import { type FormEvent, useState } from "react";

import { BookGridSkeleton } from "@/components/shop/BookGrid";
import { useWishlist } from "@/components/shop/wishlist/use-wishlist";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

import { WishlistListPanel } from "./WishlistListPanel";

/**
 * ★ Account → Wishlist (CHECKLIST 25.6): the reader's lists as tabs (main list first)
 * with how many books each holds, "New list", and the chosen list below.
 */
export function WishlistView() {
  const wishlist = useWishlist();
  const [selected, setSelected] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const t = useT();

  if (wishlist.query.isPending) return <BookGridSkeleton count={4} />;
  if (wishlist.query.isError) {
    return (
      <ErrorState
        error={wishlist.query.error}
        title={t("wishView.error")}
        onRetry={() => void wishlist.query.refetch()}
      />
    );
  }
  const lists = wishlist.lists;
  const current = lists.find((l) => l.id === selected) ?? lists[0] ?? null;

  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const raw = new FormData(form).get("name");
    const name = typeof raw === "string" ? raw.trim() : "";
    if (!name) return;
    try {
      const list = await wishlist.createList(name);
      setSelected(list.id);
      setCreating(false);
    } catch {
      // The toast says why; the form stays open to fix the name.
    }
  };

  return (
    <div className="grid gap-6">
      <div
        className="flex flex-wrap items-center gap-2"
        role="tablist"
        aria-label={t("wishView.lists")}
      >
        {lists.map((list) => (
          <button
            key={list.id}
            type="button"
            role="tab"
            aria-selected={list.id === current?.id}
            onClick={() => setSelected(list.id)}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border border-line-strong px-3 py-1.5 text-sm text-ink hover:bg-surface-sunken",
              "focus-visible:outline-2 focus-visible:outline-ring aria-selected:border-ink aria-selected:bg-ink aria-selected:text-paper",
            )}
          >
            {list.name}
            <span className="text-xs tabular-nums opacity-70">{list.items.length}</span>
            {list.shareToken && <span className="sr-only">{t("wishView.shared")}</span>}
            {list.shareToken && (
              <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 opacity-70">
                <path
                  d="M6.5 9.5l3-3M7 4.5l1-1a2.5 2.5 0 013.5 3.5l-1 1M9 11.5l-1 1A2.5 2.5 0 014.5 9l1-1"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </button>
        ))}
        {creating ? (
          <form onSubmit={(e) => void create(e)} className="flex items-center gap-2">
            <Input
              name="name"
              maxLength={WISHLIST_NAME_MAX}
              placeholder={t("wishView.placeholder")}
              aria-label={t("wishView.newName")}
              autoFocus
              className="h-9 w-56"
            />
            <Button type="submit" size="sm">
              {t("wishView.create")}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setCreating(false)}>
              {t("common.cancel")}
            </Button>
          </form>
        ) : (
          lists.length < WISHLISTS_MAX && (
            <Button type="button" size="sm" variant="ghost" onClick={() => setCreating(true)}>
              {t("wishView.new")}
            </Button>
          )
        )}
      </div>

      {current ? (
        <div role="tabpanel" aria-label={current.name}>
          <WishlistListPanel key={current.id} list={current} lists={lists} />
        </div>
      ) : (
        <p className="text-ink-muted">{t("wishView.nothing")}</p>
      )}
    </div>
  );
}
