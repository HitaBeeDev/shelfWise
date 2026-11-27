"use client";

import {
  type CheckoutQuote,
  GIFT_CARDS_PER_ORDER,
  giftCardCodeSchema,
  normalizePromoCode,
} from "@shelfwise/shared";
import { type FormEvent, type KeyboardEvent, useId, useState } from "react";

import { formatCents } from "@/components/shop/PriceTag";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { useLocalizeMessage, useT } from "@/i18n/client";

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
 * says why.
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

  return (
    <section aria-label={t("codes.label")} className="grid gap-4 border-t border-line pt-4">
      <div className="grid gap-1.5">
        <label htmlFor={promoId} className="text-sm font-medium">
          {t("codes.promo")}
        </label>
        {codes.promoCode ? (
          <div className="flex items-center justify-between gap-2 text-sm">
            <span>
              <span className="font-mono">{codes.promoCode}</span>
              {quote?.promo && (
                <span className="block text-xs text-success">
                  {localize(quote.promo.description)}
                </span>
              )}
              {quote?.promoError && (
                <span role="alert" className="block text-xs text-danger">
                  {localize(quote.promoError.message)}
                </span>
              )}
            </span>
            {!locked && (
              <Button
                variant="link"
                size="sm"
                onClick={() => onChange({ ...codes, promoCode: undefined })}
              >
                {t("common.remove")}
              </Button>
            )}
          </div>
        ) : (
          <div className="flex gap-2">
            <Input
              id={promoId}
              value={promo}
              disabled={locked}
              onChange={(e) => setPromo(e.target.value)}
              onKeyDown={onEnter(applyPromo)}
              placeholder={t("codes.promoPlaceholder")}
              autoComplete="off"
              className="font-mono uppercase"
            />
            <Button variant="secondary" disabled={locked || !promo.trim()} onClick={applyPromo}>
              {t("codes.apply")}
            </Button>
          </div>
        )}
        <p className="text-xs text-ink-muted">{t("codes.promoNote")}</p>
      </div>

      <div className="grid gap-1.5">
        <label htmlFor={giftId} className="text-sm font-medium">
          {t("codes.giftCard")}
        </label>
        {codes.giftCardCodes.length > 0 && (
          <ul className="grid gap-1 text-sm">
            {codes.giftCardCodes.map((code) => {
              const applied = quote?.giftCards.find(
                (g) => g.source === "code" && g.last4 === code.slice(-4),
              );
              const error = giftErrorText(code);
              return (
                <li key={code} className="flex items-center justify-between gap-2">
                  <span>
                    <span className="font-mono">•••• {code.slice(-4)}</span>
                    {applied && (
                      <span className="block text-xs text-ink-muted">
                        {t("codes.applied", {
                          amount: formatCents(applied.amountCents),
                          left: formatCents(applied.remainingCents),
                        })}
                      </span>
                    )}
                    {error && (
                      <span role="alert" className="block text-xs text-danger">
                        {error}
                      </span>
                    )}
                  </span>
                  {!locked && (
                    <Button
                      variant="link"
                      size="sm"
                      onClick={() =>
                        onChange({
                          ...codes,
                          giftCardCodes: codes.giftCardCodes.filter((c) => c !== code),
                        })
                      }
                    >
                      {t("common.remove")}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <div className="flex gap-2">
          <Input
            id={giftId}
            value={gift}
            disabled={locked}
            onChange={(e) => setGift(e.target.value)}
            onKeyDown={onEnter(addGift)}
            placeholder="SWGC-XXXX-XXXX-XXXX"
            autoComplete="off"
            aria-invalid={Boolean(giftError)}
            className="font-mono uppercase"
          />
          <Button variant="secondary" disabled={locked || !gift.trim()} onClick={addGift}>
            {t("codes.apply")}
          </Button>
        </div>
        {giftError && <p className="text-xs text-danger">{giftError}</p>}
      </div>

      {storeCreditCents > 0 && (
        <Checkbox
          label={t("codes.storeCredit", { amount: formatCents(storeCreditCents) })}
          description={t("codes.storeCreditHint")}
          checked={codes.useStoreCredit}
          disabled={locked}
          onChange={(e) => onChange({ ...codes, useStoreCredit: e.target.checked })}
        />
      )}
    </section>
  );
}
