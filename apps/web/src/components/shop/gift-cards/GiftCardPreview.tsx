"use client";

import type { GiftCardDesign } from "@shelfwise/shared";
import { type CSSProperties, type ReactNode, useState } from "react";

import { Wordmark } from "@/components/shop/nav/Wordmark";
import { formatCents } from "@/components/shop/PriceTag";
import { useT } from "@/i18n/client";

import { STUDIO } from "./designs";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * The card's own motion. A new value: the old figure lifts 8px and goes (100ms) as the
 * new one rises 8px into place (200ms). A new design: the card's colour moves to the new
 * one (350ms), the old headline fades (100ms) and the new one rises out of its mask
 * (350ms). Each change replaces the one before, so quick clicks never queue up.
 */
const CSS = `
[data-gc-art] { transition: background-color 350ms ${EASE}, color 350ms ${EASE}; }
@media (prefers-reduced-motion: no-preference) {
  [data-gc-in] { animation: gc-in 200ms ${EASE} both; }
  [data-gc-out] { animation: gc-out 100ms linear forwards; }
  [data-gc-head-in] > span > * { animation: gc-mask 350ms ${EASE} both; }
  [data-gc-head-in] > span:nth-child(2) > * { animation-delay: 50ms; }
}
@media (prefers-reduced-motion: reduce) {
  [data-gc-art] { transition: none; }
  [data-gc-out] { display: none; }
}
@keyframes gc-in { from { opacity: 0; translate: 0 8px; } }
@keyframes gc-out { to { opacity: 0; translate: 0 -8px; } }
@keyframes gc-mask { from { translate: 0 105%; } }
`;

/**
 * Something on the card that changes as a whole. While `swapKey` stays the same it just
 * follows `value`; when the key changes, the old value is kept for a moment, on top, to
 * go out (`out`) while the new one comes in (`inAttr`). One old copy at most.
 */
function Swap({
  swapKey,
  value,
  render = (v) => v,
  out,
  inAttr,
  className,
}: {
  swapKey: string | number;
  value: string;
  render?: (value: string) => ReactNode;
  out: string;
  inAttr: string;
  className?: string;
}) {
  const [state, setState] = useState({ key: swapKey, now: value, old: null as string | null });
  if (state.key !== swapKey) setState({ key: swapKey, now: value, old: state.now });
  else if (state.now !== value) setState({ ...state, now: value });
  return (
    <span className={`inline-grid ${className ?? ""}`}>
      {state.old !== null && (
        <span
          key={`o${state.key}`}
          {...{ [out]: "" }}
          onAnimationEnd={() => setState((s) => ({ ...s, old: null }))}
          className="col-start-1 row-start-1"
        >
          {render(state.old)}
        </span>
      )}
      <span
        key={`i${state.key}`}
        {...(state.old !== null ? { [inAttr]: "" } : {})}
        className="col-start-1 row-start-1"
      >
        {render(value)}
      </span>
    </span>
  );
}

/** A design's two headline lines, each in its own mask (room kept for the italic). */
function Headline({ design }: { design: GiftCardDesign }) {
  const t = useT();
  const d = STUDIO[design];
  return (
    <>
      <span className="-mb-[0.12em] block overflow-hidden pb-[0.12em]">
        <span className="block text-[9.5cqi] font-black uppercase">{t(d.heavy)}</span>
      </span>
      <span className="-mb-[0.14em] block overflow-hidden pr-[0.1em] pb-[0.14em]">
        <em className="block font-editorial text-[10.5cqi] font-normal tracking-[0.005em] italic">
          {t(d.italic)}
          <span style={{ color: d.accent }}>.</span>
        </em>
      </span>
    </>
  );
}

/**
 * ★ The gift card as it will arrive (CHECKLIST §4.12), drawn the same as in its email:
 * the design's colour, the wordmark and "GIFT CARD", the design's two-line headline with
 * its accent stop, a thin rule, who it's for and from, and the value, quiet. Landscape,
 * 5:3, everything sized from the card's own width (container units), so it reads the
 * same at any size. Empty names show what goes there, lighter; emails are never on it.
 */
export function GiftCardArt({
  design,
  amountCents,
  recipientName,
  senderName,
  rollKey = 0,
}: {
  design: GiftCardDesign;
  amountCents: number;
  recipientName: string;
  senderName: string;
  /** Changes when a preset value is picked: the value rolls (typing doesn't). */
  rollKey?: number;
}) {
  const t = useT();
  const d = STUDIO[design];
  const valid = Number.isFinite(amountCents) && amountCents > 0;
  const to = recipientName.trim();
  const from = senderName.trim();
  return (
    <div className="@container w-full">
      <style href="gift-card-art" precedence="default">
        {CSS}
      </style>
      <div
        aria-hidden
        data-gc-art=""
        style={{ backgroundColor: d.card, color: d.text, "--gc-dot": d.dot } as CSSProperties}
        className="grid aspect-[5/3] grid-rows-[auto_1fr_auto] p-[6cqi] shadow-[0_24px_48px_-28px_rgb(0_0_0/0.55)]"
      >
        <div className="flex items-baseline justify-between gap-4">
          <Wordmark className="text-[6cqi] [&>span:last-child]:bg-(--gc-dot)! [&>span:last-child]:transition-colors [&>span:last-child]:duration-300" />
          <span className="text-[2.3cqi] font-medium tracking-[0.2em] uppercase opacity-80">
            {t("giftPreview.label")}
          </span>
        </div>
        <p className="self-center pt-[2cqi] leading-[0.92] tracking-[-0.035em]">
          <Swap
            swapKey={design}
            value={design}
            render={(name) => <Headline design={name as GiftCardDesign} />}
            out="data-gc-out"
            inAttr="data-gc-head-in"
            className="w-full"
          />
        </p>
        <div className="flex items-end justify-between gap-[4cqi] border-t border-current/30 pt-[3cqi]">
          <div className="grid min-w-0 gap-[0.6cqi] text-[3.3cqi] leading-snug font-medium">
            <p className={to ? "truncate" : "truncate opacity-60"}>
              {t("giftPreview.for", { name: to || t("giftPreview.someone") })}
            </p>
            <p className={from ? "truncate opacity-85" : "truncate opacity-60"}>
              {t("giftPreview.from", { name: from || t("giftPreview.you") })}
            </p>
          </div>
          <p className="shrink-0 overflow-hidden text-[6.4cqi] leading-none font-medium tracking-[-0.02em] tabular-nums">
            <Swap
              swapKey={rollKey}
              value={valid ? formatCents(amountCents) : "—"}
              out="data-gc-out"
              inAttr="data-gc-in"
              className="justify-items-end"
            />
          </p>
        </div>
      </div>
    </div>
  );
}
