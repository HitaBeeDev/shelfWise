"use client";

import type { ProductSummary } from "@shelfwise/shared";

import { useLocalizedRouter } from "@/i18n/client/use-localized-router";
import { useShopPathname } from "@/i18n/client/use-shop-pathname";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

import { useWishlist } from "../use-wishlist/use-wishlist";
import { FormatChoice } from "./FormatChoice";
import { HeartButton } from "./HeartButton";

export function SaveToWishlist({
  book,
  hasOtherFormats,
}: {
  book: ProductSummary;
  hasOtherFormats: boolean;
}) {
  const wishlist = useWishlist();
  const router = useLocalizedRouter();
  const pathname = useShopPathname();
  const t = useT();

  if (!wishlist.signedIn) {
    return (
      <HeartButton
        filled={false}
        label={t("save.signIn")}
        title={t("save.signIn")}
        text={t("save.short")}
        onClick={() => router.push(routes.signIn(pathname))}
      />
    );
  }

  const saved = wishlist.entryFor(book.id);
  if (saved) {
    // Where and how it's saved, for the tooltip: "Saved in any format to “Birthday”".
    const where = `${t(saved.item.anyFormat ? "save.savedAny" : "save.saved")}${
      saved.list.isDefault ? "" : t("save.toList", { name: saved.list.name })
    }`;
    return (
      <HeartButton
        filled
        pressed
        label={t("heart.remove", { title: book.title })}
        title={where}
        text={t("save.saved")}
        onClick={() => wishlist.unsave(book)}
      />
    );
  }

  if (!hasOtherFormats) {
    return (
      <HeartButton
        filled={false}
        pressed={false}
        label={t("save.save")}
        title={t("save.save")}
        text={t("save.short")}
        onClick={() => wishlist.save(book, false)}
      />
    );
  }

  return <FormatChoice onSave={(anyFormat) => wishlist.save(book, anyFormat)} />;
}
