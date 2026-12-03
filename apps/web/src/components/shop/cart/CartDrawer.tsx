"use client";

import { type ReactNode, useId, useLayoutEffect } from "react";

import { useT } from "@/i18n/client";
import { useNativeDialog } from "@/lib/use-native-dialog";
import { cn } from "@/lib/utils";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * The drawer's motion and scroll lock, next to it (React dedupes the <style>).
 * Opening: the backdrop fades to 40% ink (220ms), the sheet slides in (380ms); the
 * masthead and contents rise 6px while it lands (240ms, from 140ms). Closing: the sheet
 * slides out in 260ms, the backdrop fades in 200ms.
 */
const CSS = `
dialog[data-cart-drawer]::backdrop { background: rgb(23 23 20 / 0.4); }
@media (prefers-reduced-motion: no-preference) {
  dialog[data-cart-drawer] {
    transition: translate 260ms ${EASE}, display 260ms allow-discrete, overlay 260ms allow-discrete;
  }
  dialog[data-cart-drawer][open] { transition-duration: 380ms; }
  dialog[data-cart-drawer]::backdrop {
    transition: opacity 200ms ${EASE}, display 200ms allow-discrete, overlay 200ms allow-discrete;
  }
  dialog[data-cart-drawer][open]::backdrop { transition-duration: 220ms; }
  dialog[data-cart-drawer][open] [data-cd-rise] {
    transition: opacity 240ms ${EASE} 140ms, translate 240ms ${EASE} 140ms;
  }
  @starting-style {
    dialog[data-cart-drawer][open] { translate: 100% 0; }
    dialog[data-cart-drawer][open]::backdrop { opacity: 0; }
    dialog[data-cart-drawer][open] [data-cd-rise] { opacity: 0; translate: 0 6px; }
  }
}
@media (prefers-reduced-motion: reduce) {
  dialog[data-cart-drawer][open] { transition: opacity 120ms linear; }
  @starting-style { dialog[data-cart-drawer][open] { opacity: 0; } }
}
`;

/**
 * ★ The cart as a small editorial sheet from the right: warm paper, a masthead ("YOUR
 * cart." in the catalog's two voices, the real item count on the right), the books in
 * one scrolling area, and the summary and checkout held at the foot. A native modal
 * <dialog>: focus stays inside, Escape and the backdrop close it, the page behind is
 * inert, and focus goes back to the cart button. Full width on phones; 460px from sm.
 */
export function CartDrawer({
  open,
  onClose,
  count,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  /** Books in the cart; null while it is still loading (no count shown). */
  count: number | null;
  children?: ReactNode;
  footer?: ReactNode;
}) {
  const dialog = useNativeDialog(open, onClose);
  const t = useT();
  const titleId = useId();

  // While it is open the page can't scroll. The scrollbar's width goes on as padding, so
  // nothing behind the drawer moves sideways, and the sheet still reaches the window's edge.
  // A layout effect: it measures before the dialog opens (the body's has-[dialog[open]]
  // lock would already have taken the scrollbar away).
  useLayoutEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const bar = window.innerWidth - root.clientWidth;
    const before = { overflow: root.style.overflow, paddingRight: root.style.paddingRight };
    root.style.overflow = "hidden";
    if (bar > 0) root.style.paddingRight = `${bar}px`;
    return () => {
      root.style.overflow = before.overflow;
      root.style.paddingRight = before.paddingRight;
    };
  }, [open]);

  return (
    <dialog
      {...dialog}
      data-cart-drawer=""
      aria-labelledby={titleId}
      className={cn(
        "mr-0 ml-auto h-dvh max-h-dvh w-full max-w-none border-0 bg-paper p-0 text-ink sm:w-[min(28.75rem,100vw)] sm:border-l sm:border-ink",
        "translate-x-full open:translate-x-0",
      )}
    >
      <style href="cart-drawer" precedence="default">
        {CSS}
      </style>
      <div className="flex h-full max-h-[inherit] flex-col pt-[env(safe-area-inset-top)]">
        <header data-cd-rise="" className="px-5 pt-4 sm:px-6">
          <div className="flex items-center justify-between gap-4">
            <p className="text-[0.6875rem] font-medium tracking-[0.14em] text-ink-muted uppercase">
              {t("cartDrawer.kicker")}
            </p>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("common.close")}
              className="grid size-10 place-items-center border border-ink bg-paper text-ink transition-[background-color,color,scale] duration-[170ms] ease-page hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink active:scale-[0.96] active:duration-[80ms] motion-reduce:transition-none"
            >
              <svg aria-hidden viewBox="0 0 16 16" className="size-3.5">
                <path
                  d="M3 3l10 10M13 3L3 13"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="square"
                />
              </svg>
            </button>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-4 border-b border-ink pb-3">
            <h2
              id={titleId}
              className="flex items-baseline gap-x-[0.22em] text-[2.5rem] leading-[0.95] tracking-[-0.04em]"
            >
              <span className="font-black uppercase">{t("cartDrawer.your")}</span>
              <em className="pr-[0.04em] font-editorial text-[1.08em] font-normal tracking-[0.005em] italic">
                {t("cartDrawer.cart")}
                <span className="text-vermilion">.</span>
              </em>
            </h2>
            {count !== null && count > 0 && (
              <p className="text-sm text-ink-muted tabular-nums">
                <span aria-hidden>({String(count).padStart(2, "0")})</span>
                <span className="sr-only">{t("cartDrawer.count", { count })}</span>
              </p>
            )}
          </div>
        </header>
        <div
          data-cd-rise=""
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 sm:px-6"
        >
          {children}
        </div>
        {footer && (
          <footer
            data-cd-rise=""
            className="border-t border-ink bg-paper px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6"
          >
            {footer}
          </footer>
        )}
      </div>
    </dialog>
  );
}
