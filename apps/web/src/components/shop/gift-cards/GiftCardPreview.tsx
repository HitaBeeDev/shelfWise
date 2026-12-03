"use client";

import { useState } from "react";

import { Wordmark } from "@/components/shop/nav/Wordmark";
import { formatCents } from "@/components/shop/PriceTag";
import { useFormat, useT } from "@/i18n/client";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/** The value's change of figure: the old one lifts away 8px as the new one rises 8px (200ms). */
const CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-gc-in] { animation: gc-in 200ms ${EASE} both; }
  [data-gc-out] { animation: gc-out 200ms ${EASE} forwards; }
}
@media (prefers-reduced-motion: reduce) { [data-gc-out] { display: none; } }
@keyframes gc-in { from { opacity: 0; translate: 0 8px; } }
@keyframes gc-out { to { opacity: 0; translate: 0 -8px; } }
`;

/**
 * The card's value. It rolls only when `rollKey` changes (a preset picked), never while
 * an amount of one's own is typed: then the figure just follows the keys. No figures in
 * between: the old value goes, the new one comes.
 */
function Amount({ text, rollKey }: { text: string; rollKey: number }) {
  const [state, setState] = useState({ key: rollKey, text, out: null as string | null });
  if (state.key !== rollKey) setState({ key: rollKey, text, out: state.text });
  else if (state.text !== text) setState({ ...state, text });
  return (
    <span className="inline-grid justify-items-end overflow-hidden">
      {state.out !== null && (
        <span
          key={`out${state.key}`}
          data-gc-out=""
          onAnimationEnd={() => setState((s) => ({ ...s, out: null }))}
          className="col-start-1 row-start-1"
        >
          {state.out}
        </span>
      )}
      <span
        key={`in${state.key}`}
        data-gc-in={state.out !== null ? "" : undefined}
        className="col-start-1 row-start-1"
      >
        {state.text}
      </span>
    </span>
  );
}

/**
 * ★ The gift card as it will arrive, updated as the form is filled in (CHECKLIST §4.12).
 * A piece of the shop's own graphic design rather than a bank card: midnight blue, the
 * wordmark and "GIFT CARD" over the headline "ONE MORE / chapter." with a lime stop, a
 * thin rule, then who it's for and from on the left and the value on the right, quiet.
 * Landscape, 5:3, scaled with its own width (container units). Empty names show what
 * goes there, lighter, so the card is never blank; emails are never on it. The message
 * is under the card, whole, as it will be in the email.
 */
export function GiftCardPreview({
  amountCents,
  recipientName,
  senderName,
  message,
  deliverOn,
  today,
  rollKey = 0,
}: {
  amountCents: number;
  recipientName: string;
  senderName: string;
  message: string;
  deliverOn: string;
  today: string;
  /** Changes when a preset value is picked: the value rolls to the new one. */
  rollKey?: number;
}) {
  const t = useT();
  const format = useFormat();
  const valid = Number.isFinite(amountCents) && amountCents > 0;
  const to = recipientName.trim();
  const from = senderName.trim();
  return (
    <figure className="grid gap-3" aria-labelledby="gift-preview-caption">
      <style href="gift-card-preview" precedence="default">
        {CSS}
      </style>
      <div className="@container">
        <div
          aria-hidden
          className="grid aspect-[5/3] grid-rows-[auto_1fr_auto] bg-[#202940] p-[6cqi] text-[#f3f0e7]"
        >
          <div className="flex items-baseline justify-between gap-4">
            <Wordmark className="text-[6cqi]" />
            <span className="text-[2.3cqi] font-medium tracking-[0.2em] uppercase opacity-80">
              {t("giftPreview.label")}
            </span>
          </div>
          <p className="self-center pt-[2cqi] leading-[0.92] tracking-[-0.035em]">
            <span className="block text-[9.5cqi] font-black uppercase">
              {t("giftPreview.headA")}
            </span>
            <em className="block pr-[0.1em] font-editorial text-[10.5cqi] font-normal tracking-[0.005em] italic">
              {t("giftPreview.headB")}
              <span className="text-[#dce780]">.</span>
            </em>
          </p>
          <div className="flex items-end justify-between gap-[4cqi] border-t border-[#f3f0e7]/30 pt-[3cqi]">
            <div className="grid min-w-0 gap-[0.6cqi] text-[3.2cqi] leading-snug">
              <p className={to ? "truncate" : "truncate opacity-60"}>
                {t("giftPreview.for", { name: to || t("giftPreview.someone") })}
              </p>
              <p className={from ? "truncate opacity-85" : "truncate opacity-60"}>
                {t("giftPreview.from", { name: from || t("giftPreview.you") })}
              </p>
            </div>
            <p className="shrink-0 text-[6.4cqi] leading-none font-medium tracking-[-0.02em] tabular-nums">
              <Amount text={valid ? formatCents(amountCents) : "—"} rollKey={rollKey} />
            </p>
          </div>
        </div>
      </div>
      {message.trim() && (
        <p className="font-editorial text-[1.0625rem] leading-snug break-words text-ink italic">
          “{message.trim()}”
        </p>
      )}
      <figcaption id="gift-preview-caption" className="text-xs text-ink-muted">
        {deliverOn === today
          ? t("giftPreview.sentNow")
          : t("giftPreview.sentOn", { date: format.date(`${deliverOn}T12:00:00Z`) })}
      </figcaption>
    </figure>
  );
}
