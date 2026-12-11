"use client";

import { useT } from "@/i18n/client/use-t";

interface CartDrawerHeaderProps {
  titleId: string;
  count: number | null;
  onClose: () => void;
}

export function CartDrawerHeader({ titleId, count, onClose }: CartDrawerHeaderProps) {
  const t = useT();
  return (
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
  );
}
