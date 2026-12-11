"use client";

import type { CSSProperties, Ref } from "react";

import { useT } from "@/i18n/client/use-t";
import type { MessageKey } from "@/i18n/messages/messages.types";

import type { Stage } from "./GiftStudio.types";

export function StageHeading({ stage, ref }: { stage: Stage; ref: Ref<HTMLHeadingElement> }) {
  const t = useT();
  return (
    <div className="st-head">
      <h2
        ref={ref}
        tabIndex={-1}
        className="text-[clamp(2.5rem,min(1.2rem+3.6vw,9dvh),4.75rem)] leading-[0.92] tracking-[-0.035em] outline-none"
      >
        <span className="-mb-[0.1em] block overflow-hidden pb-[0.1em]">
          <span
            data-st-line=""
            style={{ "--k": 0 } as CSSProperties}
            className="block font-black uppercase"
          >
            {t(`giftStudio.s${stage}Heavy` as MessageKey)}
          </span>
        </span>
        <span className="-mb-[0.16em] block overflow-hidden pr-[0.1em] pb-[0.16em]">
          <em
            data-st-line=""
            style={{ "--k": 1 } as CSSProperties}
            className="block font-editorial text-[1.1em] font-normal tracking-[0.005em] italic"
          >
            {t(`giftStudio.s${stage}Italic` as MessageKey)}
            <span className="text-vermilion">.</span>
          </em>
        </span>
      </h2>
      <p className="sr-only" aria-live="polite">
        {t("giftStudio.progress", { n: stage })}
      </p>
    </div>
  );
}
