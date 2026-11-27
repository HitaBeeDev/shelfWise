"use client";

import type { ProductSummary } from "@shelfwise/shared";

import { Link, useLocalizedRouter, useShopPathname, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { useWishlist } from "./use-wishlist";

const action =
  "inline-flex items-center gap-1.5 rounded-sm text-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring";

function Heart({ filled }: { filled: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-4">
      <path
        d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * ★ "Save" on the book page (CHECKLIST 25.6): this edition, or the title in any format
 * (offered when it has another format in this language), onto the main wishlist. Once
 * saved it says how and where, with "Remove". Signed out, it goes to sign in and back.
 */
export function SaveToWishlist({
  book,
  hasOtherFormats,
}: {
  book: ProductSummary;
  /** Another active format of this title in the same language exists. */
  hasOtherFormats: boolean;
}) {
  const wishlist = useWishlist();
  const router = useLocalizedRouter();
  const pathname = useShopPathname();
  const t = useT();
  const saved = wishlist.signedIn ? wishlist.entryFor(book.id) : null;

  if (!wishlist.signedIn) {
    return (
      <button
        type="button"
        onClick={() => router.push(routes.signIn(pathname))}
        className={cn(action, "text-ink-muted hover:text-ink")}
      >
        <Heart filled={false} />
        {t("save.signIn")}
      </button>
    );
  }

  if (saved) {
    return (
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink" role="status">
        <span className="inline-flex items-center gap-1.5 text-accent">
          <Heart filled />
          {t(saved.item.anyFormat ? "save.savedAny" : "save.saved")}
          {saved.list.isDefault ? "" : t("save.toList", { name: saved.list.name })}
        </span>
        <Link href={routes.accountWishlist()} className={cn(action, "text-ink-muted")}>
          {t("save.view")}
        </Link>
        <button
          type="button"
          onClick={() => wishlist.unsave(book)}
          className={cn(action, "text-ink-muted hover:text-danger")}
        >
          {t("common.remove")}
        </button>
      </p>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <button
        type="button"
        onClick={() => wishlist.save(book, false)}
        className={cn(action, "text-ink")}
      >
        <Heart filled={false} />
        {t(hasOtherFormats ? "save.edition" : "save.save")}
      </button>
      {hasOtherFormats && (
        <button
          type="button"
          onClick={() => wishlist.save(book, true)}
          title={t("save.anyHint")}
          className={cn(action, "text-ink-muted hover:text-ink")}
        >
          {t("save.any")}
        </button>
      )}
    </div>
  );
}
