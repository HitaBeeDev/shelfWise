"use client";

import { useId } from "react";

import { useT } from "@/i18n/client";
import { useNativeDialog } from "@/lib/use-native-dialog";

import { GiftCardBalance } from "./GiftCardBalance";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/** In: the backdrop fades (180ms), the sheet fades up 12px (260ms). Out: a quick fade. */
const CSS = `
dialog[data-balance]::backdrop { background: rgb(23 23 20 / 0.45); }
@media (prefers-reduced-motion: no-preference) {
  dialog[data-balance] {
    transition: opacity 160ms ${EASE}, translate 160ms ${EASE}, display 160ms allow-discrete, overlay 160ms allow-discrete;
    opacity: 0; translate: 0 8px;
  }
  dialog[data-balance][open] { opacity: 1; translate: 0 0; transition-duration: 260ms; }
  dialog[data-balance]::backdrop { transition: opacity 180ms ${EASE}, display 180ms allow-discrete, overlay 180ms allow-discrete; opacity: 0; }
  dialog[data-balance][open]::backdrop { opacity: 1; }
  @starting-style {
    dialog[data-balance][open] { opacity: 0; translate: 0 12px; }
    dialog[data-balance][open]::backdrop { opacity: 0; }
  }
}
`;

/**
 * ★ "Check balance", out of the way of the studio: a small editorial sheet over it (a
 * native modal <dialog>: focus stays inside, Escape and the backdrop close it, focus goes
 * back to the button). The studio behind keeps everything typed in it.
 */
export function BalanceDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useNativeDialog(open, onClose);
  const t = useT();
  const titleId = useId();
  return (
    <dialog
      {...dialog}
      data-balance=""
      aria-labelledby={titleId}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] max-w-none border border-ink bg-paper p-0 text-ink"
    >
      <style href="gift-balance-dialog" precedence="default">
        {CSS}
      </style>
      <div className="grid gap-5 p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4 border-b border-ink pb-3">
          <h2 id={titleId} className="text-[1.75rem] leading-none tracking-[-0.03em]">
            <span className="font-black uppercase">{t("giftPage.haveA")}</span>{" "}
            <em className="font-editorial text-[1.1em] font-normal italic">
              {t("giftPage.haveB")}
              <span className="text-vermilion">?</span>
            </em>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="grid size-10 shrink-0 place-items-center border border-ink transition-[background-color,color] duration-[170ms] ease-page hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
              <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.75" />
            </svg>
          </button>
        </div>
        {/* Mounted only while open: each opening starts with an empty field. */}
        {open && <GiftCardBalance />}
      </div>
    </dialog>
  );
}
