"use client";

import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { IVORY_MUTED } from "./ReadingChallenge.constants";

export function ChallengeHeading({ year }: { year: number }) {
  const t = useT();
  return (
    <div className="grid content-start gap-2.5">
      <p className="text-[0.6875rem] font-semibold tracking-[0.1em] text-lime uppercase">
        {t("challenge.kicker", { year })}
      </p>
      <h2
        id="challenge-title"
        className="text-[clamp(1.875rem,1.4rem+1.4vw,2.625rem)] leading-[0.88] tracking-[-0.045em]"
      >
        <span className="block font-black uppercase">{t("challenge.line1")}</span>
        <em className="block pb-[0.08em] font-editorial text-[1.1em] font-normal tracking-[0] italic">
          {t("challenge.line2")}
          <span className="text-vermilion">.</span>
        </em>
      </h2>
      <p className={cn("max-w-sm text-sm leading-snug", IVORY_MUTED)}>
        {t("challenge.counts", { year })}
      </p>
    </div>
  );
}
