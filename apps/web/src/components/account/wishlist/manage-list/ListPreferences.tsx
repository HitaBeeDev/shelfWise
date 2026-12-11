"use client";

import type { WishlistList } from "@shelfwise/shared";
import { useId } from "react";

import { useWishlist } from "@/components/shop/wishlist/use-wishlist/use-wishlist";
import { useT } from "@/i18n/client/use-t";
import { routes } from "@/lib/routes";

import { isShared } from "../collection/is-shared";
import { PreferenceRow } from "../PreferenceRow";
import { ShareLinkField } from "./ShareLinkField";

/** The share link exists only once the API has made the list shared. */
export function ListPreferences({ list }: { list: WishlistList }) {
  const t = useT();
  const id = useId();
  const wishlist = useWishlist();
  const pending = list.id === "pending";
  const shared = isShared(list);
  const link =
    shared && list.shareToken && typeof window !== "undefined"
      ? `${window.location.origin}${routes.sharedWishlist(list.shareToken)}`
      : null;
  return (
    <section aria-labelledby={id} className="grid px-6 pt-3.5 pb-1">
      <h3
        id={id}
        className="text-[0.6875rem] font-semibold tracking-[0.08em] text-ink-muted uppercase"
      >
        {t("wishPage.preferences")}
      </h3>
      <div className="grid divide-y divide-line">
        <PreferenceRow
          title={t("wishPage.pref.emails")}
          description={t("wishPage.pref.emailsHint")}
          checked={list.notify}
          onChange={(on) => wishlist.notifyList(list.id, on)}
          disabled={pending}
        />
        <PreferenceRow
          title={t("wishPage.pref.share")}
          description={t(shared ? "wishPage.pref.shared" : "wishPage.pref.private")}
          checked={shared}
          onChange={(on) => wishlist.shareList(list.id, on)}
          disabled={pending}
        >
          {link && <ShareLinkField link={link} />}
        </PreferenceRow>
      </div>
    </section>
  );
}
