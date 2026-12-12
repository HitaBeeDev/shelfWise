"use client";

import { RollingValue } from "@/components/account/edition/motion/RollingValue";
import { Arrow } from "@/components/shop/home/Arrow";
import { useT } from "@/i18n/client/use-t";
import { cn } from "@/lib/utils";

import { challenge } from "../journal/challenge";
import { IVORY_MUTED } from "./ReadingChallenge.constants";
import { Segments } from "./Segments";

export function Progress({
  read,
  target,
  year,
  onEdit,
}: {
  read: number;
  target: number;
  year: number;
  onEdit: () => void;
}) {
  const t = useT();
  const c = challenge(read, target);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="grid gap-1">
          <p className="flex items-baseline gap-2 tabular-nums">
            <RollingValue
              value={String(read)}
              className="text-[clamp(2.5rem,2rem+1.4vw,3.25rem)] leading-[0.9] font-normal tracking-[-0.04em]"
            />
            <span className="text-2xl font-normal text-[#f3f0e7]/70">
              / <RollingValue value={String(target)} />
            </span>
          </p>
          <p className={cn("text-sm", IVORY_MUTED)}>{t("challenge.completed", { year })}</p>
        </div>
        <div className="flex items-baseline gap-5">
          <RollingValue
            value={`${c.percent}%`}
            className="text-2xl font-normal text-lime tabular-nums"
          />
          <button
            type="button"
            data-goal-action=""
            onClick={onEdit}
            className="group/edit inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.06em] text-lime uppercase focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime pointer-coarse:py-1"
          >
            {t("challenge.edit")}
            <Arrow className="size-3 transition-[translate] duration-(--motion-fast) ease-page group-hover/edit:translate-x-(--hover-nudge)" />
          </button>
        </div>
      </div>

      <Segments
        segments={c.segments}
        filled={c.filled}
        read={read}
        target={target}
        label={t("goal.aria", { year })}
      />

      <p className="font-editorial text-lg leading-tight italic">
        {c.beyond > 0
          ? t(c.beyond === 1 ? "challenge.beyond.one" : "challenge.beyond.other", {
              count: c.beyond,
            })
          : c.remaining === 0
            ? t("challenge.reached")
            : t(c.remaining === 1 ? "challenge.remaining.one" : "challenge.remaining.other", {
                count: c.remaining,
              })}
      </p>
    </>
  );
}
