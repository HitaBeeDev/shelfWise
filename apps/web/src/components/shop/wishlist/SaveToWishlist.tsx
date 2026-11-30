"use client";

import type { ProductSummary } from "@shelfwise/shared";

import { buyBoxAction, buyBoxActionLabel } from "@/components/shop/book/buy-box-actions";
import { navItemClass } from "@/components/shop/nav/nav-styles";
import { NavDisclosure } from "@/components/shop/nav/NavDisclosure";
import { useLocalizedRouter, useShopPathname, useT } from "@/i18n/client";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

import { useWishlist } from "./use-wishlist";

function Heart({ filled }: { filled: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-5 shrink-0">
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
 * ★ "Save" on the book page (CHECKLIST 25.6), a square button beside "Add to cart": a tap
 * puts this edition on the main wishlist, a second tap takes it off (`aria-pressed`). When
 * the title has another format in this language, it opens a choice instead: this edition,
 * or the title in any format. Signed out, it goes to sign in and back.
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
        aria-label={t("save.signIn")}
        title={t("save.signIn")}
        className={buyBoxAction}
      >
        <Heart filled={false} />
        <span className={buyBoxActionLabel}>{t("save.short")}</span>
      </button>
    );
  }

  if (saved) {
    // Where and how it's saved, for the tooltip: "Saved in any format to “Birthday”".
    const where = `${t(saved.item.anyFormat ? "save.savedAny" : "save.saved")}${
      saved.list.isDefault ? "" : t("save.toList", { name: saved.list.name })
    }`;
    return (
      <button
        type="button"
        aria-pressed
        aria-label={t("heart.remove", { title: book.title })}
        title={where}
        onClick={() => wishlist.unsave(book)}
        className={cn(buyBoxAction, "text-accent")}
      >
        <Heart filled />
        <span className={buyBoxActionLabel}>{t("save.saved")}</span>
      </button>
    );
  }

  if (!hasOtherFormats) {
    return (
      <button
        type="button"
        aria-pressed={false}
        aria-label={t("save.save")}
        title={t("save.save")}
        onClick={() => wishlist.save(book, false)}
        className={buyBoxAction}
      >
        <Heart filled={false} />
        <span className={buyBoxActionLabel}>{t("save.short")}</span>
      </button>
    );
  }

  return (
    <NavDisclosure
      align="end"
      ariaLabel={t("save.save")}
      buttonClassName={cn(buyBoxAction, "gap-1.5 aria-expanded:bg-surface-sunken")}
      panelClassName="w-64"
      label={
        <>
          <Heart filled={false} />
          <span className={buyBoxActionLabel}>{t("save.short")}</span>
        </>
      }
    >
      <ul className="grid gap-0.5">
        <li>
          <button
            type="button"
            onClick={() => wishlist.save(book, false)}
            className={cn(navItemClass, "w-full text-left")}
          >
            {t("save.edition")}
          </button>
        </li>
        <li>
          <button
            type="button"
            onClick={() => wishlist.save(book, true)}
            className={cn(navItemClass, "grid w-full justify-items-start text-left")}
          >
            {t("save.any")}
            <span className="text-xs text-ink-muted">{t("save.anyHint")}</span>
          </button>
        </li>
      </ul>
    </NavDisclosure>
  );
}
