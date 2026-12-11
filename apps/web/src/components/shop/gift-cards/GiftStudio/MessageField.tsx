"use client";

import { GIFT_CARD_MESSAGE_MAX } from "@shelfwise/shared";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { Field } from "./Field";
import { FIELD_CLASSES } from "./gift-studio.constants";

interface MessageFieldProps {
  id: string;
  value: string;
  error: string | undefined;
  onChange: (value: string) => void;
}

export function MessageField({ id, value, error, onChange }: MessageFieldProps) {
  const t = useT();
  return (
    <Field
      id={id}
      label={t("giftShop.message")}
      hint={t("giftStudio.noteHint")}
      aside={
        <span className="text-xs tabular-nums opacity-80">
          <span aria-hidden>
            {value.length}/{GIFT_CARD_MESSAGE_MAX}
          </span>
          <span className="sr-only">
            {t("giftShop.count", { count: value.length, max: GIFT_CARD_MESSAGE_MAX })}
          </span>
        </span>
      }
      error={error}
      className="sm:col-span-2"
    >
      {(p) => (
        <textarea
          {...p}
          rows={3}
          maxLength={GIFT_CARD_MESSAGE_MAX}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(FIELD_CLASSES, "h-auto min-h-[5.5rem] resize-y py-3 leading-relaxed")}
        />
      )}
    </Field>
  );
}
