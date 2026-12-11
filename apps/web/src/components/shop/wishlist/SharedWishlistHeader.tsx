import type { SharedWishlist } from "@shelfwise/shared";

import { AddAllToCart } from "@/components/shop/wishlist/AddAllToCart";
import { GiftClaimsNotice } from "@/components/shop/wishlist/GiftClaim/GiftClaimsNotice";
import { T } from "@/i18n/client/T";

interface SharedWishlistHeaderProps {
  list: Pick<SharedWishlist, "owner" | "name" | "items">;
  shareToken: string;
}

export function SharedWishlistHeader({ list, shareToken }: SharedWishlistHeaderProps) {
  return (
    <header className="grid gap-3">
      <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">
        <T k="sharedList.owner" vars={{ name: list.owner }} />
      </p>
      <h1 className="font-serif text-5xl tracking-tight text-balance">{list.name}</h1>
      <p className="text-sm text-ink-muted">
        <T
          k={list.items.length === 1 ? "sharedList.count.one" : "sharedList.count.other"}
          vars={{ count: list.items.length }}
        />
      </p>
      <GiftClaimsNotice shareToken={shareToken} total={list.items.length} />
      <AddAllToCart shareToken={shareToken} items={list.items} />
    </header>
  );
}
