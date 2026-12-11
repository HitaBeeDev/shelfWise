import { notFound } from "next/navigation";

import { SharedWishlistBooks } from "@/components/shop/wishlist/SharedWishlistBooks";
import { SharedWishlistHeader } from "@/components/shop/wishlist/SharedWishlistHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { T } from "@/i18n/client/T";
import { getSharedWishlist } from "@/lib/server-api/get-shared-wishlist";

type Params = PageProps<"/[lang]/wishlists/[token]">["params"];

/**
 * Buyers mark what they bought so nobody buys it twice; the signed-in owner never sees the
 * marks, so the surprise holds.
 */
export async function SharedWishlistFromParams({ params }: { params: Params }) {
  const { token } = await params;
  const list = await getSharedWishlist(token);
  if (!list) notFound();
  return (
    <>
      <SharedWishlistHeader list={list} shareToken={token} />
      {list.items.length === 0 ? (
        <EmptyState
          title={<T k="sharedList.empty" />}
          description={<T k="sharedList.emptyHint" />}
        />
      ) : (
        <SharedWishlistBooks items={list.items} owner={list.owner} shareToken={token} />
      )}
    </>
  );
}
