"use client";

import { GIFT_MESSAGE_MAX_LENGTH, type GiftOptions, giftOptionsSchema } from "@shelfwise/shared";
import { useId } from "react";

import { Textarea } from "@/components/ui/Textarea";

/**
 * The typed message as gift options, or the first problem with it. Same schema as the API,
 * so the shopper sees "Keep the message under 300 characters" before anything is sent.
 */
export function giftFromMessage(
  message: string,
): { ok: true; gift: GiftOptions } | { ok: false; error: string } {
  const parsed = giftOptionsSchema.safeParse({ message: message.trim() || null });
  return parsed.success
    ? { ok: true, gift: parsed.data }
    : { ok: false, error: parsed.error.issues[0]?.message ?? "Check the message" };
}

/** "Message for the card (optional)" with a character count and an error on the field. */
export function GiftMessageField({
  value,
  onChange,
  error,
  autoFocus,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  autoFocus?: boolean;
}) {
  const id = useId();
  const left = GIFT_MESSAGE_MAX_LENGTH - value.length;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        Message for the card <span className="font-normal text-ink-muted">(optional)</span>
      </label>
      <Textarea
        id={id}
        rows={3}
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.currentTarget.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
        placeholder="Happy birthday! Love, Ada"
        className="min-h-20"
      />
      <div className="flex justify-between gap-3 text-xs">
        <span id={`${id}-error`} role={error ? "alert" : undefined} className="text-danger">
          {error}
        </span>
        <span
          id={`${id}-hint`}
          className={left < 0 ? "text-danger tabular-nums" : "text-ink-muted tabular-nums"}
        >
          {left < 0 ? `${-left} too many` : `${left} characters left`}
        </span>
      </div>
    </div>
  );
}
