"use client";

import { GiftMessageField } from "@/components/shop/gift/GiftMessageField/GiftMessageField";
import { GiftIcon } from "@/components/shop/gift/GiftNote/GiftIcon";
import { Checkbox } from "@/components/ui/Checkbox";
import { useT } from "@/i18n/client/use-t";

import type { useGiftChoice } from "./use-gift-choice";

/**
 * Collapsed: most books aren't gifts. Opening it to look changes nothing; the box inside
 * makes it one, and the summary says so while closed.
 */
export function GiftOption({ gift }: { gift: ReturnType<typeof useGiftChoice> }) {
  const t = useT();
  return (
    <details
      open={gift.open}
      onToggle={(e) => gift.setOpen(e.currentTarget.open)}
      className="group text-sm"
    >
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-1.5 gap-y-0.5 rounded-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className="size-4 text-ink-muted transition-transform group-open:rotate-90 motion-reduce:transition-none"
        >
          <path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
        <GiftIcon className="text-accent" />
        <span className="font-medium">{t("addToCart.giftSummary")}</span>
        <span className={gift.isGift ? "text-accent" : "text-ink-muted"}>
          · {t(gift.isGift ? "addToCart.giftOn" : "addToCart.giftSummaryHint")}
        </span>
      </summary>
      <div className="mt-3 grid gap-3 pl-5.5">
        <Checkbox
          checked={gift.isGift}
          onChange={(e) => gift.setIsGift(e.currentTarget.checked)}
          label={t("addToCart.isGift")}
          description={t("addToCart.giftHint")}
        />
        {gift.isGift && (
          <GiftMessageField value={gift.message} onChange={gift.setMessage} error={gift.error} />
        )}
      </div>
    </details>
  );
}
