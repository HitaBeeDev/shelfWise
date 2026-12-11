import type { SharedWishlist } from "@shelfwise/shared";

import { BookCard } from "@/components/shop/BookCard/BookCard";
import { GiftClaimControl } from "@/components/shop/wishlist/GiftClaim/GiftClaimControl";
import { T } from "@/i18n/client/T";
import { bookGrid } from "@/lib/book-grid";

const GRID = bookGrid({ roomy: true });

interface SharedWishlistBooksProps {
  items: SharedWishlist["items"];
  owner: string;
  shareToken: string;
}

export function SharedWishlistBooks({ items, owner, shareToken }: SharedWishlistBooksProps) {
  return (
    <ul className={GRID}>
      {items.map((item) => (
        <li key={item.productId}>
          <BookCard book={item.book}>
            {item.anyFormat && item.formats.length > 1 && (
              <p className="text-xs text-ink-muted">
                <T k="sharedList.anyFormat" />
              </p>
            )}
            {item.note && (
              <p className="text-sm text-pretty text-ink">
                <span className="sr-only">
                  <T k="sharedList.note" vars={{ name: owner }} />
                </span>
                “{item.note}”
              </p>
            )}
            <GiftClaimControl shareToken={shareToken} productId={item.productId} />
          </BookCard>
        </li>
      ))}
    </ul>
  );
}
