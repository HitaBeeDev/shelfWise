"use client";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";

import { AppliedCode } from "./AppliedCode";
import type { CodesPanelProps } from "./CodesPanel.types";

export function AppliedCodes({
  codes,
  onChange,
  quote,
  locked,
}: Omit<CodesPanelProps, "storeCreditCents">) {
  const t = useT();
  const localize = useLocalizeMessage();
  return (
    <>
      {codes.promoCode && (
        <AppliedCode
          label={t("codes.promo")}
          code={codes.promoCode}
          detail={
            quote?.promo && (
              <span className="text-xs text-ink">{localize(quote.promo.description)}</span>
            )
          }
          error={quote?.promoError && localize(quote.promoError.message)}
          onRemove={locked ? null : () => onChange({ ...codes, promoCode: undefined })}
        />
      )}
      {codes.giftCardCodes.map((code) => {
        const applied = quote?.giftCards.find(
          (g) => g.source === "code" && g.last4 === code.slice(-4),
        );
        const error = quote?.giftCardErrors.find((e) => e.code === code)?.message;
        return (
          <AppliedCode
            key={code}
            label={t("codes.giftCard")}
            code={`•••• ${code.slice(-4)}`}
            detail={
              applied && (
                <span className="text-xs text-ink-muted">
                  {t("codes.applied", {
                    amount: formatCents(applied.amountCents),
                    left: formatCents(applied.remainingCents),
                  })}
                </span>
              )
            }
            error={error && localize(error)}
            onRemove={
              locked
                ? null
                : () =>
                    onChange({
                      ...codes,
                      giftCardCodes: codes.giftCardCodes.filter((c) => c !== code),
                    })
            }
          />
        );
      })}
    </>
  );
}
