"use client";

import type { WishlistList } from "@shelfwise/shared";
import { WISHLIST_NAME_MAX } from "@shelfwise/shared";
import Link from "next/link";
import { type FormEvent, useState } from "react";

import { useCartActions } from "@/components/providers/CartProvider";
import { BookCard } from "@/components/shop/BookCard";
import { formatCents } from "@/components/shop/PriceTag";
import { useWishlist } from "@/components/shop/wishlist/use-wishlist";
import { Button, buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";
import { routes } from "@/lib/routes";

import { WishlistItemControls } from "./WishlistItemControls";

const GRID = "grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 xl:grid-cols-4";

/** The books on a list that can go in the cart now: active and in stock. */
export const inStock = (list: Pick<WishlistList, "items">) =>
  list.items.filter((item) => item.book.stock > 0).map((item) => item.book);

/**
 * ★ One wishlist (CHECKLIST 25.6): rename, share by link (with what that shows), delete
 * (not the main list), "Add all to cart", and its books with today's price and stock,
 * each with its note, "Move to" and "Remove".
 */
export function WishlistListPanel({ list, lists }: { list: WishlistList; lists: WishlistList[] }) {
  const wishlist = useWishlist();
  const cart = useCartActions();
  const toast = useToast();
  const [renaming, setRenaming] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const buyable = inStock(list);
  const link =
    list.shareToken && typeof window !== "undefined"
      ? `${window.location.origin}${routes.sharedWishlist(list.shareToken)}`
      : null;

  const rename = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const raw = new FormData(event.currentTarget).get("name");
    const name = typeof raw === "string" ? raw.trim() : "";
    if (name && name !== list.name) wishlist.renameList(list.id, name);
    setRenaming(false);
  };

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      toast({ title: "Link copied", variant: "success" });
    } catch {
      toast({ title: "Couldn't copy the link", description: link, variant: "error" });
    }
  };

  return (
    <div className="grid gap-6">
      <div className="grid gap-4 rounded-md border border-line bg-surface p-4">
        <div className="flex flex-wrap items-center gap-3">
          {renaming ? (
            <form onSubmit={rename} className="flex flex-1 items-center gap-2">
              <Input
                name="name"
                defaultValue={list.name}
                maxLength={WISHLIST_NAME_MAX}
                aria-label="List name"
                autoFocus
                className="h-9 max-w-xs"
              />
              <Button type="submit" size="sm">
                Save
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setRenaming(false)}>
                Cancel
              </Button>
            </form>
          ) : (
            <>
              <h2 className="font-serif text-2xl">{list.name}</h2>
              <Button type="button" size="sm" variant="ghost" onClick={() => setRenaming(true)}>
                Rename
              </Button>
            </>
          )}
          <div className="ml-auto flex items-center gap-2">
            {buyable.length > 0 && (
              <Button type="button" size="sm" onClick={() => cart.addMany(buyable)}>
                Add {buyable.length === list.items.length ? "all" : `${buyable.length} in stock`} to
                cart · {formatCents(buyable.reduce((sum, b) => sum + b.priceCents, 0))}
              </Button>
            )}
          </div>
        </div>

        <div className="grid gap-2">
          <Switch
            checked={list.notify}
            onChange={(on) => wishlist.notifyList(list.id, on)}
            disabled={list.id === "pending"}
          >
            Email me when a book here is back in stock or its price changes
          </Switch>
          <p className="text-sm text-ink-muted">
            {list.notify
              ? "One email per restock or price change, to your account's address."
              : "Off: no emails about this list."}
          </p>
        </div>

        <div className="grid gap-2">
          <Switch
            checked={list.shareToken !== null}
            onChange={(on) => wishlist.shareList(list.id, on)}
            disabled={list.id === "pending"}
          >
            Share this list by link
          </Switch>
          <p className="text-sm text-ink-muted">
            {list.shareToken
              ? "Anyone with the link can see this list, your notes and your first name. Turn sharing off to make the link stop working."
              : "Private: only you can see it."}
          </p>
          {link && (
            <div className="flex items-center gap-2">
              <Input
                readOnly
                value={link}
                aria-label="Share link"
                onFocus={(e) => e.currentTarget.select()}
                className="h-9 font-mono text-xs"
              />
              <Button type="button" size="sm" variant="secondary" onClick={() => void copy()}>
                Copy
              </Button>
            </div>
          )}
        </div>

        {!list.isDefault && (
          <div className="flex items-center gap-2 text-sm">
            {confirmDelete ? (
              <>
                <span className="text-ink">
                  Delete “{list.name}” and its {list.items.length}{" "}
                  {list.items.length === 1 ? "book" : "books"}?
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="danger"
                  onClick={() => wishlist.deleteList(list.id)}
                >
                  Delete
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setConfirmDelete(false)}
                >
                  Keep it
                </Button>
              </>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setConfirmDelete(true)}
                className="text-ink-muted hover:text-danger"
              >
                Delete list
              </Button>
            )}
          </div>
        )}
      </div>

      {list.items.length === 0 ? (
        <EmptyState
          title="Nothing on this list yet"
          description={
            list.isDefault
              ? "Tap the heart on a book to keep it here for later."
              : "Use “Move to” on another list, or tap a heart and move the book here."
          }
          action={
            <Link href={routes.books()} className={buttonClasses({ variant: "secondary" })}>
              Browse books
            </Link>
          }
        />
      ) : (
        <ul className={GRID}>
          {list.items.map((item) => (
            <li key={item.productId}>
              <BookCard book={item.book}>
                <WishlistItemControls
                  key={`${item.productId}-${item.note ?? ""}`}
                  list={list}
                  item={item}
                  lists={lists}
                />
              </BookCard>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
