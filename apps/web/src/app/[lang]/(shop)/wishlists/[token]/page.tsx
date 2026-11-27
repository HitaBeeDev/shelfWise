import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BookCard } from "@/components/shop/BookCard";
import { BookGridSkeleton } from "@/components/shop/BookGrid";
import { AddAllToCart } from "@/components/shop/wishlist/AddAllToCart";
import { GiftClaimControl, GiftClaimsNotice } from "@/components/shop/wishlist/GiftClaim";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { T } from "@/i18n/client";
import { getServerT } from "@/i18n/server";
import { getSharedWishlist } from "@/lib/server-api";

const GRID = "grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";

/** Private link, not a public page: never indexed, never in the sitemap. */
export async function generateMetadata({ params }: PageProps<"/[lang]/wishlists/[token]">) {
  const t = await getServerT(params);
  return {
    title: t("sharedList.meta"),
    robots: { index: false, follow: false },
    referrer: "no-referrer" as const,
  };
}

/**
 * ★ A wishlist someone shared by link (CHECKLIST 25.6): their first name, the list's
 * name, each book at today's price and stock with the owner's note, and "Add all to
 * cart" for whoever is buying. Buyers mark what they bought so nobody buys it twice; the
 * owner, signed in, never sees the marks (GiftClaim). A revoked or wrong link is a 404.
 */
async function SharedList({ params }: Pick<PageProps<"/[lang]/wishlists/[token]">, "params">) {
  const { token } = await params;
  const list = await getSharedWishlist(token);
  if (!list) notFound();
  return (
    <>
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
        <GiftClaimsNotice shareToken={token} total={list.items.length} />
        <AddAllToCart shareToken={token} items={list.items} />
      </header>
      {list.items.length === 0 ? (
        <EmptyState
          title={<T k="sharedList.empty" />}
          description={<T k="sharedList.emptyHint" />}
        />
      ) : (
        <ul className={GRID}>
          {list.items.map((item) => (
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
                      <T k="sharedList.note" vars={{ name: list.owner }} />
                    </span>
                    “{item.note}”
                  </p>
                )}
                <GiftClaimControl shareToken={token} productId={item.productId} />
              </BookCard>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function SharedWishlistPage({ params }: PageProps<"/[lang]/wishlists/[token]">) {
  return (
    <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6">
      <SectionErrorBoundary title={<T k="sharedList.error" />}>
        <Suspense fallback={<BookGridSkeleton count={5} />}>
          <SharedList params={params} />
        </Suspense>
      </SectionErrorBoundary>
    </div>
  );
}
