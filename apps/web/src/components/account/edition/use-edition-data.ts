"use client";

import { useQuery } from "@tanstack/react-query";

import { useBookshelf } from "@/components/bookshelf/use-bookshelf";
import { useUser } from "@/components/providers/AuthProvider";
import { useWishlist } from "@/components/shop/wishlist/use-wishlist";
import { endpoint } from "@/lib/api";
import { followKeys, orderKeys, paymentKeys } from "@/lib/query-keys";

import { readerStage, savedBooks } from "./edition-data";

/** Orders the journal reads: the newest few are enough for "so far". */
export const JOURNAL_ORDERS = 5;

/**
 * ★ Everything the edition knows about the reader, from the queries their own pages
 * already use (same keys, so opening Wishlist, Bookshelf, Following, Orders or Gift cards
 * from here shows the data at once, and a change anywhere shows here). Nothing new is
 * collected or stored: these are the account's own rows, read with its own token.
 */
export function useEditionData() {
  const { user } = useUser();
  const userId = user?.id ?? "";
  const wishlist = useWishlist();
  const shelf = useBookshelf();
  const following = useQuery({
    queryKey: followKeys.mine(userId),
    queryFn: ({ signal }) => endpoint("account.following", { signal }),
    enabled: userId !== "",
  });
  const orders = useQuery({
    // Under the orders list prefix, so placing or cancelling an order refreshes it.
    queryKey: [...orderKeys.list(), "edition", JOURNAL_ORDERS],
    queryFn: ({ signal }) =>
      endpoint("orders.list", { query: { page: 1, limit: JOURNAL_ORDERS }, signal }),
    enabled: userId !== "",
  });
  const wallet = useQuery({
    queryKey: paymentKeys.wallet(userId),
    queryFn: ({ signal }) => endpoint("giftCards.wallet", { signal }),
    enabled: userId !== "",
  });

  const queries = [wishlist.query, shelf.query, following, orders, wallet];
  const counts = {
    saved: savedBooks(wishlist.lists).length,
    shelved: shelf.query.data?.entries.length ?? 0,
    orders: orders.data?.pageInfo.totalItems ?? 0,
    following: following.data?.items.length ?? 0,
  };

  return {
    wishlist,
    shelf,
    following,
    orders,
    wallet,
    counts,
    /** Until the reader's own content is in, the edition doesn't pick a composition. */
    settled: queries.every((q) => !q.isPending),
    stage: readerStage(counts),
  };
}
