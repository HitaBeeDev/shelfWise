"use client";

import { Arrow } from "@/components/shop/home/Arrow";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { IVORY_MUTED } from "./ReadingChallenge.constants";

export function NoGoal({ read, year, onSet }: { read: number; year: number; onSet: () => void }) {
  const t = useT();
  return (
    <>
      <div className="grid gap-1">
        <p className="text-[clamp(2.5rem,2rem+1.4vw,3.25rem)] leading-[0.9] font-normal tracking-[-0.04em] tabular-nums">
          {read}
        </p>
        <p className={cn("text-sm", IVORY_MUTED)}>
          {t(read === 1 ? "challenge.readSoFar.one" : "challenge.readSoFar.other", {
            count: read,
            year,
          })}
        </p>
      </div>
      <p className="font-editorial text-lg leading-tight italic">
        {t("challenge.noGoal", { year })}
      </p>
      <button
        type="button"
        data-goal-action=""
        onClick={onSet}
        className="group/set inline-flex h-10 items-center gap-3 justify-self-start border border-lime px-4 text-xs font-semibold tracking-[0.08em] text-lime uppercase transition-[background-color,color] duration-(--motion-fast) ease-page hover:bg-lime hover:text-[#171714] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
      >
        {t("challenge.set")}
        <Arrow className="size-3.5 transition-[translate] duration-(--motion-fast) ease-page group-hover/set:translate-x-(--hover-nudge)" />
      </button>
    </>
  );
}
