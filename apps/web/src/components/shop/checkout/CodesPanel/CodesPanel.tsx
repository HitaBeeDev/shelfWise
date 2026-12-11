"use client";

import { GIFT_CARDS_PER_ORDER, normalizePromoCode } from "@shelfwise/shared";
import { useState } from "react";

import { Disclosure } from "@/components/account/settings/Disclosure";
import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { Checkbox } from "@/components/ui/Checkbox";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";

import { AppliedCodes } from "./AppliedCodes";
import { CodeEntry } from "./CodeEntry";
import type { CodesPanelProps } from "./CodesPanel.types";
import { giftCardCodeProblem } from "./gift-card-code-problem";

/**
 * Promo codes discount shipping only, because of Buchpreisbindung. Gift cards are a payment,
 * so they combine with a code. Every code is checked by the server.
 */
export function CodesPanel({ codes, onChange, quote, storeCreditCents, locked }: CodesPanelProps) {
  const [promo, setPromo] = useState("");
  const [gift, setGift] = useState("");
  const [giftError, setGiftError] = useState<string | null>(null);
  const t = useT();
  const localize = useLocalizeMessage();

  const addGift = () => {
    const result = giftCardCodeProblem(gift, codes.giftCardCodes, t, localize);
    if ("problem" in result) return setGiftError(result.problem);
    setGiftError(null);
    setGift("");
    onChange({ ...codes, giftCardCodes: [...codes.giftCardCodes, result.code] });
  };

  return (
    <section aria-label={t("codes.label")} className="grid gap-3 border-t border-line pt-4">
      <AppliedCodes codes={codes} onChange={onChange} quote={quote} locked={locked} />
      {!codes.promoCode && !locked && (
        <Disclosure label={<>+ {t("codes.addPromo")}</>}>
          <CodeEntry
            label={t("codes.promo")}
            value={promo}
            placeholder={t("codes.promoPlaceholder")}
            note={t("codes.promoNote")}
            onChange={setPromo}
            onApply={() => {
              const code = normalizePromoCode(promo);
              if (code) onChange({ ...codes, promoCode: code });
              setPromo("");
            }}
          />
        </Disclosure>
      )}
      {codes.giftCardCodes.length < GIFT_CARDS_PER_ORDER && !locked && (
        <Disclosure label={<>+ {t("codes.useGiftCard")}</>}>
          <CodeEntry
            label={t("codes.giftCard")}
            value={gift}
            placeholder="SWGC-XXXX-XXXX-XXXX"
            error={giftError}
            onChange={setGift}
            onApply={addGift}
          />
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
