"use client";

import { useT } from "@/i18n/client/use-t";

import type { Stage } from "./GiftStudio.types";

interface StudioTopBarProps {
  titleId: string;
  stage: Stage | null;
  onCheckBalance: () => void;
}

export function StudioTopBar({ titleId, stage, onCheckBalance }: StudioTopBarProps) {
  const t = useT();
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-current/25 py-3.5 text-[0.6875rem] font-medium tracking-[0.16em] uppercase">
      <h1 id={titleId}>
        Shelfwise <span className="opacity-60">/</span> {t("giftStudio.kicker")}
      </h1>
      <div className="flex items-center gap-5">
        <button
          type="button"
          onClick={onCheckBalance}
          className="tracking-[0.16em] whitespace-nowrap uppercase underline decoration-current/35 underline-offset-4 transition-[text-decoration-color] duration-[160ms] hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current pointer-coarse:py-1"
        >
          {t("giftStudio.checkBalance")}
        </button>
        {stage !== null && (
          <span aria-hidden className="whitespace-nowrap tabular-nums">
            0{stage} / 03
          </span>
        )}
      </div>
    </div>
  );
}
