"use client";

import type { CartItem } from "@shelfwise/shared";
import { useState } from "react";

import { useCartActions } from "@/components/providers/use-cart-actions";
import { GiftIcon } from "@/components/shop/gift/GiftNote/GiftIcon";
import { GiftNote } from "@/components/shop/gift/GiftNote/GiftNote";
import { useT } from "@/i18n/client/use-t";

import { GiftEditForm } from "./line-gift/GiftEditForm";

const linkButton =
  "rounded-xs text-xs text-ink-muted underline-offset-4 pointer-coarse:py-1 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-ring";

/**
 * Wrapping is free, so nothing here touches a price.
 */
export function CartLineGift({ item, compact }: { item: CartItem; compact: boolean }) {
  const cart = useCartActions();
  const [editing, setEditing] = useState(false);
  const { gift, product } = item;
  const t = useT();

  if (compact || item.notice === "OUT_OF_STOCK") return <GiftNote gift={gift} />;

  if (editing) {
    return (
      <GiftEditForm
        gift={gift}
        onSave={(next) => {
          cart.setGift(product.id, next);
          setEditing(false);
        }}
        onCancel={() => setEditing(false)}
      />
    );
  }

  const edit = () => setEditing(true);

  if (!gift) {
    return (
      <button type="button" onClick={edit} className={`${linkButton} justify-self-start`}>
        <span className="flex items-center gap-1.5 text-left">
          <GiftIcon />
          {t("lineGift.add")}
          <span className="sr-only">{t("lineGift.for", { title: product.title })}</span>
        </span>
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
      <GiftNote gift={gift} className="min-w-0 flex-1" />
      <span className="flex gap-3">
        <button type="button" onClick={edit} className={linkButton}>
          {t(gift.message ? "lineGift.editMessage" : "lineGift.addMessage")}
          <span className="sr-only">{t("lineGift.for", { title: product.title })}</span>
        </button>
        <button type="button" onClick={() => cart.setGift(product.id, null)} className={linkButton}>
          {t("lineGift.remove")}
          <span className="sr-only">{t("lineGift.from", { title: product.title })}</span>
        </button>
      </span>
    </div>
  );
}
