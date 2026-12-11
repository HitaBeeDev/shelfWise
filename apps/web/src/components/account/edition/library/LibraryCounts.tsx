"use client";

import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { LibraryCount } from "./LibraryCount";

export function LibraryCounts({
  empty,
  saved,
  shelved,
}: {
  empty: boolean;
  saved: number | null;
  shelved: number | null;
}) {
  const t = useT();
  return (
    <dl
      className={cn(
        "grid grid-cols-2 content-start gap-x-6 gap-y-4 border-t border-[#f3f0e7]/25 pt-4",
        empty
          ? "@xl:min-w-40 @xl:grid-cols-1 @xl:border-t-0 @xl:border-l @xl:pt-0 @xl:pl-8"
          : "@3xl:min-w-40 @3xl:grid-cols-1 @3xl:border-t-0 @3xl:border-l @3xl:pt-0 @3xl:pl-8",
      )}
    >
      <LibraryCount
        value={saved}
        label={t("edition.library.saved")}
        href={routes.accountWishlist()}
        link={t("edition.library.toWishlist")}
      />
      <LibraryCount
        value={shelved}
        label={t("edition.library.shelved")}
        href={routes.accountBookshelf()}
        link={t("edition.library.toBookshelf")}
      />
    </dl>
  );
}
