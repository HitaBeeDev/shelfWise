"use client";

import { useBookshelf } from "@/components/bookshelf/use-bookshelf/use-bookshelf";
import { useWishlist } from "@/components/shop/wishlist/use-wishlist/use-wishlist";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { savedBooks } from "../data/saved-books";
import { shelfBooks } from "../data/shelf-books";
import { SectionLabel } from "../SectionLabel";
import { LIBRARY_FIELD } from "./library.constants";
import { LibraryBody } from "./LibraryBody";
import { LibraryError } from "./LibraryError";
import { LibrarySkeleton } from "./LibrarySkeleton";

/**
 * Reads the wishlist's and bookshelf's own cached queries, so a heart tapped anywhere
 * shows here at once.
 */
export function LibraryPanel({ stage, n }: { stage: "new" | "returning"; n: number }) {
  const t = useT();
  const wishlist = useWishlist();
  const shelf = useBookshelf();
  const pending = wishlist.query.isPending || shelf.query.isPending;
  const failed = wishlist.query.isError && shelf.query.isError;

  return (
    <section
      aria-labelledby="ed-library-title"
      className={cn(
        LIBRARY_FIELD,
        "@container relative grid content-start gap-5 p-6 sm:p-8 lg:min-h-[clamp(23rem,50dvh,28rem)]",
      )}
    >
      <SectionLabel n={n} tone="light">
        {t("edition.library.label")}
      </SectionLabel>
      {pending ? (
        <LibrarySkeleton />
      ) : failed ? (
        <LibraryError
          onRetry={() => {
            void wishlist.query.refetch();
            void shelf.query.refetch();
          }}
        />
      ) : (
        <LibraryBody
          stage={stage}
          books={shelfBooks(wishlist.lists, shelf.query.data?.entries ?? [])}
          saved={wishlist.query.isError ? null : savedBooks(wishlist.lists).length}
          shelved={shelf.query.isError ? null : (shelf.query.data?.entries.length ?? 0)}
        />
      )}
    </section>
  );
}
