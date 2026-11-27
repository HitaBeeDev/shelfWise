"use client";

import type { CartItem } from "@shelfwise/shared";
import { useState } from "react";

import { useCartActions } from "@/components/providers/CartProvider";
import { giftFromMessage, GiftMessageField } from "@/components/shop/gift/GiftMessageField";
import { GiftIcon, GiftNote } from "@/components/shop/gift/GiftNote";
import { Button } from "@/components/ui/Button";
import { useT } from "@/i18n/client";

const linkButton =
  "rounded-xs text-xs text-ink-muted underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-ring";

/**
 * A cart line's gift options: shown, and (outside the compact mini cart) added, edited
 * or removed in place. Wrapping is free, so nothing here touches a price.
 */
export function CartLineGift({ item, compact }: { item: CartItem; compact: boolean }) {
  const cart = useCartActions();
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { gift, product } = item;
  const t = useT();

  if (compact || item.notice === "OUT_OF_STOCK") return <GiftNote gift={gift} />;

  if (editing) {
    return (
      <form
        className="grid gap-2 rounded-sm border border-line bg-surface-sunken p-3"
        onSubmit={(e) => {
          e.preventDefault();
          const result = giftFromMessage(message);
          if (!result.ok) return setError(result.error);
          cart.setGift(product.id, result.gift);
          setEditing(false);
        }}
      >
        <p className="flex items-center gap-1.5 text-sm font-medium text-ink">
          <GiftIcon className="text-accent" />
          {t("lineGift.free")}
        </p>
        <GiftMessageField
          value={message}
          onChange={(value) => {
            setMessage(value);
            setError(null);
          }}
          error={error}
          autoFocus
        />
        <div className="flex gap-2">
          <Button type="submit" size="sm">
            {gift ? t("common.save") : t("lineGift.wrap")}
          </Button>
          <Button type="button" size="sm" variant="secondary" onClick={() => setEditing(false)}>
            {t("common.cancel")}
          </Button>
        </div>
      </form>
    );
  }

  const edit = () => {
    setMessage(gift?.message ?? "");
    setError(null);
    setEditing(true);
  };

  if (!gift) {
    return (
      <button type="button" onClick={edit} className={`${linkButton} justify-self-start`}>
        <span className="flex items-center gap-1.5">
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
