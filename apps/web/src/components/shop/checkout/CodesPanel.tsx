"use client";

import {
  type CheckoutQuote,
  GIFT_CARDS_PER_ORDER,
  giftCardCodeSchema,
  normalizePromoCode,
} from "@shelfwise/shared";
import { type FormEvent, type KeyboardEvent, useId, useState } from "react";

import { Disclosure } from "@/components/account/settings/Disclosure";
import { squareButton } from "@/components/account/wishlist/WishlistDialog";
import { formatCents } from "@/components/shop/PriceTag";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { useLocalizeMessage, useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

export interface CheckoutCodes {
  promoCode?: string;
  giftCardCodes: string[];
  useStoreCredit: boolean;
}

export const NO_CODES: CheckoutCodes = { giftCardCodes: [], useStoreCredit: false };

export const hasCodes = (codes: CheckoutCodes) =>
  Boolean(codes.promoCode) || codes.giftCardCodes.length > 0 || codes.useStoreCredit;

interface CodesPanelProps {
  codes: CheckoutCodes;
  onChange: (codes: CheckoutCodes) => void;
  quote: CheckoutQuote | undefined;
  /** Signed in with store credit to spend (the wallet's balance). */
  storeCreditCents: number;
  /** The order exists: codes are part of it now. */
  locked: boolean;
}

/**
 * ★ Promo code and gift cards at checkout (CHECKLIST 25.8). One promo code (codes don't
 * combine; a new one replaces the old), for **shipping only** (Buchpreisbindung); up to 3
 * gift cards, which are a payment and combine with a code; and the account's store credit.
 * Every code is checked by the server (`checkout.quote`), and each one that doesn't apply
 * says why. Applied codes stay in view with their effect; adding one is a quiet
 * disclosure ("+ Add promo code", "+ Use a gift card"), so the fields take no room until
 * they're wanted.
 */
export function CodesPanel({ codes, onChange, quote, storeCreditCents, locked }: CodesPanelProps) {
  const promoId = useId();
  const giftId = useId();
  const [promo, setPromo] = useState("");
  const [gift, setGift] = useState("");
  const [giftError, setGiftError] = useState<string | null>(null);
  const t = useT();
  const localize = useLocalizeMessage();

  const applyPromo = (event: FormEvent) => {
    event.preventDefault();
    const code = normalizePromoCode(promo);
    if (code) onChange({ ...codes, promoCode: code });
    setPromo("");
  };
  const addGift = (event: FormEvent) => {
    event.preventDefault();
    const parsed = giftCardCodeSchema.safeParse(gift);
    if (!parsed.success) {
      return setGiftError(
        parsed.error.issues[0]?.message
          ? localize(parsed.error.issues[0].message)
          : t("codes.invalid"),
      );
    }
    if (codes.giftCardCodes.includes(parsed.data)) {
      return setGiftError(localize("This card is applied already."));
    }
    if (codes.giftCardCodes.length >= GIFT_CARDS_PER_ORDER) {
      return setGiftError(t("codes.atMost", { count: GIFT_CARDS_PER_ORDER }));
    }
    setGiftError(null);
    setGift("");
    onChange({ ...codes, giftCardCodes: [...codes.giftCardCodes, parsed.data] });
  };
  // Enter in a field applies the code (the panel sits outside the checkout <form>).
  const onEnter = (apply: (e: FormEvent) => void) => (e: KeyboardEvent) => {
    if (e.key === "Enter") apply(e);
  };

  const giftErrorFor = (code: string) =>
    quote?.giftCardErrors.find((e) => e.code === code)?.message ?? null;
  const giftErrorText = (code: string) => {
    const message = giftErrorFor(code);
    return message && localize(message);
  };

  const field =
    "h-10 min-w-0 flex-1 rounded-none border-ink/40 bg-surface/70 font-mono uppercase focus-visible:border-ink focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink";
  const apply = cn(squareButton("outline"), "h-10 px-3");
  const remove =
    "shrink-0 text-xs text-ink-muted underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

  return (
    <section aria-label={t("codes.label")} className="grid gap-3 border-t border-line pt-4">
      {/* What's applied stays in view, with its real effect and a way to take it off. */}
      {codes.promoCode && (
        <div className="flex items-start justify-between gap-3 text-sm">
          <span className="grid gap-0.5">
            <span>
              <span className="text-ink-muted">{t("codes.promo")}: </span>
              <span className="font-mono">{codes.promoCode}</span>
            </span>
            {quote?.promo && (
              <span className="text-xs text-ink">{localize(quote.promo.description)}</span>
            )}
            {quote?.promoError && (
              <span role="alert" className="text-xs text-danger">
                {localize(quote.promoError.message)}
              </span>
            )}
          </span>
          {!locked && (
            <button
              type="button"
              onClick={() => onChange({ ...codes, promoCode: undefined })}
              className={remove}
            >
              {t("common.remove")}
            </button>
          )}
        </div>
      )}
      {codes.giftCardCodes.map((code) => {
        const applied = quote?.giftCards.find(
          (g) => g.source === "code" && g.last4 === code.slice(-4),
        );
        const error = giftErrorText(code);
        return (
          <div key={code} className="flex items-start justify-between gap-3 text-sm">
            <span className="grid gap-0.5">
              <span>
                <span className="text-ink-muted">{t("codes.giftCard")}: </span>
                <span className="font-mono">•••• {code.slice(-4)}</span>
              </span>
              {applied && (
                <span className="text-xs text-ink-muted">
                  {t("codes.applied", {
                    amount: formatCents(applied.amountCents),
                    left: formatCents(applied.remainingCents),
                  })}
                </span>
              )}
              {error && (
                <span role="alert" className="text-xs text-danger">
                  {error}
                </span>
              )}
            </span>
            {!locked && (
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...codes,
                    giftCardCodes: codes.giftCardCodes.filter((c) => c !== code),
                  })
                }
                className={remove}
              >
                {t("common.remove")}
              </button>
            )}
          </div>
        );
      })}

      {!codes.promoCode && !locked && (
        <Disclosure label={<>+ {t("codes.addPromo")}</>}>
          <div className="grid gap-1.5">
            <label htmlFor={promoId} className="sr-only">
              {t("codes.promo")}
            </label>
            <div className="flex gap-2">
              <Input
                id={promoId}
                value={promo}
                onChange={(e) => setPromo(e.target.value)}
                onKeyDown={onEnter(applyPromo)}
                placeholder={t("codes.promoPlaceholder")}
                autoComplete="off"
                className={field}
              />
              <button type="button" disabled={!promo.trim()} onClick={applyPromo} className={apply}>
                {t("codes.apply")}
              </button>
            </div>
            <p className="text-xs">{t("codes.promoNote")}</p>
          </div>
        </Disclosure>
      )}
      {codes.giftCardCodes.length < GIFT_CARDS_PER_ORDER && !locked && (
        <Disclosure label={<>+ {t("codes.useGiftCard")}</>}>
          <div className="grid gap-1.5">
            <label htmlFor={giftId} className="sr-only">
              {t("codes.giftCard")}
            </label>
            <div className="flex gap-2">
              <Input
                id={giftId}
                value={gift}
                onChange={(e) => setGift(e.target.value)}
                onKeyDown={onEnter(addGift)}
                placeholder="SWGC-XXXX-XXXX-XXXX"
                autoComplete="off"
                aria-invalid={Boolean(giftError)}
                className={field}
              />
              <button type="button" disabled={!gift.trim()} onClick={addGift} className={apply}>
                {t("codes.apply")}
              </button>
            </div>
            {giftError && <p className="text-xs text-danger">{giftError}</p>}
          </div>
        </Disclosure>
      )}

      {storeCreditCents > 0 && (
        <Checkbox
          label={t("codes.storeCredit", { amount: formatCents(storeCreditCents) })}
          description={t("codes.storeCreditHint")}
          checked={codes.useStoreCredit}
          disabled={locked}
          onChange={(e) => onChange({ ...codes, useStoreCredit: e.target.checked })}
          className="[&_input:checked]:border-ink [&_input:checked]:bg-ink [&_svg]:text-paper"
        />
      )}
    </section>
  );
}
