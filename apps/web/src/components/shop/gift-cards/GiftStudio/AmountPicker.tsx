"use client";

import {
  GIFT_CARD_AMOUNTS_CENTS,
  GIFT_CARD_MAX_CENTS,
  GIFT_CARD_MIN_CENTS,
} from "@shelfwise/shared";

import { formatCents } from "@/components/shop/PriceTag/format-cents";
import { useLocalizeMessage } from "@/i18n/client/use-localize-message";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { ErrorTag } from "./ErrorTag";
import { FIELD_CLASSES } from "./gift-studio.constants";
import { Legend } from "./Legend";

interface AmountPickerProps {
  uid: string;
  inputId: string;
  amountCents: number;
  custom: string;
  error: string | undefined;
  onPreset: (cents: number) => void;
  onCustom: (euros: string) => void;
}

export function AmountPicker(props: AmountPickerProps) {
  const { uid, inputId, amountCents, custom, error, onPreset, onCustom } = props;
  const t = useT();
  const localize = useLocalizeMessage();
  return (
    <fieldset aria-describedby={`${uid}-range`}>
      <Legend>{t("giftShop.value")}</Legend>
      <div className="flex flex-wrap items-stretch gap-2">
        {GIFT_CARD_AMOUNTS_CENTS.map((cents) => (
          <label key={cents} className="relative">
            <input
              type="radio"
              name={`${uid}-amount`}
              value={cents}
              checked={!custom && amountCents === cents}
              onChange={() => onPreset(cents)}
              className="peer sr-only"
            />
            <span className="flex h-12 min-w-[5.25rem] cursor-pointer items-center justify-center border border-current px-3 text-[0.9375rem] font-medium tabular-nums transition-[background-color,color] duration-[180ms] ease-page peer-checked:bg-(--st-fg) peer-checked:text-(--st-bg) peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-current hover:bg-current/10 motion-reduce:transition-none">
              {formatCents(cents)}
            </span>
          </label>
        ))}
        <input
          id={inputId}
          aria-label={t("giftShop.own")}
          inputMode="numeric"
          placeholder={t("giftShop.other")}
          value={custom}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${uid}-amount-error` : undefined}
          onChange={(e) => onCustom(e.target.value.replace(/\D/g, "").slice(0, 3))}
          className={cn(FIELD_CLASSES, "w-36")}
        />
      </div>
      <p id={`${uid}-range`} className="mt-2 text-xs opacity-80">
        {t("giftShop.range", {
          min: formatCents(GIFT_CARD_MIN_CENTS),
          max: formatCents(GIFT_CARD_MAX_CENTS),
        })}
      </p>
      {error && (
        <div className="mt-2 grid">
          <ErrorTag id={`${uid}-amount-error`}>{localize(error)}</ErrorTag>
        </div>
      )}
    </fieldset>
  );
}
