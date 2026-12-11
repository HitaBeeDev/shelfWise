"use client";

import { Arrow } from "@/components/shop/home/Arrow";
import { useT } from "@/i18n/client/use-t";
import type { MessageKey } from "@/i18n/messages/messages.types";
import { cn } from "@/lib/utils";

import { Stage } from "./GiftStudio.types";

export const STAGE_LABEL: Record<Stage, MessageKey> = {
  1: "giftStudio.stage1",
  2: "giftStudio.stage2",
  3: "giftStudio.stage3",
};

/**
 * Part of the page, not fixed, so it never covers a field.
 */
export function StudioStrip({
  stage,
  formId,
  paying,
  onStep,
  onBack,
  total,
}: {
  stage: Stage;
  formId: string;
  paying: boolean;
  onStep: (stage: Stage) => void;
  onBack: () => void;
  total: string;
}) {
  const t = useT();
  const action =
    stage < 3
      ? t("giftStudio.next", { step: t(STAGE_LABEL[(stage + 1) as Stage]) })
      : t("giftShop.continue");
  return (
    <div className="bg-[#171714] text-[#f3f0e7]">
      <div className="mx-auto flex w-full max-w-shell flex-wrap items-center justify-between gap-x-8 gap-y-3 px-6 py-2.5 md:px-12 xl:px-16">
        <nav aria-label={t("giftStudio.steps")} className="relative">
          <ol className="grid grid-cols-3">
            {([1, 2, 3] as const).map((n) => (
              <li key={n}>
                <button
                  type="button"
                  onClick={() => onStep(n)}
                  disabled={paying}
                  aria-current={n === stage ? "step" : undefined}
                  className={cn(
                    "flex w-full items-baseline gap-2 py-2.5 pr-6 text-left text-[0.75rem] font-medium tracking-[0.12em] uppercase transition-opacity duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dce780] disabled:cursor-default",
                    n === stage ? "opacity-100" : "opacity-55 hover:opacity-90",
                  )}
                >
                  <span className="tabular-nums">0{n}</span>
                  <span className="hidden sm:inline">{t(STAGE_LABEL[n])}</span>
                </button>
              </li>
            ))}
          </ol>
          <span
            aria-hidden
            style={{ translate: `${(stage - 1) * 100}% 0` }}
            className="absolute bottom-0 left-0 h-0.5 w-1/3 bg-[#dce780] transition-[translate] duration-[220ms] ease-page motion-reduce:transition-none"
          />
        </nav>
        <div className="flex items-center gap-4">
          <span className="text-sm tabular-nums opacity-80">{total}</span>
          {stage > 1 && !paying && (
            <button
              type="button"
              onClick={onBack}
              className="h-11 px-2 text-[0.8125rem] font-medium tracking-[0.06em] uppercase underline decoration-[#f3f0e7]/30 underline-offset-4 hover:decoration-[#f3f0e7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dce780]"
            >
              {t("giftStudio.back")}
            </button>
          )}
          {!paying && (
            <button
              type="submit"
              form={formId}
              className="group/next flex h-12 items-center gap-6 bg-lime px-5 text-[0.8125rem] font-semibold tracking-[0.06em] text-[#171714] uppercase transition-[background-color,scale] duration-[180ms] ease-page hover:bg-[#d0dc66] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dce780] active:scale-[0.985] active:duration-[80ms] motion-reduce:transition-none"
            >
              {action}
              <Arrow className="size-3.5 transition-[translate] duration-[180ms] ease-page group-hover/next:translate-x-1 motion-reduce:transition-none" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
